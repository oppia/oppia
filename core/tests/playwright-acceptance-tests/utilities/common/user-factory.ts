// Copyright 2026 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Utility File for declaring and initializing users.
 * Uses prototype-based composition to mix role capabilities onto user instances.
 * Mirrors Puppeteer's pattern for consistent behavior across test frameworks.
 */

import {Browser, Page} from '@playwright/test';
import testConstants, {BLOG_RIGHTS} from './test-constants';
import {showMessage} from './show-message';
import {BaseUser, BaseUserFactory} from './playwright-utils';
import {SuperAdmin, SuperAdminFactory} from '../user/super-admin';
import {LoggedOutUser, LoggedOutUserFactory} from '../user/logged-out-user';
import {LoggedInUser, LoggedInUserFactory} from '../user/logged-in-user';
import {VoiceoverAdmin, VoiceoverAdminFactory} from '../user/voiceover-admin';
import {
  VoiceoverSubmitter,
  VoiceoverSubmitterFactory,
} from '../user/voiceover-submitter';
import {
  ExplorationEditor,
  ExplorationEditorFactory,
} from '../user/exploration-editor';
import {
  CurriculumAdmin,
  CurriculumAdminFactory,
} from '../user/curriculum-admin';
import {ModeratorFactory} from '../user/moderator';
import {ReleaseCoordinatorFactory} from '../user/release-coordinator';
import {BlogAdmin, BlogAdminFactory} from '../user/blog-admin';
import {BlogPostEditorFactory} from '../user/blog-post-editor';
import {TopicManager, TopicManagerFactory} from '../user/topic-manager';
import {Contributor, ContributorFactory} from '../user/contributor';
import {
  ContributorAdmin,
  ContributorAdminFactory,
} from '../user/contributor-admin';
import {
  PracticeQuestionSubmitter,
  PracticeQuestionSubmitterFactory,
} from '../user/practice-question-submitter';
import {
  PracticeQuestionReviewer,
  PracticeQuestionReviewerFactory,
} from '../user/practice-question-reviewer';
import {QuestionAdminFactory} from '../user/question-admin';
import {
  TranslationAdmin,
  TranslationAdminFactory,
} from '../user/translation-admin';
import {TranslationCoordinatorFactory} from '../user/translation-coordinator';
import {TranslationReviewerFactory} from '../user/translation-reviewer';
import {
  TranslationSubmitter,
  TranslationSubmitterFactory,
} from '../user/translation-submitter';
import {QuestionCoordinatorFactory} from '../user/practice-question-coordinator';

const ROLES = testConstants.Roles;
const cookieBannerAcceptButton =
  'button.e2e-test-oppia-cookie-banner-accept-button';
const isMobile = process.env.MOBILE === 'true';
const specName = process.env.SPEC_NAME;
const VIDEO_RECORDING_DIR = `../oppia_full_stack_test_video_recordings/acceptance/${isMobile ? 'mobile' : 'desktop'}-${specName}/`;

/**
 * Mapping of user roles to their respective factory functions.
 */
const USER_ROLE_MAPPING = {
  [ROLES.BLOG_ADMIN]: BlogAdminFactory,
  [ROLES.BLOG_POST_EDITOR]: BlogPostEditorFactory,
  [ROLES.CURRICULUM_ADMIN]: CurriculumAdminFactory,
  [ROLES.MODERATOR]: ModeratorFactory,
  [ROLES.QUESTION_COORDINATOR]: QuestionCoordinatorFactory,
  [ROLES.RELEASE_COORDINATOR]: ReleaseCoordinatorFactory,
  [ROLES.TOPIC_MANAGER]: TopicManagerFactory,
  [ROLES.VOICEOVER_ADMIN]: VoiceoverAdminFactory,
  [ROLES.VOICEOVER_SUBMITTER]: VoiceoverSubmitterFactory,
  [ROLES.TRANSLATION_REVIEWER]: TranslationReviewerFactory,
  [ROLES.TRANSLATION_SUBMITTER]: TranslationSubmitterFactory,
  [ROLES.QUESTION_ADMIN]: QuestionAdminFactory,
  [ROLES.TRANSLATION_COORDINATOR]: TranslationCoordinatorFactory,
} as const;

