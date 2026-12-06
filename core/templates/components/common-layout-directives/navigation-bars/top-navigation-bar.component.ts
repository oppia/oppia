// Copyright 2021 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS O = null KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Component for the top navigation bar. This excludes the part
 * of the navbar that is used for local navigation (such as the various tabs in
 * the editor pages).
 */

import {Subscription} from 'rxjs';
import {PageContextService} from 'services/page-context.service';
import {
  ChangeDetectorRef,
  Component,
  Inject,
  Input,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  ViewEncapsulation,
  ChangeDetectionStrategy,
} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';
import {SidebarStatusService} from 'services/sidebar-status.service';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {SiteAnalyticsService} from 'services/site-analytics.service';
import {UserService} from 'services/user.service';
import {DeviceInfoService} from 'services/contextual/device-info.service';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {EventToCodes, NavigationService} from 'services/navigation.service';
import {AppConstants} from 'app.constants';
import {NavbarAndFooterGATrackingPages} from 'app.constants';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {FocusManagerService} from 'services/stateful/focus-manager.service';
import {I18nService} from 'i18n/i18n.service';
import {CreatorTopicSummary} from 'domain/topic/creator-topic-summary.model';
import {UrlService} from 'services/contextual/url.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {LanguageBannerService} from 'components/language-banner/language-banner.service';
import {SignInEventService} from 'services/sign-in-event.service';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {ContentTranslationLanguageChangeService} from 'services/content-translation-language-change.service';
import {FeedbackModalComponent} from 'base-components/feedback-modal.component';
import {FeedbackModalType} from 'domain/feedback/feedback.model';