// Roles that are not reflected on the admin page after assignment.
const USERS_ROLES_NOT_REFLECTED_IN_ADMIN_PAGE: string[] = [
  ROLES.TRANSLATION_REVIEWER,
  ROLES.TRANSLATION_SUBMITTER,
  ROLES.VOICEOVER_SUBMITTER,
];

/**
 * These types are used to create a union of all the roles and then
 * create an intersection of all the roles. This is used to create a
 * composition of the user and the role for type inference.
 */
type UnionToIntersection<U> = (
  U extends BaseUser ? (k: U) => void : never
) extends (k: infer I) => void
  ? I
  : never;

type MultipleRoleIntersection<T extends (keyof typeof USER_ROLE_MAPPING)[]> =
  UnionToIntersection<ReturnType<(typeof USER_ROLE_MAPPING)[T[number]]>>;

type OptionalRoles<TRoles extends (keyof typeof USER_ROLE_MAPPING)[]> =
  TRoles extends never[] ? [] : TRoles | [];

type BasicRolesUser = LoggedOutUser &
  LoggedInUser &
  ExplorationEditor &
  CurriculumAdmin &
  TopicManager &
  VoiceoverSubmitter &
  Contributor &
  ContributorAdmin &
  PracticeQuestionSubmitter &
  PracticeQuestionReviewer &
  TranslationSubmitter;

/**
 * Test-only utilities that can be composed onto a user via createNewUser().
 */
type TestUserUtility = Contributor | TranslationSubmitter;

type TestUserUtilityFactory = (page: Page) => TestUserUtility;

type TestUserUtilityIntersection<
  TUtilities extends readonly TestUserUtilityFactory[],
> = [TUtilities[number]] extends [never]
  ? {}
  : UnionToIntersection<ReturnType<TUtilities[number]>>;

/**
 * Global user instances that are created and can be reused again.
 */
let superAdminInstance:
  | (SuperAdmin & VoiceoverAdmin & BlogAdmin & TranslationAdmin)
  | null = null;
// The blog admin role is only given to the super admin when a spec needs a
// blog post editor, so that other specs don't pay for the extra setup.
let superAdminIsBlogAdmin = false;
let activeUsers: BaseUser[] = [];

export class UserFactory {
  /**
   * This function creates a composition of the user and the role
   * through object prototypes and returns the instance of that user.
   */
  private static composeUserWithRoles = function <
    TUser extends BaseUser,
    TRoles extends BaseUser[],
  >(user: TUser, roles: TRoles): TUser & UnionToIntersection<TRoles[number]> {
    const userPrototype = Object.getPrototypeOf(user);

    // Track which role (by constructor name) defined which method name
    // within THIS composition call only. This lets us catch two different
    // roles genuinely colliding on a name, without falsely flagging the
    // same role being re-composed onto a prototype it already touched in
    // an earlier, unrelated createNewUser() call.
    const namesDefinedInThisCall = new Map<string, string>();

    for (const role of roles) {
      const rolePrototype = Object.getPrototypeOf(role);
      const roleName = rolePrototype.constructor.name;

      Object.getOwnPropertyNames(rolePrototype).forEach((name: string) => {
        if (name === 'constructor') {
          return;
        }

        const definedByRoleName = namesDefinedInThisCall.get(name);
        if (definedByRoleName && definedByRoleName !== roleName) {
          throw new Error(
            `Method '${name}' is defined by both '${definedByRoleName}' and '${roleName}'. Function name collision detected.`
          );
        }
        namesDefinedInThisCall.set(name, roleName);

        Object.defineProperty(
          userPrototype,
          name,
          Object.getOwnPropertyDescriptor(rolePrototype, name) ||
            Object.create(null)
        );
      });
    }

    return user as TUser & UnionToIntersection<TRoles[number]>;
  };

  /**
   * This function assigns roles to a user and returns the instance of
   * that user.
   *
   * Some roles (e.g. Blog Post Editor, Translation Reviewer) are granted via
   * the shared super admin instance. For those, `superAdminInstance.username`
   * must be non-null; this function throws 'Super admin username is null.'
   * if it is null.
   * @param {TUser} user - The user to assign roles to.
   * @param {TRoles} roles - The roles to assign to the user.
   * @param {Browser} browser - The Playwright browser instance.
   * @param {string | string[]} args - The arguments to pass to the role
   *     assignment function. For Blog Post Editor, it uses the blog admin page.
   * @returns {TUser & MultipleRoleIntersection<TRoles>} - The user with
   *     the roles assigned.
   */
  static assignRolesToUser = async function <
    TUser extends BaseUser,
    TRoles extends (keyof typeof USER_ROLE_MAPPING)[],
  >(
    user: TUser,
    roles: TRoles,
    browser: Browser,
    args?: string | string[]
  ): Promise<TUser & MultipleRoleIntersection<TRoles>> {
    for (const role of roles) {
      if (superAdminInstance === null) {
        superAdminInstance = await UserFactory.createNewSuperAdmin(browser);
      }

      if (!user.username) {
        throw new Error('Username is null while adding roles.');
      }

      switch (role) {
        case ROLES.BLOG_POST_EDITOR:
          // The blog post editor role cannot be assigned from the admin
          // page, so it is assigned from the blog admin page instead.
          if (!superAdminIsBlogAdmin) {
            if (!superAdminInstance.username) {
              throw new Error('Super admin username is null.');
            }
            await superAdminInstance.assignRoleToUser(
              superAdminInstance.username,
              ROLES.BLOG_ADMIN
            );
            await superAdminInstance.expectUserToHaveRole(
              superAdminInstance.username,
              ROLES.BLOG_ADMIN
            );
            superAdminIsBlogAdmin = true;
          }
          await superAdminInstance.navigateToBlogAdminPage();
          await superAdminInstance.assignUserToRoleFromBlogAdminPage(
            user.username,
            BLOG_RIGHTS.BLOG_POST_EDITOR
          );
          break;
        case ROLES.TOPIC_MANAGER:
          if (typeof args !== 'string') {
            throw new Error('Expected additional argument to be string.');
          }
          await superAdminInstance.assignRoleToUser(
            user.username,
            ROLES.TOPIC_MANAGER,
            args as string
          );
          break;
        case ROLES.TRANSLATION_COORDINATOR:
          if (
            !Array.isArray(args) ||
            args.length === 0 ||
            !args.every(language => typeof language === 'string')
          ) {
            throw new Error(
              'Language code(s) are required to assign the translation coordinator role.'
            );
          }
          await superAdminInstance.assignRoleToUser(
            user.username,
            ROLES.TRANSLATION_COORDINATOR,
            args
          );
          break;
        case ROLES.VOICEOVER_SUBMITTER:
          if (typeof args !== 'string') {
            throw new Error(
              'Exploration ID is required to assign a voiceover submitter.'
            );
          }
          await superAdminInstance.addVoiceoverArtistToExplorationWithID(
            args,
            user.username
          );
          break;
        case ROLES.TRANSLATION_REVIEWER: {
          const languageCodes =
            typeof args === 'string' ? [args] : (args as string[] | undefined);
          if (!languageCodes || languageCodes.length === 0) {
            throw new Error(
              'Language code(s) are required to assign the translation reviewer role.'
            );
          }
          await superAdminInstance.navigateToContributorDashboardAdminPageAsTranslationAdmin();
          for (const languageCode of languageCodes) {
            await superAdminInstance.addTranslationLanguageReviewRights(
              user.username,
              languageCode
            );
          }
          break;
        }
        case ROLES.TRANSLATION_SUBMITTER: {
          const languageCodes =
            typeof args === 'string' ? [args] : (args as string[] | undefined);
          if (!languageCodes || languageCodes.length === 0) {
            throw new Error(
              'Language code(s) are required to assign the translation submitter role.'
            );
          }
          await superAdminInstance.navigateToContributorDashboardAdminPageAsTranslationAdmin();
          for (const languageCode of languageCodes) {
            await superAdminInstance.addTranslationSubmitRights(
              user.username,
              languageCode
            );
          }
          break;
        }
        default:
          await superAdminInstance.assignRoleToUser(user.username, role);
          break;
      }

      if (!USERS_ROLES_NOT_REFLECTED_IN_ADMIN_PAGE.includes(role)) {
        await superAdminInstance.expectUserToHaveRole(user.username, role);
      }

      UserFactory.composeUserWithRoles(user, [
        USER_ROLE_MAPPING[role](user.page),
      ]);
    }

    return user as TUser & MultipleRoleIntersection<typeof roles>;
  };