interface LanguageInfo {
  id: string;
  text: string;
  direction: string;
  ariaLabelInEnglish?: string;
}
@Component({
  selector: 'oppia-top-navigation-bar',
  templateUrl: './top-navigation-bar.component.html',
  styleUrls: ['./top-navigation-bar.component.css'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class TopNavigationBarComponent implements OnInit, OnDestroy {
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() headerText!: string;
  @Input() subheaderText!: string;

  impactReports = [
    {
      link: AppConstants.IMPACT_REPORT_LINK_2025,
      year: '2025',
    },
    {
      link: AppConstants.IMPACT_REPORT_LINK_2024,
      year: '2024',
    },
    {
      link: AppConstants.IMPACT_REPORT_LINK_2023,
      year: '2023',
    },
    {
      link: AppConstants.IMPACT_REPORT_LINK_2022,
      year: '2022',
    },
  ];
  PAGES_WITH_BACK_STATE: string[] = ['/blog/'];
  menuIconIsShown: boolean = false;
  url!: URL;
  currentLanguageCode!: string;
  supportedSiteLanguages!: LanguageInfo[];
  currentLanguageText!: string;
  classroomData: CreatorTopicSummary[] = [];
  topicTitlesTranslationKeys: string[] = [];
  learnDropdownOffset: number = 0;
  classroomSummariesLength: number = 0;
  isModerator: boolean = false;
  isReleaseCoordinator: boolean = false;
  isTranslationAdmin: boolean = false;
  isTranslationCoordinator: boolean = false;
  isQuestionAdmin: boolean = false;
  isQuestionCoordinator: boolean = false;
  isCurriculumAdmin: boolean = false;
  isTopicManager: boolean = false;
  pageIsIframed: boolean = false;
  isSuperAdmin: boolean = false;
  isBlogAdmin: boolean = false;
  isBlogPostEditor: boolean = false;
  isTechTeamLead: boolean = false;
  userIsLoggedIn: boolean = false;
  /**
   * Flag to track whether the auth status has been resolved from the
   * getUserInfoAsync() call. This prevents the "Sign In" UI from briefly
   * flashing before the actual auth state is known.
   */
  authStatusResolved: boolean = false;
  currentUrl!: string;
  userMenuIsShown: boolean = false;
  inClassroomPage: boolean = false;
  showLanguageSelector: boolean = false;
  standardNavIsShown: boolean = false;
  getInvolvedMenuOffset: number = 0;
  donateMenuOffset: number = 0;
  ACTION_OPEN!: string;
  ACTION_CLOSE!: string;
  KEYBOARD_EVENT_TO_KEY_CODES!: {
    enter: {
      shiftKeyIsPressed: boolean;
      keyCode: number;
    };
    tab: {
      shiftKeyIsPressed: boolean;
      keyCode: number;
    };
    shiftTab: {
      shiftKeyIsPressed: boolean;
      keyCode: number;
    };
  };

  labelForClearingFocus!: string;
  sidebarIsShown: boolean = false;
  windowIsNarrow: boolean = false;
  profilePicturePngDataUrl!: string;
  profilePictureWebpDataUrl!: string;
  isWebFeedbackModalEnabled: boolean = false;

  // The 'username', 'profilePageUrl' properties
  // are set using the asynchronous method getUserInfoAsync()
  // which sends a HTTP request to the backend.
  // Until the response object is received and the method returns,
  // these properties remain undefined.
  username: string | undefined;
  profilePageUrl: string | undefined;

  // The 'activeMenuName' property is not initialized in the constructor
  // or in a lifecycle hook, and is set based on certain
  // optional user input (see the onMenuKeypress() method further below).
  // Until that input is received the property remains undefined.
  activeMenuName: string | undefined;

  directiveSubscriptions = new Subscription();
  NAV_MODE_SIGNUP = 'signup';
  NAV_MODES_WITH_CUSTOM_LOCAL_NAV = [
    'create',
    'explore',
    'collection',
    'collection_editor',
    'topics_and_skills_dashboard',
    'topic_editor',
    'skill_editor',
    'story_editor',
    'blog-dashboard',
  ];

  LEARNER_GROUPS_FEATURE_IS_ENABLED = false;
  googleSignInIconUrl = this.urlInterpolationService.getStaticImageUrl(
    '/google_signin_buttons/google_signin.svg'
  );

  PAGES_REGISTERED_WITH_FRONTEND = AppConstants.PAGES_REGISTERED_WITH_FRONTEND;

  constructor(
    private changeDetectorRef: ChangeDetectorRef,
    private pageContextService: PageContextService,
    private i18nLanguageCodeService: I18nLanguageCodeService,
    private i18nService: I18nService,
    private sidebarStatusService: SidebarStatusService,
    private urlInterpolationService: UrlInterpolationService,
    private navigationService: NavigationService,
    private ngbModal: NgbModal,
    private siteAnalyticsService: SiteAnalyticsService,
    private userService: UserService,
    private deviceInfoService: DeviceInfoService,
    private windowDimensionsService: WindowDimensionsService,
    private windowRef: WindowRef,
    private urlService: UrlService,
    private focusManagerService: FocusManagerService,
    private platformFeatureService: PlatformFeatureService,
    private languageBannerService: LanguageBannerService,
    private signInEventService: SignInEventService,
    private contentTranslationManagerService: ContentTranslationLanguageChangeService,
    @Inject(PLATFORM_ID) private platformId: string
  ) {}

  ngOnInit(): void {
    const isBrowser = isPlatformBrowser(this.platformId);
    this.currentUrl =
      this.windowRef.nativeWindow.location.pathname.split('/')[1];
    this.url = new URL(this.windowRef.nativeWindow.location.toString());
    this.labelForClearingFocus = AppConstants.LABEL_FOR_CLEARING_FOCUS;
    if (isBrowser) {
      this.focusManagerService.setFocus(this.labelForClearingFocus);
    }
    this.userMenuIsShown = this.currentUrl !== this.NAV_MODE_SIGNUP;
    this.inClassroomPage = false;
    this.pageIsIframed = this.urlService.isIframed();
    this.supportedSiteLanguages = AppConstants.SUPPORTED_SITE_LANGUAGES.map(
      (languageInfo: LanguageInfo) => {
        return languageInfo;
      }
    );
    this.showLanguageSelector = !this.pageContextService
      .getPageContext()
      .endsWith('editor');

    this.standardNavIsShown =
      this.NAV_MODES_WITH_CUSTOM_LOCAL_NAV.indexOf(this.currentUrl) === -1;
    if (this.currentUrl === 'learn') {
      this.inClassroomPage = true;
    }
    this.ACTION_OPEN = this.navigationService.ACTION_OPEN;
    this.ACTION_CLOSE = this.navigationService.ACTION_CLOSE;
    this.KEYBOARD_EVENT_TO_KEY_CODES =
      this.navigationService.KEYBOARD_EVENT_TO_KEY_CODES;
    this.windowIsNarrow = this.windowDimensionsService.isWindowNarrow();

    this.LEARNER_GROUPS_FEATURE_IS_ENABLED =
      this.platformFeatureService.status.LearnerGroupsAreEnabled.isEnabled;

    this.menuIconIsShown = !this.PAGES_WITH_BACK_STATE.some(path =>
      this.urlService.getPathname().includes(path)
    );

    this.isWebFeedbackModalEnabled =
      this.isWebFeedbackModalFeatureFlagEnabled();

    if (isBrowser) {
      this.i18nService.updateViewToUserPreferredSiteLanguage();
    }

    this.userService
      .getUserInfoAsync()
      .then(userInfo => {
        this.isModerator = userInfo.isModerator();
        this.isCurriculumAdmin = userInfo.isCurriculumAdmin();
        this.isTranslationAdmin = userInfo.isTranslationAdmin();
        this.isTranslationCoordinator = userInfo.isTranslationCoordinator();
        this.isQuestionAdmin = userInfo.isQuestionAdmin();
        this.isQuestionCoordinator = userInfo.isQuestionCoordinator();
        this.isReleaseCoordinator = userInfo.isReleaseCoordinator();
        this.isTopicManager = userInfo.isTopicManager();
        this.isSuperAdmin = userInfo.isSuperAdmin();
        this.isBlogAdmin = userInfo.isBlogAdmin();
        this.isTechTeamLead = userInfo.isTechTeamLead();
        this.isBlogPostEditor = userInfo.isBlogPostEditor();
        this.userIsLoggedIn = userInfo.isLoggedIn();
        let usernameFromUserInfo = userInfo.getUsername();
        if (usernameFromUserInfo) {
          this.username = usernameFromUserInfo;
          this.profilePageUrl = this.urlInterpolationService.interpolateUrl(
            '/profile/<username>',
            {
              username: this.username,
            }
          );
          [this.profilePicturePngDataUrl, this.profilePictureWebpDataUrl] =
            this.userService.getProfileImageDataUrl(this.username);
        } else {
          this.profilePicturePngDataUrl =
            this.urlInterpolationService.getStaticImageUrl(
              AppConstants.DEFAULT_PROFILE_IMAGE_PNG_PATH
            );
          this.profilePictureWebpDataUrl =
            this.urlInterpolationService.getStaticImageUrl(
              AppConstants.DEFAULT_PROFILE_IMAGE_WEBP_PATH
            );
        }
      })
      .finally(() => {
        // Set authStatusResolved to true regardless of success/failure
        // so UI doesn't remain in loading state indefinitely.
        this.authStatusResolved = true;
      });

    if (isBrowser) {
      this.directiveSubscriptions.add(
        this.windowDimensionsService.getResizeEvent().subscribe(() => {
          this.windowIsNarrow = this.windowDimensionsService.isWindowNarrow();
          // Keep the sidebar open when mobile browser controls resize the
          // viewport.
          if (!this.windowIsNarrow) {
            this.sidebarStatusService.closeSidebar();
          }
          this.sidebarIsShown = this.sidebarStatusService.isSidebarShown();
          // The available space on the right of the dropdowns changes when the
          // window is resized, so recompute the offsets explicitly.
          this.updateGetInvolvedMenuOffset();
          this.updateLearnDropdownOffset();
        })
      );
    }

    this.directiveSubscriptions.add(
      this.i18nLanguageCodeService.onI18nLanguageCodeChange.subscribe(code => {
        if (this.currentLanguageCode !== code) {
          this.currentLanguageCode = code;
          this.supportedSiteLanguages.forEach(element => {
            if (element.id === this.currentLanguageCode) {
              this.currentLanguageText = element.text;
            }
          });
          this.changeDetectorRef.detectChanges();
        }
      })
    );

    let langCode = this.i18nLanguageCodeService.getCurrentI18nLanguageCode();

    if (this.currentLanguageCode !== langCode) {
      this.currentLanguageCode = langCode;
      this.supportedSiteLanguages.forEach(element => {
        if (element.id === this.currentLanguageCode) {
          this.currentLanguageText = element.text;
        }
      });
      this.changeDetectorRef.detectChanges();
    }
  }

  /**
   * Recomputes the offset needed to keep the learn dropdown within the right
   * edge of the page. This used to run on every change detection cycle via
   * ngAfterViewChecked, but is now only called when the dropdown is opened, the
   * window is resized, or the classroom count is loaded.
   */
  updateLearnDropdownOffset(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    // The number of classrooms changes the dropdown's width (via the
    // 'two-columns'/'three-columns' classes), so the layout changes must be
    // applied before measuring the space available on the right.
    this.changeDetectorRef.detectChanges();
    this.learnDropdownOffset = this.getDropdownOffset(
      '.learn-tab',
      '.classroom-enabled'
    );
  }

  /**
   * Stores the number of classrooms reported by the classroom navigation links
   * component and recomputes the learn dropdown offset. This is called when the
   * async classroom data finishes loading, which may happen after the dropdown
   * has already been opened and measured at its default width.
   */
  onClassroomCountChange(count: number): void {
    this.classroomSummariesLength = count;
    this.updateLearnDropdownOffset();
  }

  /**
   * Recomputes the offset needed to keep the 'Get Involved' dropdown within
   * the right edge of the page. This used to run on every change detection
   * cycle via ngAfterViewChecked, but is now only called when the dropdown is
   * opened or the window is resized.
   */
  updateGetInvolvedMenuOffset(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.getInvolvedMenuOffset = this.getDropdownOffset(
      '.get-involved',
      '.get-involved-dropdown'
    );
  }

  // This function is required to shift the dropdown towards left if
  // there isn't enough space on the right to fit the entire dropdown.
  // This function compares the width of the dropdown with the space
  // available on the right to calculate the offset. It returns zero if
  // there is enough space to fit the content.
  getDropdownOffset(cssClass: string, dropdownClass: string): number {
    if (!isPlatformBrowser(this.platformId)) {
      return 0;
    }
    let learnTab: HTMLElement | null = document.querySelector(cssClass);
    let dropdown: HTMLElement | null = document.querySelector(dropdownClass);
    if (!learnTab || !dropdown) {
      return 0;
    }
    let computedStyle = window.getComputedStyle(dropdown);
    let width: number = parseFloat(computedStyle.minWidth);

    const rect = learnTab.getBoundingClientRect();
    if (!rect) {
      return 0;
    }
    let leftOffset = learnTab.getBoundingClientRect().left;
    let space = window.innerWidth - leftOffset;
    return space < width ? Math.round(space - width) : 0;
  }

  getStaticImageUrl(imagePath: string): string {
    return this.urlInterpolationService.getStaticImageUrl(imagePath);
  }

  isTechnicalFeedbackDashboardEnabled(): boolean {
    return this.platformFeatureService.status.TechnicalFeedbackDashboardEnabled
      .isEnabled;
  }

  changeLanguage(languageCode: string): void {
    const pathname = this.urlService.getPathname().split('/');
    if (pathname.includes('lesson')) {
      this.contentTranslationManagerService.onLanguageChange.emit(languageCode);
    } else {
      this.i18nService.handleLanguageUpdate(languageCode);
    }
  }

  isLanguageRTL(): boolean {
    return this.i18nLanguageCodeService.isCurrentLanguageRTL();
  }

  onLoginButtonClicked(): void {
    this.userService.getLoginUrlAsync().then(loginUrl => {
      if (loginUrl) {
        this.signInEventService.onUserSignIn.emit();
        // TODO(#24754): Site Analytics should subscribe to AuthService's "onUserSignIn" event
        // rather than manually being triggered by buttons.
        this.siteAnalyticsService.registerStartLoginEvent('loginButton');
        setTimeout(() => {
          this.windowRef.nativeWindow.location.href = loginUrl;
        }, 150);
      } else {
        this.windowRef.nativeWindow.location.reload();
      }
    });
  }

  onLogoutButtonClicked(): void {
    this.windowRef.nativeWindow.localStorage.removeItem(
      'last_uploaded_audio_lang'
    );
  }

  /**
   * Opens the submenu.
   * @param {object} evt
   * @param {String} menuName - name of menu, on which
   * open/close action to be performed (aboutMenu,profileMenu).
   */
  openSubmenu(evt: Event, menuName: string): void {
    // The navigation service only needs the event to set the active menu
    // name, so the generic Event type is sufficient.
    this.navigationService.openSubmenu(evt, menuName);
    if (menuName === 'learnMenu') {
      this.updateLearnDropdownOffset();
    } else if (menuName === 'getInvolvedMenu') {
      this.updateGetInvolvedMenuOffset();
    }
  }

  closeSubmenu(evt: Event): void {
    this.navigationService.closeSubmenu(evt);
  }

  closeSubmenuIfNotMobile(evt: Event): void {
    if (this.deviceInfoService.isMobileDevice()) {
      return;
    }
    this.closeSubmenu(evt);
  }

  /**
   * Handles keydown events on menus.
   * @param {object} evt
   * @param {String} menuName - name of menu to perform action
   * on(aboutMenu/profileMenu)
   * @param {object} eventsTobeHandled - Map keyboard events('Enter')
   * to corresponding actions to be performed(open/close).
   *
   * @example
   *  onMenuKeypress($event, 'aboutMenu', {enter: 'open'})
   */
  onMenuKeypress(
    evt: KeyboardEvent,
    menuName: string,
    eventsTobeHandled: EventToCodes
  ): void {
    this.navigationService.onMenuKeypress(evt, menuName, eventsTobeHandled);
    this.activeMenuName = this.navigationService.activeMenuName;
  }

  isSidebarShown(): boolean {
    return this.sidebarStatusService.isSidebarShown();
  }

  toggleSidebar(event: Event): void {
    this.sidebarStatusService.toggleSidebar();
    this.sidebarStatusService.toggleHamburgerIconStatus(event);
    if (this.isSidebarShown()) {
      this.windowRef.nativeWindow.document.body.style.overflowY = 'hidden';
    } else {
      this.windowRef.nativeWindow.document.body.style.overflowY = 'auto';
    }
  }

  ngOnDestroy(): void {
    this.directiveSubscriptions.unsubscribe();

    if (isPlatformBrowser(this.platformId)) {
      this.windowRef.nativeWindow.document.body.style.overflowY = 'auto';
    }
  }

  isHackyTopicTitleTranslationDisplayed(index: number): boolean {
    return (
      this.i18nLanguageCodeService.isHackyTranslationAvailable(
        this.topicTitlesTranslationKeys[index]
      ) && !this.i18nLanguageCodeService.isCurrentLanguageEnglish()
    );
  }

  navigateToAboutPage(): void {
    this.siteAnalyticsService.registerClickNavbarButtonEvent(
      NavbarAndFooterGATrackingPages.ABOUT
    );
    this.windowRef.nativeWindow.location.href = '/about';
  }

  navigateToVolunteerPage(): void {
    this.siteAnalyticsService.registerClickNavbarButtonEvent(
      NavbarAndFooterGATrackingPages.VOLUNTEER
    );
    this.windowRef.nativeWindow.location.href = '/volunteer';
  }

  navigateToTeachPage(): void {
    this.siteAnalyticsService.registerClickNavbarButtonEvent(
      NavbarAndFooterGATrackingPages.TEACH
    );
    this.windowRef.nativeWindow.location.href = '/teach';
  }

  navigateToBlogPage(): void {
    this.siteAnalyticsService.registerClickNavbarButtonEvent(
      NavbarAndFooterGATrackingPages.BLOG
    );
    this.windowRef.nativeWindow.location.href = '/blog';
  }

  isWebFeedbackModalFeatureFlagEnabled(): boolean {
    return this.platformFeatureService.status.WebFeedbackModalEnabled.isEnabled;
  }

  isCertificateAssessmentEnabled(): boolean {
    return this.platformFeatureService.status.EnableCertificateAssessment
      .isEnabled;
  }

  openSiteFeedbackModal(): void {
    const modalRef = this.ngbModal.open(FeedbackModalComponent, {
      backdrop: 'static',
    });

    modalRef.componentInstance.feedbackModalType = FeedbackModalType.SITE_ISSUE;
  }
}