  /**
   * This function enables voiceover autogeneration using a cloud service
   * through the super admin user.
   * @param {Browser} browser - The Playwright browser instance.
   */
  static enableVoiceoverAutogenerationUsingCloudService = async function (
    browser: Browser
  ): Promise<void> {
    if (superAdminInstance === null) {
      superAdminInstance = await UserFactory.createNewSuperAdmin(browser);
    }
    await superAdminInstance.enableTextToSpeechSynthesisUsingCloudService();
    showMessage('Enabled text to speech synthesis using cloud service.');
  };

  /**
   * This function creates a new user with the specified roles and returns
   * the instance of that user.
   * @param {string} username - The username of the user.
   * @param {string} email - The email of the user.
   * @param {Browser} browser - The Playwright browser instance.
   * @param {OptionalRoles<TRoles>} roles - The roles to assign to the user.
   * @param {string | string[]} args - The arguments to pass to the role
   *     assignment function.
   */
  static createNewUser = async function <
    TRoles extends (keyof typeof USER_ROLE_MAPPING)[] = never[],
    TUtilities extends readonly TestUserUtilityFactory[] = [],
  >(
    username: string,
    email: string,
    browser: Browser,
    roles: OptionalRoles<TRoles> = [] as OptionalRoles<TRoles>,
    args?: string | string[],
    utilities: TUtilities | undefined = undefined
  ): Promise<
    BasicRolesUser &
      MultipleRoleIntersection<TRoles> &
      TestUserUtilityIntersection<TUtilities>
  > {
    const context = await browser.newContext({
      recordVideo: {
        dir: VIDEO_RECORDING_DIR,
      },
    });
    const page = await context.newPage();

    let user = UserFactory.composeUserWithRoles(BaseUserFactory(page), [
      LoggedOutUserFactory(page),
      LoggedInUserFactory(page),
      ExplorationEditorFactory(page),
      CurriculumAdminFactory(page),
      TopicManagerFactory(page),
      VoiceoverSubmitterFactory(page),
      ContributorFactory(page),
      ContributorAdminFactory(page),
      PracticeQuestionSubmitterFactory(page),
      PracticeQuestionReviewerFactory(page),
      TranslationSubmitterFactory(page),
    ]);

    user.username = username;
    user.email = email;

    await user.signUpNewUser(username, email);
    activeUsers.push(user);

    const utilityInstances = (utilities ?? []).map(utility =>
      utility(user.page)
    ) as BaseUser[];
    if (utilityInstances.length > 0) {
      user = UserFactory.composeUserWithRoles(user, utilityInstances);
    }

    return (await UserFactory.assignRolesToUser(
      user,
      roles,
      browser,
      args
    )) as BasicRolesUser &
      MultipleRoleIntersection<TRoles> &
      TestUserUtilityIntersection<TUtilities>;
  };

  /**
   * This function creates a new browser context for a user who will sign up
   * manually during the test. Unlike createNewUser, it does NOT call
   * signUpNewUser — the test drives the signup flow itself.
   * Use this for CUJs that test the signup UX (e.g. LI.1).
   */
  static createUserForSignup = async function (
    browser: Browser
  ): Promise<LoggedInUser & LoggedOutUser> {
    const context = await browser.newContext({
      recordVideo: {
        dir: VIDEO_RECORDING_DIR,
      },
    });
    const page = await context.newPage();

    const user = UserFactory.composeUserWithRoles(BaseUserFactory(page), [
      LoggedOutUserFactory(page),
      LoggedInUserFactory(page),
    ]);

    await page.goto(testConstants.URLs.Home);
    await user.waitForPageToFullyLoad();
    await user.clickOnElementWithSelector(cookieBannerAcceptButton);
    user.userHasAcceptedCookies = true;

    activeUsers.push(user);
    return user;
  };

  /**
   * The function creates a new super admin user and returns the instance
   * of that user.
   */
  static createNewSuperAdmin = async function (
    browser: Browser
  ): Promise<SuperAdmin & VoiceoverAdmin & BlogAdmin & TranslationAdmin> {
    if (superAdminInstance !== null) {
      return superAdminInstance;
    }

    const user = await UserFactory.createNewUser(
      'superAdm',
      'testadmin@example.com',
      browser
    );

    superAdminInstance = UserFactory.composeUserWithRoles(user, [
      SuperAdminFactory(user.page),
      VoiceoverAdminFactory(user.page),
      BlogAdminFactory(user.page),
      TranslationAdminFactory(user.page),
    ]);

    // The super admin must also have the voiceover-admin role because
    // assigning a voiceover submitter to an exploration is role-gated.
    await superAdminInstance.assignRoleToUser(
      superAdminInstance.username as string,
      ROLES.VOICEOVER_ADMIN
    );
    await superAdminInstance.expectUserToHaveRole(
      superAdminInstance.username as string,
      ROLES.VOICEOVER_ADMIN
    );
    await superAdminInstance.assignRoleToUser(
      'superAdm',
      ROLES.TRANSLATION_ADMIN
    );
    await superAdminInstance.expectUserToHaveRole(
      'superAdm',
      ROLES.TRANSLATION_ADMIN
    );

    showMessage('Super admin created successfully.');
    return superAdminInstance;
  };

  /**
   * This function creates a new instance of a LoggedOutUser, opens a browser
   * for that user, navigates to the home page, adds the user to the
   * activeUsers array, and returns the user.
   */
  static createLoggedOutUser = async function (
    browser: Browser
  ): Promise<LoggedOutUser> {
    const context = await browser.newContext({
      recordVideo: {
        dir: VIDEO_RECORDING_DIR,
      },
    });
    const page = await context.newPage();

    let user = new LoggedOutUser(page);

    await page.goto(testConstants.URLs.Home);
    await user.waitForPageToFullyLoad();
    await user.clickOnElementWithSelector(cookieBannerAcceptButton);

    activeUsers.push(user);
    return user;
  };

  /**
   * This function closes all the browsers opened by different users.
   */
  static closeAllBrowsers = async function (): Promise<void> {
    showMessage(`Closing browsers for ${activeUsers.length} users.`);
    await Promise.all(
      activeUsers.map(async user => {
        await user.closeBrowser();
      })
    );

    activeUsers = [];
    showMessage('All browsers closed.');
  };

  /**
   * This function closes the browser for the provided user.
   */
  static closeBrowserForUser = async function (user: BaseUser): Promise<void> {
    const index = activeUsers.indexOf(user);
    if (index !== -1) {
      activeUsers.splice(index, 1);
    }
    await user.closeBrowser();
  };

  /**
   * This function closes the browser for SuperAdmin and resets the singleton.
   */
  static closeSuperAdminBrowser = async function (): Promise<void> {
    if (superAdminInstance !== null) {
      await superAdminInstance.closeBrowser();
      superAdminInstance = null;
      showMessage('Super admin browser closed.');
    }
  };
}
