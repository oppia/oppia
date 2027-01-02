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
 * @fileoverview Logged-out users utility file.
 */

import {expect, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import {showMessage} from '../common/show-message';
import testConstants from '../common/test-constants';
import isElementClickable from '../../functions/is-element-clickable';
import {NavigationUtils} from '../common/navigation-utils';
import {ExplorationEditorUtils} from '../common/exploration-editor-utils';

const aboutUrl = testConstants.URLs.About;
const blogUrl = testConstants.URLs.Blog;
const baseUrl = testConstants.URLs.BaseURL;
const classroomsPageUrl = testConstants.URLs.ClassroomsPage;
const communityLibraryUrl = testConstants.URLs.CommunityLibrary;
const homeUrl = testConstants.URLs.Home;
const impactReport2025Url = testConstants.URLs.ImpactReport2025Url;
const creatorDashboardUrl = testConstants.URLs.CreatorDashboard;
const learnerDashboardUrl = testConstants.URLs.LearnerDashboard;
const moderatorPageUrl = testConstants.URLs.ModeratorPage;
const preferencesPageUrl = testConstants.URLs.Preferences;
const topicsAndSkillsDashboardUrl = testConstants.URLs.TopicAndSkillsDashboard;
const partnershipsUrl = testConstants.URLs.Partnerships;
const partnershipsFormUrl = testConstants.URLs.PartnershipsForm;
const partnershipsFormInPortugueseUrl =
  testConstants.URLs.PartnershipsFormInPortuguese;
const contactUrl = testConstants.URLs.Contact;

const emailLinkSelector = '.oppia-contact-mail';
const privacyPolicyUrl = testConstants.URLs.PrivacyPolicy;
const allAboutCookiesUrl = testConstants.URLs.ExternalLink.AboutCookies;
// The Privacy Policy page links to this address, which redirects to
// testConstants.URLs.GoogleAnalytics.PartnerPolicies.
const googleAnalyticsPartnersLinkOnPrivacyPolicyPage =
  'https://www.google.com/policies/privacy/partners/';
const privacyPolicyPageLinks = '.e2e-test-privacy-page a';
const googleAnalyticsOptOutUrl = testConstants.URLs.GoogleAnalytics.OptOut;
const termsUrl = testConstants.URLs.Terms;
const oppiaAnnounceGoogleGroupUrl = testConstants.URLs.OppiaAnnounceGoogleGroup;
const privacyPolicyLinkInTermsPage = '.e2e-test-privacy-policy-link';
const googleGroupSignUpLinkInTermsPage =
  '.e2e-test-oppia-announce-google-group-link';
const bookmarkMenuInTermsPage = '.oppia-terms-right-menu';

const LABEL_FOR_SUBMIT_BUTTON = 'Submit and start contributing';
const signUpUsernameInputField = 'input.e2e-test-username-input';

const mobileNavbarButtonSelector = '.text-uppercase';
const navbarLearnTab = 'a.e2e-test-navbar-learn-menu';
const languageDropdown = '.e2e-test-language-dropdown';
const navbarAboutTab = 'a.e2e-test-navbar-about-menu';
const navbarAboutTabAboutButton = 'a.e2e-test-about-link';
const navbarAboutTabBlogButton = '.e2e-test-navbar-about-menu-blog-button';
const embedCodeSelector = '.oppia-embed-modal-code';
const embedLessonButton = '.e2e-test-embed-link';
const closeButtonSelector = '.e2e-test-close-button';
const closeLessonInfoButton = '.e2e-test-close-lesson-info-modal-button';
const createAccountButton = '.create-account-btn';
const validityInfoTextSelector = '.guide-text';

const explorationTitleSelector = '.e2e-test-exp-summary-tile-title';
const collectionPlayerTitleSelector = '.oppia-collection-player-title-font';
const desktopCollectionExplorationSelector =
  'a:has(.e2e-test-collection-exploration)';
const mobileCollectionExplorationSelector =
  '.oppia-collection-node-small-screen';
const lessonInfoTextSelector = '.e2e-test-lesson-info-header';
const previousCardButton = '.e2e-test-back-button';
const mainContentSelector = '.e2e-test-main-content';
const lessonLanguageSelector = '.oppia-content-language-selector';
const lessonInfoModalHeaderSelector = '.e2e-test-lesson-info-modal-header';
const saveProgressButton = '.save-progress-btn';
const saveProgressBtnTooltipSelector = '.save-progress-btn-tooltip';
const signInBoxInSaveProressModalSelector = '.sign-in-box';
const signInButton = '.conversation-skin-login-button-text';
const singInButtonInProgressModal = '.sign-in-link';
const profilePictureSelector = '.e2e-test-profile-dropdown';
const feedbackSelector = '.e2e-test-conversation-feedback-latest';
const generateAttributionSelector = '.e2e-test-generate-attribution';
const attributionHtmlSectionSelector = '.attribution-html-section';
const attributionHtmlCodeSelector = '.attribution-html-code';
const attributionPrintTextSelector = '.attribution-print-text';
const closeAttributionModalButton = '.attribution-modal button';
const shareExplorationButtonSelector = '.e2e-test-share-exploration-button';
const lessonCardSelector = '.e2e-test-exploration-dashboard-card';
const mobileLessonCardSelector = '.mobile-activity-summary-card';
const explorationRatingSelector = '.e2e-test-exp-summary-tile-rating';
const explorationViewsSelector = '.e2e-test-exp-summary-tile-views';
const mobileExplorationViewsSelector =
  '.mobile-activity-card-summary-elements li:first-child span:first-child';
const progressBarSelector = '.oppia-progress-bar';
const rateOptionsSelector = '.conversation-skin-final-ratings';
const suggestionSection = '.suggested-for-you-section';

const errorPageHeading = '.e2e-test-error-page-heading';
const copyProgressUrlButton = '.oppia-uid-copy-btn';

const conceptCardLinkSelector = '.e2e-test-concept-card-link';
const conceptCardViewerSelector = '.e2e-test-concept-card-viewer';
const conceptCardCloseButtonSelector = '.e2e-test-close-concept-card';
const nonInteractiveTabsHeaderSelector =
  '.e2e-test-non-interactive-tabs-headers';

const mobileNavbarOpenSidebarButton = 'a.e2e-mobile-test-navbar-button';
const mobileSidebarOpenSelector = '.e2e-test-sidebar-menu-open';
const mobileSidebarExpandAboutMenuButton =
  'div.e2e-mobile-test-sidebar-expand-about-menu';
const mobileSidebarAboutButton = 'a.e2e-mobile-test-sidebar-about-button';

const nextCardButton = '.e2e-test-next-card-button';
const nextCardArrowButton = '.e2e-test-next-button';

const explorationCompletionToastMessage = '.e2e-test-lesson-completion-message';
const nextLessonButton = '.e2e-test-next-lesson-button';
const signUpButton = '.e2e-test-login-button';

const stateConversationContent = '.e2e-test-conversation-content';

const lessonCardTitleSelector = '.e2e-test-exploration-tile-title';
const mobileLessonCardTitleSelector = '.mobile-exploration-title';
const fractionInputSelector = '.e2e-test-fraction-input';
const floatFormInput = '.e2e-test-float-form-input';
const wrongInputErrorContainerSelector = '.oppia-form-error-container';

const resumeExplorationButton = '.resume-button';
const restartExplorationButton = '.restart-button';
const submitAnswerButton = '.e2e-test-submit-answer-button';
const submitResponseToInteractionInput = 'oppia-interaction-display input';
const submitResponseToInteractionTextArea =
  'oppia-interaction-display textarea';

const checkpointModalSelector = '.lesson-info-tooltip-add-ons';
const closeLessonInfoTooltipSelector = '.e2e-test-close-lesson-info-tooltip';
const progressRemainderModalSelector = '.oppia-progress-reminder-modal';
const progressReminderModalHeaderSelector =
  '.e2e-test-progress-reminder-continue-text';
const lessonInfoSignUpButtonSelector = '.e2e-test-sign-up-button';

const communityLibraryLinkInNavbarSelector =
  '.e2e-test-topnb-go-to-community-library-link';
const communityLibraryContainerSelector = '.e2e-test-library-container';
const communityLibraryLinkInNavMenuSelector = '.e2e-mobile-test-library-link';

const collectionSummaryTileTitleSelector =
  '.e2e-test-collection-summary-tile-title';
const collectionPlayerTitleSelector = '.oppia-collection-player-title-font';
const collectionExplorationLinkSelector =
  '.oppia-collection-path-section > a[href*="/explore/"]';
const mobilePathSegmentLinkSelector = '.mobile-path-segment a';
const collectionMobilePreviewLinkSelector =
  '.oppia-exploration-summary-tile a[href*="/explore/"]';
const mobileCollectionExplorationSelector =
  '.e2e-mobile-test-collection-exploration';
const backToCollectionButtonSelector = '.conversation-skin-back-to-collection';
const shareCollectionFooterSelector = '.e2e-test-share-collection-footer';
const youtubePlayerSelector = '.e2e-test-youtube-player iframe';
const collapsibleRTEHeaderSelector = '.e2e-test-collapsible-heading';
const collapsibleRTEContentSelector = '.e2e-test-collapsible-content';

const returnToLibraryButtonSelector = '.e2e-test-exploration-return-to-library';
const backToClassroomBreadcrumbSelectorMobile =
  '.e2e-test-mobile-breadcrumbs-classroom';
const backToClassroomLinkSelector = '.e2e-test-classroom-name';
const classroomHeadingSelector = 'h1.e2e-test-classroom-name';

const lessonInfoButton = '.oppia-lesson-info';
const lessonInfoCardSelector = '.oppia-lesson-info-card';
const hintButtonSelector = '.e2e-test-view-hint';
const gotItButtonSelector = '.e2e-test-learner-got-it-button';
const closeSolutionModalButton = '.e2e-test-learner-got-it-button';
const continueToSolutionButton = '.e2e-test-continue-to-solution-btn';
const viewSolutionButton = '.e2e-test-view-solution';
const feedbackPopupSelector = '.e2e-test-exploration-feedback-popup-link';
const feedbackTextarea = '.e2e-test-exploration-feedback-textarea';
const feedbackSubmissionPopupSelector = '.oppia-feedback-popup-container';
const stayAnonymousCheckbox = '.e2e-test-stay-anonymous-checkbox';

const contributorIconInLessonInfoSelctor =
  '.e2e-test-lesson-info-contributor-profile';
const profileContainerSelector = '.e2e-test-profile-container';
const desktopStoryTitleSelector = '.e2e-test-story-title-in-topic-page';
const mobileStoryTitleSelector = '.e2e-test-mobile-story-title';
const chapterTitleSelector = '.e2e-test-chapter-title';
const loginPromptContainer = '.story-viewer-login-container';
const topicNameSelector = '.e2e-test-topic-name';
const topicViewerContainerSelector = '.e2e-test-topic-viewer-container';

const audioForwardButtonSelector = '.e2e-test-audio-forward-button';
const audioBackwardButtonSelector = '.e2e-test-audio-backward-button';
const audioExpandButtonInLPSelector = '.e2e-test-lp-audio-expand-button';
const audioSliderSelector = 'oppia-audio-slider mat-slider';
const playVoiceoverButton = '.e2e-test-play-circle';
const voiceoverDropdown = '.e2e-test-audio-bar';
const pauseVoiceoverButton = '.e2e-test-pause-circle';
const voiceoverSelectSelector = '.e2e-test-audio-lang-select';

// Classroom Page.
const classroomContentHeadingSelector = '.e2e-test-classroom-content-heading';
const classroomNameHeadingSelector = '.e2e-test-classroom-name';
const classroomTileContainerSelector = '.oppia-classroom-tile-container';
const diagnosticTestPlayerSelector = 'oppia-diagnostic-test-player';
const diagnosticTestBoxSelector = '.e2e-test-diagnostic-test-box';
const diagnosticTestHeadingSelector = `${diagnosticTestBoxSelector} h4`;
const diagnosticTestButtonSelector = `${diagnosticTestBoxSelector} a`;
const takeQuizButtonSelector = '.e2e-test-take-diagnostic-test';
const startHereButtonSelector = '.e2e-test-start-here-button';
const startDiagnosticTestButtonSelector = '.e2e-test-start-diagnostic-test';
const skipQuestionButton = '.e2e-test-skip-question-button';
const currentProgessSelector = '.e2e-test-progress-container';

// Common Selectors.
const contributorsContainerSelector = '.e2e-test-contributors-container';
const contributorIconPrefix = `${contributorsContainerSelector} .contributor-`;
const devModeLabelSelector = '.e2e-test-dev-mode';
const lastUpdatedInfoSelector = '.e2e-test-info-card-last-updated';
const storyViewerContainerSelector = '.e2e-test-story-viewer-container';
const storyTitleSelector = '.e2e-test-story-title';
const ratingContainerSelector = '.e2e-test-info-card-rating span:nth-child(2)';
const recommendedNextChapterSelector =
  '.e2e-test-recommended-next-chapter-button';
const returnToStoryFromLastStateSelector =
  '.e2e-test-end-chapter-return-to-story';
const tagsContainerSelector = '.exploration-tags span';
const saveProgressCloseButtonSelector = '.e2e-test-save-progress-close-button';

// Community Library.
const communityLibraryHeading = '.e2e-test-library-main-header';
const communityLibraryGroupHeader = '.e2e-test-library-group-header';

// Creator Guidelines page.
const creatorGuidelinesUrl = testConstants.URLs.CreatorGuidelines;
// "Create an Exploration" opens /creator-dashboard?mode=create, which creates
// a new exploration and redirects to its editor at /create/<exploration_id>.
const newExplorationEditorUrlRegex = new RegExp(`^${baseUrl}/create/[\\w-]+`);
const explorationDesignTipsUrl = testConstants.URLs.ExplorationDesignTips;
// The "forum" link points to /forum, which the server redirects to the Oppia
// Google Group (feconf.GOOGLE_GROUP_URL).
const forumUrl = `${baseUrl}/forum`;
const forumRedirectUrlPrefix = 'https://groups.google.com/forum/';
const forumLinkInCreatorGuidelinesPage = 'a.inline-links:text-is("forum")';
const designTipsLinkInCreatorGuidelinesPage =
  'a.inline-links:text-is("Design Tips")';
const createAnExplorationButtonInCreatorGuidelinesPage =
  'a.oppia-about-button:text-is("Create an Exploration")';
const browseOurExplorationsButtonInCreatorGuidelinesPage =
  'a.oppia-about-button:text-is("Browse our Explorations")';

// Home Page Selectors.
const homePageHeadingSelector =
  '.e2e-test-splash-page .e2e-test-home-page-title';
const browseLessonButtonSelector =
  '.e2e-test-splash-page .e2e-test-explore-lessons-btn';

// Topic page.
const lessonsTabButtonSelector = '.e2e-test-lesson-tab-link';
const lessonsTabContainerSelector = '.e2e-test-lessons-tab-container';
const practiceTabButtonSelector = '.e2e-test-practice-tab-link';
const practiceTabContainerSelector = '.e2e-test-practice-tab-container';
const practiceTabLink = '.e2e-test-practice-tab-link';
const practiceContainer = '.e2e-test-practice-tab-container';
const practiceQuestionHeaderSelector = '.e2e-test-practice-question-header';
const practiceSessionContainerSelector = 'practice-session-page';
const startPracticeButtonSelector = '.e2e-test-practice-start-button';
const subtopicListItemInPracticeTabSelector = '.e2e-test-subtopic-item';
const tabTitleInTopicPageSelector = '.e2e-test-topic-page-tab-title';
const revisionTabButtonSelector = '.e2e-test-study-tab-link';
const revisionTabSelector = 'subtopics-list';
const mathClassroomUrl = testConstants.URLs.MathClassroom;
const subtopicTitleInStudyTabSelector = '.subtopic-title';
const newSubtopicViewerContainerSelector = '.new-subtopic-viewer-container';
const studyGuideTitleSelector = `${newSubtopicViewerContainerSelector} .content-title`;
const studyGuideSectionSelector = `${newSubtopicViewerContainerSelector} .card`;
const expandWorkedExampleButton = '.e2e-test-expand-workedexample';
const collapseWorkedExampleButton = '.e2e-test-collapse-workedexample';
const goToNextStudyGuideButton = '.e2e-test-go-to-next-study-guide-button';
const goToStudyGuideMenuButton = '.e2e-test-go-to-study-guide-menu-button';
const goToPracticeSectionButton = '.e2e-test-go-to-practice-section-button';
const goBackToTopicButton = '.e2e-test-go-back-to-topic-button';
const impactReport2022Url = testConstants.URLs.ImpactReport2022Url;
const impactReport2023Url = testConstants.URLs.ImpactReport2023Url;
const impactReport2024Url = testConstants.URLs.ImpactReport2024Url;

// About page selectors.
const aboutUsHeadingSelector = '.e2e-test-about-us-title';
const aboutUsSubheadingSelector = '.e2e-test-about-page-title-new';
const aboutPageSectionGoalTitleSelector =
  '.oppia-about-foundation-section-goal-title';
const exploreLessonsButtonInAboutUsPageSelector =
  '.e2e-test-about-page-explore-lessons-button';
const androidAppButtonInAboutUsPageSelector =
  '.e2e-test-about-page-android-button';
const partnershipStoryBoardDesktopSelector =
  '.oppia-about-partnerships-cards-container-desktop .oppia-about-partnerships-card';
const partnershipStoryBoardMobileSelector =
  '.oppia-about-partnerships-cards-container-tablet .oppia-about-partnerships-card';
const impactStatsTitleSelector = '.e2e-test-about-oppia-impact-stat-title';
const impactChartContainerSelector = '.e2e-test-about-impact-chart-container';
const impactReportButtonInAboutPage =
  '.e2e-test-about-page-impact-report-button';
const partnerDesktopTabInAboutPage = '.e2e-test-about-page-partner-desktop-tab';
const partnerMobileTabInAboutPage = '.e2e-test-about-page-partner-mobile-tab';
const partnerWithUsDesktopButtonInAboutPage =
  '.e2e-test-about-page-desktop-partner-button';
const partnerWithUsMobileButtonInAboutPage =
  '.e2e-test-about-page-mobile-partner-button';
const partnerLearnMoreDesktopButtonInAboutPage =
  '.e2e-test-about-page-partner-learn-more-desktop-button';
const partnerLearnMoreMobileButtonInAboutPage =
  '.e2e-test-about-page-partner-learn-more-mobile-button';
const partnerWithUsButtonAtTheTopOfPartnershipsPage =
  '.e2e-test-partnerships-page-partner-with-us-button-at-the-top';
const partnerWithUsButtonAtTheBottomOfPartnershipsPage =
  '.e2e-test-partnerships-page-partner-with-us-button-at-the-bottom';
const featuresSectionInAboutPage = '.e2e-test-about-page-features-section';
const featuresAccordionExpandButtonDesktopInAboutPage =
  '.e2e-test-about-page-features-panel-title-desktop';
const featuresAccordionExpandButtonMobileInAboutPage =
  '.e2e-test-about-page-features-panel-title-mobile';
const featuresAccordionCloseButtonDesktopInAboutPage =
  '.e2e-test-about-page-features-panel button';
const featuresAccordionCloseButtonMobileInAboutPage =
  '.e2e-test-about-page-features-panel-close-button';
const featuresAccordionPanelContentDesktopInAboutPage =
  '.e2e-test-about-page-features-panel .panel-content';
const featuresAccordionPanelContentMobileInAboutPage =
  '.e2e-test-about-page-features-panel-content';
const volunteerCarouselSelectorDesktopInAboutPage =
  '.e2e-test-about-page-volunteer-carousel-desktop';
const volunteerCarouselSelectorMobileInAboutPage =
  '.e2e-test-about-page-volunteer-carousel-mobile';
const volunteerCarouselSlideHeadingDesktopInAboutPage =
  '.active .e2e-test-about-page-volunteer-carousel-slide-heading-desktop';
const volunteerCarouselSlideHeadingMobileInAboutPage =
  '.active .e2e-test-about-page-volunteer-carousel-slide-heading-mobile';
const volunteerCarouselNextButtonDesktopInAboutPage =
  '.e2e-test-about-page-volunteer-carousel-next-button-desktop';
const volunteerCarouselNextButtonMobileInAboutPage =
  '.e2e-test-about-page-volunteer-carousel-next-button-mobile';
const volunteerCarouselPrevButtonDesktopInAboutPage =
  '.e2e-test-about-page-volunteer-carousel-prev-button-desktop';
const volunteerCarouselPrevButtonMobileInAboutPage =
  '.e2e-test-about-page-volunteer-carousel-prev-button-mobile';
const volunteerCarouselSlideHeadingsInAboutPage =
  testConstants.AboutPageVolunteerCarouselHeadings;

// Navbar, sidebar and footer selectors for the About menu.
const navbarAboutTabImpactReportButton =
  'a.e2e-test-navbar-impact-report-button';
const mobileSidebarImpactReportButton =
  'a.e2e-mobile-test-sidebar-impact-report-button';
const mobileSidebarExpandImpactReportSubMenuButton =
  'div.e2e-mobile-test-sidebar-expand-impactreport-submenu';
const footerBlogLink = 'a.e2e-test-footer-blog-link';

// Other links in the Oppia footer. The "Donate" and "volunteer" links are in
// the footer's mission text, which has no test classes, so they are found by
// their hrefs.
const footerAboutLink = 'oppia-footer a.e2e-test-footer-about-link';
const footerForumLink = 'oppia-footer a.e2e-test-footer-forum-link';
const footerGetStartedLink = 'oppia-footer a.e2e-test-get-started-link';
const footerCreatorGuidelinesLink =
  'oppia-footer a.e2e-test-creator-guidelines-link';
const footerTeachLink = 'oppia-footer a.e2e-test-teach-link';
const footerCommunityLibraryLink =
  'oppia-footer a.e2e-test-community-library-link';
const footerContactUsLink = 'oppia-footer a.e2e-test-contact-link';
const footerTermsLink = 'oppia-footer a.e2e-test-terms-link';
const footerPrivacyPolicyLink = 'oppia-footer a.e2e-test-privacy-policy-link';
const footerDonateLink =
  'oppia-footer .footer-donate-volunteer a[href="/donate"]';
const footerVolunteerLink =
  'oppia-footer .footer-donate-volunteer a[href="/volunteer"]';

// The footer's social icons and Google Play button lead to external sites, so
// the tests check where they link instead of opening them.
const footerYouTubeIcon = 'oppia-footer a.e2e-test-oppia-youtube-follow';
const footerFacebookIcon = 'oppia-footer a.e2e-test-oppia-facebook-follow';
const footerTwitterIcon = 'oppia-footer a.e2e-test-oppia-twitter-follow';
const footerGithubIcon = 'oppia-footer a.e2e-test-oppia-github-follow';
const footerLinkedInIcon = 'oppia-footer a.e2e-test-oppia-linkedin-follow';
const footerGooglePlayButton = 'oppia-footer a.e2e-test-oppia-android-app';
const oppiaSocials = testConstants.OppiaSocials;

// Donate page selectors and URLs.
const donateUrl = testConstants.URLs.Donate;
const donatePageThanksModalURL = testConstants.URLs.DonatePageThanksModalURL;
const donorBoxIframe = '.e2e-test-donate-page-iframe';
const donatePage = '.donate-content-container';
const donationHeadingSelector = '.e2e-test-donate-heading';
const readyToMakeDonationSelector = '.e2e-test-ready-to-donate-title';
const ourImpactSectionSelector = '.e2e-test-dp-our-impact-section';
const ourLearnersSectionSelector = '.e2e-test-donate-our-learners';
const donationHighlightsSelector = '.e2e-test-donate-highlights';
const ourNetworkHeadingSelector = '.e2e-test-dp-our-network-heading';
const ourNetworkSectionSelector = '.e2e-test-dp-our-network-section';
const thanksForDonatingDismissButton =
  'i.e2e-test-thanks-for-donating-page-dismiss-button';
const thanksForDonatingModalOpen = '.modal-open';
const watchAVideoButtonInDonationModal =
  'a.e2e-test-thanks-for-donating-page-watch-a-video-button';
const readOurBlogButtonInDonationModal =
  'a.e2e-test-thanks-for-donating-page-read-our-blog-button';
const donateThanksWatchAVideoUrl =
  testConstants.URLs.DonatePageThanksModalWatchAVideoUrl;

// Navbar and sidebar selectors for Donate.
const navbarGetInvolvedTab = 'a.e2e-test-navbar-get-involved-menu';
const navbarGetInvolvedTabDonateButton =
  'a.e2e-test-navbar-get-involved-menu-donate-button';
const navbarDonateDesktopButton = 'a.e2e-test-navbar-donate-desktop-button';
const navbarDonateMobileButton = 'a.e2e-test-navbar-donate-mobile-button';
const mobileSidebarExpandGetInvolvedMenuButton =
  'div.e2e-mobile-test-sidebar-expand-get-involved-menu';
const mobileSidebarGetInvolvedMenuDonateButton =
  'a.e2e-mobile-test-sidebar-get-involved-menu-donate-button';

// SEO and sitemap selectors and URLs.
const teachersUrl = testConstants.URLs.Teachers;
const parentsUrl = testConstants.URLs.Parents;
const robotsTxtUrl = testConstants.URLs.RobotsTxt;
const sitemapXmlUrl = testConstants.URLs.SitemapXml;
const sitemapXmlLocTag = '<loc>';
const metaOgTitleSelector = 'meta[property="og:title"]';
const metaDescriptionSelector =
  'meta[name="description"], meta[itemprop="description"]';
const metaOgDescriptionSelector = 'meta[property="og:description"]';
const metaApplicationNameSelector = 'meta[name="application-name"]';

// Navbar and sidebar selectors for Volunteer.
const navbarGetInvolvedTabVolunteerButton =
  'a.e2e-test-navbar-get-involved-menu-volunteer-button';
const mobileSidebarGetInvolvedMenuVolunteerButton =
  'a.e2e-mobile-test-sidebar-get-involved-menu-volunteer-button';

// Volunteer page selectors and URL.
const volunteerUrl = testConstants.URLs.Volunteer;
const volunteerIdealistPageUrl = testConstants.URLs.VolunteerIdealistPage;
const volunteerPageHeadingSelector = '.e2e-test-volunteer-page-headings';
const exploreVolunteerOpeningsButtonAtTheTopOfVolunteerPage =
  '.e2e-test-volunteer-page-explore-volunteer-openings-button-at-the-top';
const exploreVolunteerOpeningsButtonAtTheBottomOfVolunteerPage =
  '.e2e-test-volunteer-page-explore-volunteer-openings-button-at-the-bottom';
const tabsSectionInVolunteerPage = '.e2e-test-volunteer-page-tabs-section';
const tabsPreviousButtonInVolunteerPage =
  '.e2e-test-volunteer-page-tabs-prev-btn';
const tabsNextButtonInVolunteerPage = '.e2e-test-volunteer-page-tabs-next-btn';
const tabsFirstVolunteerExpectationsInVolunteerPage =
  '.e2e-test-volunteer-page-first-expectations';
const tabsSecondVolunteerExpectationsInVolunteerPage =
  '.e2e-test-volunteer-page-second-expectations';
// This is a Material tab label, so it is not prefixed with "e2e-test".
const tabsLabelsInVolunteerPage = '.mat-tab-label';

// Footer and Teach page navigation selectors.

const footerVersionInfoSelector = '.e2e-test-footer-version-info';
const mobileSidebarTeachButton = 'a.e2e-mobile-test-sidebar-teach-button';
const teachUrl = testConstants.URLs.Teach;
const navbarAboutTabTeachButton = 'a.e2e-test-navbar-about-menu-teach-button';

// Parents and Teachers Page.
const subheadingInParentsAndTeachersPageSelector =
  '.e2e-test-teach-page-subheading';
const parentsTeachersGuideUrl = testConstants.URLs.ParentsTeachersGuideUrl;
const blogPageLink = new URL(testConstants.URLs.Blog).pathname;
const blogButtonInTeachPage = '.e2e-test-teach-page-blog-button';
const guideButtonInTeachPage = '.e2e-test-teach-page-guide-button';
const androidUrl = testConstants.URLs.Android;
const exploreLessonsButtonAtTheTopInTeachPage =
  '.e2e-test-teach-page-explore-lessons-button-at-the-top';
const exploreLessonsButtonAtTheBottomInTeachPage =
  '.e2e-test-teach-page-explore-lessons-button-at-the-bottom';
const getAndroidAppButtonInTeachPage =
  '.e2e-test-teach-page-download-android-app-button';
const testimonialCarouselSelectorInTeachPage =
  '.e2e-test-teach-page-testimonial-carousel';
const testimonialCarouselNamesInTeachPage =
  testConstants.TeachPageTestimonialsNames;
const testimonialCarouselIndicatorsInTeachPage = '.carousel-indicators li';
const testimonialCarouselNameInTeachPage =
  '.carousel-item.active .e2e-test-teach-page-testimonial-name';
const testimonialCarouselNextButton =
  '.e2e-test-teach-page-testimonial-carousel-next-btn';
const testimonialCarouselPrevButton =
  '.e2e-test-teach-page-testimonial-carousel-prev-btn';
const lessonCreatorLinkedInUrl = testConstants.URLs.LessonCreatorLinkedInUrl;
const lessonCreatorLinkedinButtonInTeachPage =
  '.e2e-test-teach-page-linkedin-button';
const creatorsCarouselNamesInTeachPage = testConstants.TeachPageCreatorsNames;
const creatorsCarouselSelectorInTeachPage =
  '.e2e-test-teach-page-creators-carousel';
const creatorsCarouselPrevButton =
  '.e2e-test-teach-page-creators-carousel-prev-btn';
const creatorsCarouselNextButton =
  '.e2e-test-teach-page-creators-carousel-next-btn';
const creatorsCarouselNameInTeachPage =
  '.e2e-test-teach-page-lesson-creator-name';
const lessonCreationSectionInTeachPage =
  '.e2e-test-teach-page-lesson-creation-section';
const lessonCreationAccordionExpandButtonInTeachPage =
  '.e2e-test-teach-page-lesson-panel-title';
const lessonCreationAccordionCloseButtonInTeachPage =
  '.e2e-test-teach-page-lesson-panel button';
const lessonCreationAccordionPanelContentInTeachPage =
  '.e2e-test-teach-page-lesson-panel .panel-content';

// Newsletter selectors and URLs.
const newsletterEmailInputField = '.e2e-test-newsletter-input';
const newsletterSubscribeButton = '.e2e-test-newsletter-subscribe-btn';
const newsletterSubscriptionThanksMessage =
  '.e2e-test-thanks-subscribe-message';
const watchAVideoButtonInThanksForSubscribe =
  '.e2e-test-thanks-for-subscribe-watch-video-btn';
const readOurBlogButtonInThanksForSubscribe =
  '.e2e-test-thanks-for-subscribe-read-blog-btn';
const watchAVideoUrl = 'https://youtu.be/OConyxG7HaM';
const readBlogUrl = testConstants.URLs.ReadBlogLink;

// Selectors for the blog page.
const blogWelcomeHeadingSelector = '.e2e-test-blog-welcome-heading';
const blogPostListSelector = '.e2e-test-blog-post-list';
const blogPostTileItemSelector = '.e2e-test-blog-post-tile-item';
const blogPostTitleSelector = '.e2e-test-blog-post-tile-title';
const blogPostAuthorSelector = '.e2e-test-username-visible';
const blogPostPublishDateSelector = '.mobile-published-date';
const blogPostTagContainerSelector = '.e2e-test-blog-tag-container';
const blogPaginationSelector = '.e2e-test-pagination';
const blogPaginationNextSelector = '.e2e-test-pagination-next-button';
const blogPaginationPrevSelector = '.e2e-test-pagination-prev-button';
const blogPostTagSelector = '.e2e-test-blog-post-tag';
const postsDisplayHeadingSelector = '.posts-display-heading';

// Selectors for the blog post page.
const blogPostPageCardSelector = '.e2e-test-oppia-blog-post-page-card';
const blogPostTitleContainerSelector =
  '.e2e-test-blog-post-page-title-container';
const blogAuthorNameSelector = '.e2e-test-author-name';
const blogPostContentSelector = '.e2e-test-blog-post-content';
const blogCardTagContainerSelector = '.blog-card-tag-container';
const blogShareButtonSelector = '.share-blog-post-button';
const blogSuggestedForYouSectionSelector = '.post-to-recommend-section';
const blogSuggestedForYouHeadingSelector = '.post-to-recommend-section-heading';
const commonModalTitleSelector = '.e2e-test-modal-header';
const commonModalBodySelector = '.e2e-test-modal-body';

// Get Started page.
const getStartedUrl = testConstants.URLs.GetStarted;
const welcomeToOppiaUrl = testConstants.URLs.WelcomeToOppia;
const electromagnetismUrl = testConstants.URLs.Electromagnetism;
const programmingWithCarlaUrl = testConstants.URLs.ProgrammingWithCarla;
const creatingAnExplorationUrl = testConstants.URLs.CreatingAnExploration;
const embeddingAnExplorationUrl = testConstants.URLs.EmbeddingAnExploration;
// The "create one here" link points to Google's sign-up entry point, which
// redirects to testConstants.URLs.ExternalLink.GoogleSignUp.
const googleSignUpLinkUrl = 'https://accounts.google.com/SignUp';
const getStartedPageHeading = '.e2e-test-get-started-page';
const getStartedPageLink = (text: string): string =>
  `.oppia-get-started a:text-is("${text}")`;

// Contact Us selectors and URLs.
const navbarGetInvolvedTabContactUsButton =
  'a.e2e-test-navbar-get-involved-menu-contact-us-button';
const mobileSidebarGetInvolvedMenuContactUsButton =
  'a.e2e-mobile-test-sidebar-get-involved-menu-contact-us-button';
const contactUsSubheadingSelector = '.e2e-test-contact-subheading';
const contactUsContentCard = '.e2e-test-contact-page-content';
const contactUsContentCardHeadingSelector = `${contactUsContentCard} h2`;

export class LoggedOutUser extends BaseUser {
  private storedCollectionUrl: URL | null = null;

  /**
   * Changes the language of the lesson.
   * @param {string} languageCode - The code of the language to change to.
   */
  async changeLessonLanguage(languageCode: string): Promise<void> {
    await this.expectElementToBeVisible(lessonLanguageSelector);
    await this.select(lessonLanguageSelector, languageCode);
    await this.waitForNetworkIdle();
    await this.waitForPageToFullyLoad();

    // Post check: check if value has changed to new code.
    const selectedLanguageCode = await this.page.$eval(
      lessonLanguageSelector,
      el => (el as HTMLSelectElement).value
    );
    if (selectedLanguageCode !== languageCode) {
      throw new Error(
        `Expected language code to be ${languageCode}, but found ${selectedLanguageCode}`
      );
    }
  }

  /**
   * Clears all text from the username input field.
   */
  async clearUsernameInput(): Promise<void> {
    await this.clearAllTextFrom(signUpUsernameInputField);
  }

  /**
   * Function to click the Browse Lessons button on the home page.
   */
  async clickBrowseLessonsButtonInHomePage(): Promise<void> {
    await this.clickOnElementWithSelector(browseLessonButtonSelector);
    showMessage('Clicked on browse lessons button.');

    await this.expectElementToBeVisible(browseLessonButtonSelector, false);
  }

  /**
   * Click on create account button in save progress modal
   */
  async clickOnCreateAccountButtonInSaveProgressModal(): Promise<void> {
    await this.expectElementToBeVisible(lessonInfoSignUpButtonSelector);
    await this.waitForElementToStabilize(lessonInfoSignUpButtonSelector);
    await this.clickOnElementWithSelector(lessonInfoSignUpButtonSelector);

    await this.expectElementToBeVisible(lessonInfoSignUpButtonSelector, false);
  }

  /**
   * Clicks on first contributor in Lesson Info model.
   */
  async clickOnProfileIconInLessonInfoModel(): Promise<void> {
    await this.expectElementToBeVisible(contributorIconInLessonInfoSelctor);
    await this.waitForElementToStabilize(contributorIconInLessonInfoSelctor);
    await this.clickOnElementWithSelector(contributorIconInLessonInfoSelctor);
    await this.expectElementToBeVisible(profileContainerSelector);

    expect(this.page.url()).toContain('/profile');
  }

  /**
   * Function to change the site language to the given language code.
   * @param {string} langCode - The language code to change the site language to. Example: 'pt-br', 'en'
   */
  async changeSiteLanguage(langCode: string): Promise<void> {
    const languageOption = `.e2e-test-i18n-language-${langCode} a`;

    if (this.isViewportAtMobileWidth()) {
      // This is required to ensure the language dropdown is visible in mobile view,
      // if the earlier movements of the page have hidden it and since the inbuilt
      // scrollIntoView function call of the clickOn function didn't work as expected.
      await this.page.evaluate(() => {
        window.scrollTo(0, 0);
      });
    }
    const languageDropdownElement =
      await this.expectElementToBeVisible(languageDropdown);
    if (!languageDropdownElement) {
      throw new Error('Language dropdown element not found');
    }
    const initialDirection = await this.page.evaluate(
      () => localStorage.getItem('direction') || 'ltr'
    );

    await this.clickOnElement(languageDropdownElement);

    // Attach the load listener before clicking, since the app reloads
    // itself if the language direction changes.
    const loadPromise = this.page.waitForEvent('load');
    // Avoid an unhandled rejection if no reload happens.
    loadPromise.catch(() => {});
    const languageAppliedPromise = this.page.waitForFunction(
      (code: string) => document.documentElement.lang === code,
      langCode,
      {timeout: 10000}
    );

    await this.clickOnElementWithSelector(languageOption);
    await languageAppliedPromise;

    // Read the new direction with a navigation-safe wait: when the
    // direction changes, the app reloads itself, and a one-shot
    // page.evaluate can fail with an execution-context-destroyed
    // error during that navigation. waitForFunction keeps polling
    // in the new document after the reload.
    const expectedDirection = ['ar', 'prs', 'he', 'fa', 'ps', 'ur'].includes(
      langCode.split('-')[0]
    )
      ? 'rtl'
      : 'ltr';
    await this.page.waitForFunction(
      (direction: string) =>
        (localStorage.getItem('direction') || 'ltr') === direction,
      expectedDirection,
      {timeout: 10000}
    );
    const newDirection = expectedDirection;
    if (newDirection !== initialDirection) {
      // The app reloads itself when the direction changes.
      await loadPromise;
    } else {
      // Here we need to reload the page again to confirm the
      // language change.
      await this.reloadPage();
    }
    await this.page.waitForFunction(
      ({code, direction}: {code: string; direction: string}) =>
        document.documentElement.lang === code &&
        (localStorage.getItem('direction') || 'ltr') === direction,
      {code: langCode, direction: newDirection}
    );
  }

  /**
   * Changes the site language for an embedded exploration without reloading
   * the page, since reloading resets the language in the embedded player.
   * @param {string} langCode - The language code to change to. Example: 'es', 'pt-br'
   */
  async changeSiteLanguageForEmbeddedExploration(
    langCode: string
  ): Promise<void> {
    const languageOption = `.e2e-test-i18n-language-${langCode} a`;

    if (this.isViewportAtMobileWidth()) {
      await this.page.evaluate(() => {
        window.scrollTo(0, 0);
      });
    }
    const languageDropdownElement =
      await this.expectElementToBeVisible(languageDropdown);
    if (!languageDropdownElement) {
      throw new Error('Language dropdown element not found');
    }
    await this.clickOnElement(languageDropdownElement);
    await this.clickOnElementWithSelector(languageOption);
    await this.waitForNetworkIdle();
    await this.waitForPageToFullyLoad();
  }

  /**
   * Checks if the progress URL validity info matches the expected text. (To be used when save progress modal is opened.)
   * @param {string} expectedText - The expected validity info text.
   */
  async checkProgressUrlValidityInfo(expectedText: string): Promise<void> {
    await this.expectElementToBeVisible(validityInfoTextSelector);
    const validityInfoText = await this.getTextContent(
      validityInfoTextSelector
    );

    if (validityInfoText !== expectedText) {
      throw new Error(
        `Validity info text does not match expected text. Found: ${validityInfoText}, Expected: ${expectedText}`
      );
    }
  }

  /**
   * Chooses an action in the progress remainder.
   * @param {string} action - The action to choose. Can be 'Restart' or 'Resume'.
   */
  async chooseActionInProgressRemainder(
    action: 'Restart' | 'Resume'
  ): Promise<void> {
    await this.expectElementToBeVisible(progressRemainderModalSelector);
    await this.expectElementToBeVisible(restartExplorationButton);
    await this.expectElementToBeVisible(resumeExplorationButton);

    if (action === 'Restart') {
      await this.clickAndWaitForNavigation(restartExplorationButton, true);
    } else if (action === 'Resume') {
      await this.clickOnElementWithSelector(resumeExplorationButton);
      // Closing checkpoint modal if appears.
      const closeLessonInfoTooltipElement = await this.page.$(
        closeLessonInfoTooltipSelector
      );
      if (closeLessonInfoTooltipElement) {
        await this.clickOnElementWithSelector(closeLessonInfoTooltipSelector);
      }
    } else {
      throw new Error(
        `Invalid action: ${action}. Expected 'Restart' or 'Resume'.`
      );
    }
  }

  /**
   * Function to click the About button in the About Menu on navbar
   * and check if it opens the About page.
   */
  async clickAboutButtonInAboutMenuOnNavbar(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileNavbarButtonSelector);
      await this.openMobileSidebar();

      // Wait for Angular to be stable before clicking the expand button.
      await this.waitForAngularStability();

      await this.page
        .locator(mobileSidebarExpandAboutMenuButton)
        .dispatchEvent('click');

      // Wait for the About submenu to expand and the About button to be visible.
      await this.expectElementToBeVisible(mobileSidebarAboutButton);
      await this.clickButtonToNavigateToNewPage(
        mobileSidebarAboutButton,
        aboutUrl
      );
    } else {
      await this.expectElementToBeVisible(navbarAboutTab);
      await this.clickOnElementWithSelector(navbarAboutTab);
      await this.clickButtonToNavigateToNewPage(
        navbarAboutTabAboutButton,
        aboutUrl
      );
    }
  }

  /**
   * Function to click a button and check if it opens the expected destination.
   * @param {string} button - The selector of the button to click.
   * @param {string} expectedDestinationPageUrl - The expected URL of the destination page after clicking the button.
   * @param {boolean} useSelector - Whether to use the selector for clicking (default: true). If false, the button is treated as an ElementHandle.
   */
  private async clickButtonToNavigateToNewPage(
    button: string,
    expectedDestinationPageUrl: string,
    useSelector: boolean = true
  ): Promise<void> {
    await this.clickAndWaitForNavigation(button, useSelector);
    await this.expectPageURLToContain(expectedDestinationPageUrl);
  }

  /**
   * Clicks on the start here button in the classroom page.
   */
  async clickOnStartHereButtonInClassroomPage(): Promise<void> {
    await this.expectElementToBeVisible(startHereButtonSelector);

    await this.clickAndWaitForNavigation(startHereButtonSelector, true);
    await this.expectElementToBeVisible(startHereButtonSelector, false);
  }

  /**
   * Clicks on the take quiz button in the classroom page.
   */
  async clickOnTakeQuizButtonInClassroomPage(): Promise<void> {
    await this.expectElementToBeVisible(takeQuizButtonSelector);

    await this.clickOnElementWithSelector(takeQuizButtonSelector);
    await this.expectElementToBeVisible(takeQuizButtonSelector, false);
  }

  /**
   * Function to close the attribution modal.
   */
  async closeAttributionModal(): Promise<void> {
    await this.expectElementToBeVisible(closeAttributionModalButton);
    await this.clickOnElementWithSelector(closeAttributionModalButton);
    showMessage('Attribution modal closed successfully');

    await this.expectElementToBeVisible(closeAttributionModalButton, false);
  }

  /**
   * Function to close the hint modal.
   */
  async closeHintModal(): Promise<void> {
    await this.expectElementToBeVisible(gotItButtonSelector);
    await this.clickOnElementWithSelector(gotItButtonSelector);
    await this.expectElementToBeVisible(gotItButtonSelector, false);
  }

  /**
   * Closes the lesson info modal.
   */
  async closeLessonInfoModal(): Promise<void> {
    await this.clickOnElementWithSelector(closeLessonInfoButton);
    await this.expectElementToBeVisible(lessonInfoCardSelector, false);
  }

  /**
   * Function to close the save progress menu.
   */
  async closeSaveProgressMenu(): Promise<void> {
    await this.clickOnElementWithSelector(saveProgressCloseButtonSelector);
    await this.expectElementToBeVisible(saveProgressCloseButtonSelector, false);
  }

  /**
   * Closes the solution modal by clicking on the close solution modal button.
   */
  async closeSolutionModal(): Promise<void> {
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(closeSolutionModalButton);
    await this.clickOnElementWithSelector(closeSolutionModalButton);
    await this.expectElementToBeVisible(closeSolutionModalButton, false);
  }

  /**
   * Function to navigate to the next card in the preview tab.
   * @param {boolean} skipVerification - Whether to skip verification of the card content.
   */
  async continueToNextCardAsLoggedOutUser(
    skipVerification: boolean = false
  ): Promise<void> {
    const explorationPlayerUtils = new ExplorationEditorUtils(this);
    await explorationPlayerUtils.continueToNextCard(skipVerification);
  }

  /**
   * Continue to next practice question
   */
  async continueToNextPracticeQuestion(): Promise<void> {
    const currentCardContentSelector = `${stateConversationContent} p`;
    await this.expectElementToBeVisible(currentCardContentSelector);

    const initialHeading = await this.page.$eval(
      practiceQuestionHeaderSelector,
      el => el?.textContent?.trim() ?? ''
    );
    try {
      await this.page.waitForSelector(nextCardButton, {timeout: 7000});
      await this.clickOnElementWithSelector(nextCardButton);
    } catch (error) {
      if (error instanceof Error && error.message.includes('Timeout')) {
        await this.clickOnElementWithSelector(nextCardArrowButton);
      } else {
        throw error;
      }
    }

    await this.page.waitForFunction(
      ({selector, heading}: {selector: string; heading: string}) => {
        const element = document.querySelector(selector);
        // In case of last question, the element should be hidden,
        // else it should have different heading.
        return !element || element.textContent?.trim() !== heading;
      },
      {selector: practiceQuestionHeaderSelector, heading: initialHeading},
      {timeout: 60000}
    );
  }

  /**
   * Clicks on the next recommended chapter button.
   */
  async continueToNextRecommendedLesson(): Promise<void> {
    await this.clickOnElementWithSelector(recommendedNextChapterSelector);
    await this.expectElementToBeVisible(recommendedNextChapterSelector, false);
  }

  /**
   * Copies the progress URL to the clipboard and returns the copied text. (To be used when save progress modal is opened.)
   */
  async copyProgressUrl(): Promise<string> {
    try {
      // OverridePermissions is used to allow clipboard access.
      await this.page
        .context()
        .grantPermissions(['clipboard-read', 'clipboard-write'], {
          origin: 'http://localhost:8181',
        });

      // Click on the copy button.
      await this.waitForPageToFullyLoad();
      await this.expectElementToBeVisible(copyProgressUrlButton);
      await this.clickOnElementWithSelector(copyProgressUrlButton);

      // Reading the clipboard data.
      const clipboardData = await this.page.evaluate(async () => {
        return await navigator.clipboard.readText();
      });

      if (!clipboardData) {
        throw new Error('Failed to copy the exploration URL.');
      }

      return clipboardData;
    } catch (error) {
      console.error('An error occurred:', error);
      throw error;
    }
  }

  /**
   * Expands the voiceover bar by clicking on the dropdown.
   */
  async expandVoiceoverBar(): Promise<void> {
    await this.expectElementToBeVisible(voiceoverDropdown);
    await this.clickOnElementWithSelector(voiceoverDropdown);
    await this.expectElementToBeVisible(voiceoverDropdown, false);
  }

  /**
   * Checks if the current voiceover language matches the expected language.
   * @param language - The expected language.
   */
  async expectCurrentVoiceoverLanguageToBe(language: string): Promise<void> {
    await this.expectElementToBeVisible(voiceoverSelectSelector);
    await this.expectElementValueToBe(voiceoverSelectSelector, language);
  }

  /**
   * Checks if value of input is equal to the given value.
   * @param {string} value - The value to check.
   */
  async expectAnswerInputValueToBe(value: string): Promise<void> {
    await this.expectElementValueToBe(floatFormInput, value);
  }

  /**
   * Checks if the HTML string is present in the HTML section.
   * @param {string} htmlString - The HTML string to check for.
   */
  async expectAttributionInHtmlSectionToBe(htmlString: string): Promise<void> {
    await this.expectElementToBeVisible(attributionHtmlCodeSelector);
    const attributionHtmlCode = await this.getTextContent(
      attributionHtmlCodeSelector
    );

    if (!attributionHtmlCode.includes(htmlString)) {
      throw new Error(
        `Expected HTML string "${htmlString}" not found in the HTML section. Actual HTML: "${attributionHtmlCode}"`
      );
    }
  }

  /**
   * Checks if the text string is present in the print text.
   * @param {string} textString - The text string to check for.
   */
  async expectAttributionInPrintToBe(textString: string): Promise<void> {
    await this.expectElementToBeVisible(attributionPrintTextSelector);

    const attributionPrintText = await this.getTextContent(
      attributionPrintTextSelector
    );

    if (!attributionPrintText.includes(textString)) {
      throw new Error(
        `Expected text string "${textString}" not found in the print text. Actual text: "${attributionPrintText}"`
      );
    }
  }

  /**
   * Checks if audio expand button is visible in lesson player and in exploration preview.
   */
  async expectAudioExpandButtonToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(audioExpandButtonInLPSelector);
    showMessage('Audio Expand button is visible in lesson player.');
  }

  /**
   * Checks if audio forward and backward buttons are visible in lesson player.
   */
  async expectAudioForwardBackwardButtonToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(audioBackwardButtonSelector);
    await this.expectElementToBeVisible(audioForwardButtonSelector);

    showMessage(
      'Audio forward and backward buttons are visible in lesson player.'
    );
  }

  /**
   * Checks if the current card's content matches the expected content.
   * @param {string} expectedCardContent - The expected content of the card.
   */
  async expectCardContentToMatch(expectedCardContent: string): Promise<void> {
    await this.waitForPageToFullyLoad();

    await this.expectElementToBeVisible(`${stateConversationContent} p`);
    const element = await this.page.$(`${stateConversationContent} p`);
    const cardContent = await this.page.evaluate(
      element => element?.textContent || '',
      element
    );
    expect(cardContent.trim()).toBe(expectedCardContent);
    showMessage('Card content is as expected.');
  }

  /**
   * Verifies that the expected number of classroom cards are present on the
   * classrooms page.
   * @param {number} classroomsCount - The expected number of classrooms.
   */
  async expectClassroomCountInClassroomsPageToBe(
    classroomsCount: number
  ): Promise<void> {
    if (classroomsCount > 0) {
      await this.expectElementToBeVisible(classroomTileContainerSelector);
    }
    await expect(this.page.locator(classroomTileContainerSelector)).toHaveCount(
      classroomsCount
    );
    showMessage(
      `${classroomsCount} classrooms are present in classrooms page.`
    );
  }

  /**
   * Check if collapsible RTE element is present or not.
   * @param {string} header - The header of collapsible RTE element.
   * @param {string} content - The content collapsible RTE element should have.
   */
  async expectCollapsibleRTEToBePresent(
    header: string = 'Sample Header',
    content: string = 'You have opened the collapsible block.'
  ): Promise<void> {
    await this.expectElementToBeVisible(collapsibleRTEHeaderSelector);
    const collapsibleRTEHeader = await this.page.$(
      collapsibleRTEHeaderSelector
    );
    if (!collapsibleRTEHeader) {
      throw new Error('Collapsible RTE header not found.');
    }
    const collapsibleRTEHeaderText = await this.page.evaluate(
      element => element.textContent?.trim(),
      collapsibleRTEHeader
    );
    if (collapsibleRTEHeaderText !== header) {
      throw new Error(
        `Expected collapsible RTE header to be ${header}, but it was ${collapsibleRTEHeaderText}`
      );
    }

    await this.clickOnElementWithSelector(collapsibleRTEHeaderSelector);
    await this.expectElementToBeVisible(collapsibleRTEContentSelector);
    const collapsibleRTEContent = await this.page.$(
      collapsibleRTEContentSelector
    );
    const collapsibleRTEContentText = await this.page.evaluate(
      element => element?.textContent,
      collapsibleRTEContent
    );
    expect(collapsibleRTEContentText).toContain(content);
  }

  /**
   * Function to verify the community library group header is present.
   * @param {string[]} groupHeaders - The group headers to verify.
   */
  async expectCommunityLibraryGroupHeaderToContain(
    groupHeaders: string[]
  ): Promise<void> {
    await this.expectElementToBeVisible(communityLibraryGroupHeader);

    const communityLibraryGroupHeaderText = await this.page.$$eval(
      communityLibraryGroupHeader,
      el => el.map(el => el.textContent)
    );

    for (const groupHeader of groupHeaders) {
      if (
        communityLibraryGroupHeaderText?.some(el =>
          el?.trim().includes(groupHeader)
        ) === false
      ) {
        throw new Error(
          `Failed: Community library group header does not contain ${groupHeader}.\nActual: ${communityLibraryGroupHeaderText}`
        );
      }
      showMessage(
        `Success: Community library group header contains ${groupHeader}.`
      );
    }
  }

  /**
   * Function to verify the community library heading is present.
   * @param {string} heading - The heading to verify.
   */
  async expectCommunityLibraryHeadingToBePresent(
    heading: string
  ): Promise<void> {
    await this.expectElementToBeVisible(communityLibraryHeading);

    const communityLibraryHeadingText = await this.getTextContent(
      communityLibraryHeading
    );

    if (communityLibraryHeadingText?.trim() !== heading) {
      throw new Error(
        `Expected community library heading to be ${heading}, but found ${communityLibraryHeadingText}`
      );
    }

    showMessage(`Success: Community library heading is ${heading}.`);
  }

  /**
   * Checks if the concept card link in the lesson works properly.
   * @param {string} content - The expected content of the concept card.
   */
  async expectConceptCardLinkInLessonToWorkProperly(
    content: string
  ): Promise<void> {
    await this.expectElementToBeVisible(conceptCardLinkSelector);

    const conceptCard = await this.page.$(conceptCardLinkSelector);
    if (!conceptCard) {
      throw new Error('Concept card link not found.');
    }
    await this.waitForElementToStabilize(conceptCard);

    await this.clickOnElementWithSelector(conceptCardLinkSelector);
    await this.expectElementContentToContain(
      conceptCardViewerSelector,
      content
    );

    await this.waitForElementToStabilize(conceptCardCloseButtonSelector);
    await this.clickOnElementWithSelector(conceptCardCloseButtonSelector);
    await this.expectElementToBeVisible(conceptCardViewerSelector, false);
  }

  /**
   * Checks if "Continue" button is present in the lesson card.
   * @param {boolean} status - Boolean value representing that button should be present or not. Default is true (visible)
   */
  async expectContinueToNextCardButtonToBePresent(
    status: boolean = true
  ): Promise<void> {
    if (status) {
      await this.expectElementToBeVisible(nextCardButton);
      showMessage('Continue button is present.');
      return;
    } else {
      try {
        await this.expectElementToBeVisible(nextCardButton);
        throw new Error('Continue button is present, but it should not be.');
      } catch (error) {
        if (error instanceof Error && error.message.includes('Timeout')) {
          showMessage('Continue button is not present, as expected.');
        } else {
          throw error;
        }
      }
    }
  }

  /**
   * Verifies the contributor icon in the lesson info modal.
   * @param {string} contributorName - The name of the contributor.
   * @param {number} index - The 1-based index of the contributor.
   */
  async expectContributorsInLessonInfoModalToBe(
    contributorName: string,
    index: number
  ): Promise<void> {
    await this.expectElementToBeVisible(contributorsContainerSelector);
    await this.expectElementToBeVisible(`${contributorIconPrefix}${index - 1}`);

    const contributorIcon = await this.page.$(
      `${contributorIconPrefix}${index - 1}`
    );
    if (!contributorIcon) {
      throw new Error('Contributor icon not found');
    }

    const userNameInAltText = await contributorIcon.$eval('img', el =>
      el.getAttribute('alt')
    );

    expect(userNameInAltText).toBe(contributorName);
  }

  /**
   * Checks if the "Create Account" button is present in the save progress modal (which can be opened from the lesson info modal once first checkpoint is reached).
   */
  async expectCreateAccountToBePresent(): Promise<void> {
    await this.waitForStaticAssetsToLoad();
    await this.expectElementToBeVisible(createAccountButton);
    showMessage('Create Account button is present.');
  }

  /**
   * Function to verify the dev mode label is visible or not.
   * @param {boolean} visible - Whether the dev mode label should be visible or not.
   */
  async expectDevModeLabelToBeVisible(visible: boolean = true): Promise<void> {
    try {
      await this.expectElementToBeVisible(devModeLabelSelector);

      if (visible) {
        showMessage('Verified: Dev mode label is visible.');
      } else {
        throw new Error('Dev mode label is visible.');
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('Timeout')) {
        if (visible) {
          throw new Error('Dev mode label is not visible.');
        } else {
          showMessage('Verified: Dev mode label is not visible.');
        }
      } else {
        throw error;
      }
    }
  }

  /**
   * Function to verify the diagnostic test box is present.
   * @param {string} expectedHeading - The expected heading of the diagnostic test box.
   * @param {string} expectedButtonText - The expected button text of the diagnostic test box.
   */
  async expectDiagnosticTestBoxToBePresent(
    expectedHeading: string,
    expectedButtonText: string
  ): Promise<void> {
    await this.expectElementToBeVisible(diagnosticTestBoxSelector);

    const headings = (
      await this.page.locator(diagnosticTestHeadingSelector).allTextContents()
    ).map(text => text.trim());
    expect(headings).toContain(expectedHeading);

    showMessage(`Success: Heading is ${expectedHeading}.`);

    const buttons = (
      await this.page.locator(diagnosticTestButtonSelector).allTextContents()
    ).map(text => text.trim());
    expect(buttons).toContain(expectedButtonText);
    showMessage(`Success: Button is ${expectedButtonText}.`);
  }

  /**
   * Checks if embed button works properly, and shows correct embed code.
   * @param {string} expectedCode - The expected embed code.
   */
  async expectEmbedClassroomLinkToWorkProperly(
    expectedCode: string
  ): Promise<void> {
    await this.waitForStaticAssetsToLoad();
    await this.clickOnElementWithSelector(embedLessonButton);
    await this.expectElementToBeVisible(embedCodeSelector);
    const embedCode = await this.getTextContent(embedCodeSelector);
    if (embedCode?.trim() !== expectedCode) {
      throw new Error(
        'Embed code does not match the expected code. Expected: ' +
          expectedCode +
          ', Found: ' +
          embedCode
      );
    }
    await this.clickOnElementWithSelector(closeButtonSelector);
    await this.expectElementToBeVisible(embedCodeSelector, false);
  }

  /**
   * Checks if the embed classroom in lesson info works properly.
   * @param {string} explorationId The exploration id.
   */
  async expectEmbedClassroomInLessonInfoToWorkProperly(
    explorationId: string
  ): Promise<void> {
    const expectedCode = `<iframe src="http://localhost:8181/embed/exploration/${explorationId}" width="700" height="1000">`;

    await this.expectEmbedClassroomLinkToWorkProperly(expectedCode);
  }

  /**
   * Checks if the error message for wrong input is present.
   * @param {string} errorMessage - The expected error message.
   */
  async expectErrorMessageForWrongInputToBe(
    errorMessage: string
  ): Promise<void> {
    await this.expectTextContentToContain(
      wrongInputErrorContainerSelector,
      errorMessage
    );
  }

  /**
   * Function to verify if the exploration is completed via checking the toast message.
   * @param {string} message - The expected toast message.
   */
  async expectExplorationCompletionToastMessage(
    message: string
  ): Promise<void> {
    await this.expectElementToBeVisible(explorationCompletionToastMessage);

    const toastMessage = await this.page.$eval(
      explorationCompletionToastMessage,
      element => element.textContent
    );

    if (!toastMessage || !toastMessage.includes(message)) {
      throw new Error('Exploration did not complete successfully');
    }

    showMessage('Exploration has completed successfully');

    await this.expectElementToBeVisible(
      explorationCompletionToastMessage,
      false
    );
  }

  /**
   * Verifies that the feedback submission was successful by checking for the presence of the feedback popup.
   */
  async expectFeedbackSubmissionPopupToAppear(): Promise<void> {
    try {
      await this.page.waitForFunction(
        `document.querySelector('${feedbackSubmissionPopupSelector}') !== null`,
        {timeout: 5000}
      );
      showMessage('Feedback submitted successfully');
    } catch (error) {
      throw new Error('Feedback was not successfully submitted');
    }
  }

  /**
   * Checks if fraction input is visible.
   */
  async expectFractionInputToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(fractionInputSelector);
  }

  /**
   * Checks if button with "left arrow" icon is present to move back to previous lesson card.
   * @param {boolean} visibility - Boolean value representing should be visible or not.
   */
  async expectGoBackToPreviousCardButton(
    visibility: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(previousCardButton, visibility);
  }

  /**
   * Function to verify the heading in classroom page.
   * @param {string} expectedHeading - The expected heading of the classroom.
   */
  async expectHeadingInClassroomPageToContain(
    expectedHeading: string
  ): Promise<void> {
    await this.expectElementToBeVisible(classroomContentHeadingSelector);
    const headings = (
      await this.page.locator(classroomContentHeadingSelector).allTextContents()
    ).map(text => text.trim());

    expect(headings).toContain(expectedHeading);
    showMessage(`Success: Heading is ${expectedHeading}.`);
  }

  /**
   * Function to verify the number of hint models.
   * @param {number} n - The expected number of hint models.
   */
  async expectHintModelsToBe(n: number): Promise<void> {
    const actualNumberOfHintModels = await this.page.$$(hintButtonSelector);

    if (actualNumberOfHintModels.length !== n) {
      throw new Error(
        `Expected ${n} hint models, but found ${actualNumberOfHintModels.length}`
      );
    }
  }

  async expectHintInHintModalToContain(expectedHint: string): Promise<void> {
    await this.expectElementToBeVisible(commonModalTitleSelector);

    await this.expectTextContentToBe(commonModalTitleSelector, 'Hint');
    await this.expectTextContentToContain(
      commonModalBodySelector,
      expectedHint
    );
  }

  /**
   * Function to verify the home page title.
   * @param {string} title - The expected title of the home page.
   */
  async expectHomePageTitleToBe(title: string): Promise<void> {
    await this.expectTextContentToBe(homePageHeadingSelector, title);
  }

  /**
   * Checks if the the language dropdown is available or not.
   * @param {boolean} status - Status of language dropdown.
   */
  async expectLanguageDropdownToBePresent(
    status: boolean = true
  ): Promise<void> {
    const languageDropdownElement = await this.page.$(languageDropdown);
    if (status && !languageDropdownElement) {
      throw new Error(
        'The language dropdown was expected to be present on the page, but it is not.'
      );
    } else if (!status && languageDropdownElement) {
      throw new Error(
        'The language dropdown was expected to be absent on the page, but it is present.'
      );
    } else {
      showMessage(
        `The language dropdown is ${status ? 'present' : 'not present'} on the page.`
      );
    }
  }

  /**
   * Checks if the lesson info modal header matches the expected header.
   * @param {string} header - The expected header.
   */
  async expectLessonInfoModalHeaderToBe(header: string): Promise<void> {
    await this.expectElementToBeVisible(lessonInfoModalHeaderSelector);
    await this.expectTextContentToMatch(lessonInfoModalHeaderSelector, header);
  }

  /**
   * Checks if the lesson info text is present.
   * @param {string} lessonText - The expected lesson info text.
   */
  async expectLessonInfoTextToBe(lessonText: string): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      showMessage('Skipping lesson info text check on mobile viewport.');
      return;
    }
    await this.expectTextContentInElementWithSelectorToBe(
      lessonInfoTextSelector,
      lessonText
    );
  }

  /**
   * Checks if lesson info text is visible or not.
   * @param {boolean} status - Boolean value representing that info text should be visible or not.
   */
  async expectLessonInfoTextToBePresent(status: boolean = true): Promise<void> {
    if (status) {
      await this.expectElementToBeVisible(lessonInfoButton);
      showMessage('Lesson info text is present.');
      return;
    } else {
      try {
        await this.expectElementToBeVisible(lessonInfoButton);
        throw new Error('Lesson info text is present, but it should not be.');
      } catch (error) {
        if (error instanceof Error && error.message.includes('Timeout')) {
          showMessage('Lesson info text is not present, as expected.');
        } else {
          throw error;
        }
      }
    }
  }

  /**
   * Checks if the lesson info shows the last updated information.
   */
  async expectLessonInfoToShowLastUpdated(): Promise<void> {
    await this.waitForStaticAssetsToLoad();
    await this.expectElementToBeVisible(lastUpdatedInfoSelector);
    showMessage('Last updated info is present.');
  }

  /**
   * Checks if the lesson info shows the expected rating.
   * @param {string} expectedRating - The expected rating.
   */
  async expectLessonInfoToShowRating(expectedRating: string): Promise<void> {
    await this.expectElementToBeVisible(ratingContainerSelector);
    const ratingText = await this.getTextContent(ratingContainerSelector);

    if (ratingText !== expectedRating) {
      throw new Error(
        `Rating text does not match expected rating. Found: ${ratingText}, Expected: ${expectedRating}`
      );
    }
  }

  /**
   * Checks if the lesson info shows the expected tags.
   * @param {string[]} expectedTags - The expected tags.
   */
  async expectLessonInfoToShowTags(expectedTags: string[]): Promise<void> {
    await this.expectElementToBeVisible(tagsContainerSelector);
    const tags = await this.page.$$eval(
      `${tagsContainerSelector}`,
      emElements => {
        return emElements.map(em => em.textContent?.trim());
      }
    );

    for (const tag of expectedTags) {
      if (!tags.includes(tag)) {
        throw new Error(`Tag ${tag} not found.`);
      }
    }
  }

  /**
   * Checks if an exploration has a specific rating.
   *
   * @param {number} expectedRating - The expected rating of the exploration.
   * @param {string} expectedExplorationName - The name of the exploration to check.
   */
  async expectLessonsToHaveRating(
    expectedRating: number,
    expectedExplorationName: string
  ): Promise<void> {
    const cardSelector = this.isViewportAtMobileWidth()
      ? mobileLessonCardSelector
      : lessonCardSelector;
    const cardTitleSelector = this.isViewportAtMobileWidth()
      ? explorationTitleSelector
      : lessonCardTitleSelector;
    try {
      await this.expectElementToBeVisible(cardSelector);
      const cards = await this.page.$$(cardSelector);
      for (const card of cards) {
        await this.expectElementToBeVisible(cardTitleSelector);
        const titleElement = await card.$(cardTitleSelector);
        if (!titleElement) {
          throw new Error('Title element not found in lesson card.');
        }
        const titleText = await this.getTextContent(titleElement);
        if (titleText === expectedExplorationName) {
          // The mobile activity summary card does not render a rating, so the
          // rating can only be checked on the desktop card.
          if (!this.isViewportAtMobileWidth()) {
            await this.expectElementToBeVisible(explorationRatingSelector);
            const ratingElement = await card.$(explorationRatingSelector);
            if (ratingElement) {
              const ratingSpan = await ratingElement.$('span:nth-child(2)');
              if (!ratingSpan) {
                throw new Error(
                  `Rating span not found for exploration "${expectedExplorationName}".`
                );
              }
              const ratingText = await this.getTextContent(ratingSpan);
              const rating = parseFloat(ratingText);
              if (rating !== expectedRating) {
                throw new Error(
                  `Rating for exploration "${expectedExplorationName}" is ${rating}, but expected ${expectedRating}.`
                );
              }
              return;
            }
          }
          return;
        }
      }
      throw new Error(
        `Exploration "${expectedExplorationName}" not found in exploration titles.`
      );
    } catch (error) {
      const newError = new Error(
        `Failed to check rating of exploration: ${error}`
      );
      if (error instanceof Error) {
        newError.stack = error.stack;
      }
      throw newError;
    }
  }

  /**
   * Checks if the views of a lesson card matches the expected views.
   * @param {number} expectedViews - The expected views of the card.
   * @param {string} explorationName - The name of the exploration.
   */
  async expectLessonViewsToBe(
    expectedViews: number,
    explorationName: string
  ): Promise<void> {
    const cardSelector = this.isViewportAtMobileWidth()
      ? mobileLessonCardSelector
      : lessonCardSelector;
    const cardTitleSelector = this.isViewportAtMobileWidth()
      ? explorationTitleSelector
      : lessonCardTitleSelector;
    const viewsSelector = this.isViewportAtMobileWidth()
      ? mobileExplorationViewsSelector
      : explorationViewsSelector;
    await this.expectElementToBeVisible(cardSelector);
    const cards = await this.page.$$(cardSelector);
    for (const card of cards) {
      await this.expectElementToBeVisible(cardTitleSelector);
      const titleElement = await card.$(cardTitleSelector);
      if (!titleElement) {
        throw new Error('Title element not found in lesson card.');
      }
      const titleText = await this.getTextContent(titleElement);
      if (titleText === explorationName) {
        await this.expectElementToBeVisible(viewsSelector);
        const views = await card.$eval(viewsSelector, el =>
          parseInt(el?.textContent?.trim() ?? '0', 10)
        );

        if (views !== expectedViews) {
          throw new Error(
            `Expected views to be ${expectedViews}, but found ${views}`
          );
        }
        return;
      }
    }
  }

  /**
   * Compares the text content of next button in lesson player.
   * @param {string} buttonText - Expected button text.
   */
  async expectNextCardButtonTextToBe(buttonText: string): Promise<void> {
    await this.expectTextContentToBe(nextCardButton, buttonText);
  }

  /**
   * Checks if the "Save Progress" button is not present. Use this function before the first checkpoint is
   * reached.
   */
  async expectNoSaveProgressBeforeCheckpointInfo(): Promise<void> {
    try {
      await this.expectElementToBeVisible(saveProgressButton);
      throw new Error('"Save Progress" button found, which is not expected.');
    } catch (error) {
      if (error instanceof Error && error.message.includes('Timeout')) {
        showMessage('"save Progress" button not found, as expected.');
      }
    }
  }

  /**
   * Check if the number input placeholder matches the expected text.
   * @param {string} expectedPlaceholder - Expected placeholder text of the input field.
   */
  async expectNumberInputPlaceholderToMatch(
    expectedPlaceholder: string
  ): Promise<void> {
    // Wait until the placeholder attribute updates to the expected value.
    await this.page.waitForFunction(
      ({selector, expected}: {selector: string; expected: string}) => {
        const el = document.querySelector(selector);
        return el && el.getAttribute('placeholder') === expected;
      },
      {selector: floatFormInput, expected: expectedPlaceholder},
      {timeout: 30000}
    );

    showMessage(`Input placeholder is "${expectedPlaceholder}" as expected.`);
  }

  /**
   * Function to verify if the latest Oppia feedback matches the expected feedback.
   * @param {string} expectedFeedback - The expected feedback.
   */
  async expectOppiaFeedbackToBe(expectedFeedback: string): Promise<void> {
    await this.expectElementToBeVisible(feedbackSelector);
    const feedbackText = await this.getTextContent(`${feedbackSelector} > p`);
    if (feedbackText !== expectedFeedback) {
      throw new Error(
        `Expected feedback to be '${expectedFeedback}', but got '${feedbackText}'.`
      );
    }
  }

  /**
   * Checks if the page's language matches the expected language.
   * @param {string} expectedLanguage - The expected language of the page.
   */
  async expectPageLanguageToMatch(expectedLanguage: string): Promise<void> {
    // Get the 'lang' attribute from the <html> tag.
    await this.waitForStaticAssetsToLoad();

    const actualLanguage = await this.page.evaluate(
      () => document.documentElement.lang
    );

    if (actualLanguage !== expectedLanguage) {
      throw new Error(
        `Expected page language to be ${expectedLanguage}, but it was ${actualLanguage}`
      );
    }
    showMessage('Page language matches the expected one.');
  }

  /**
   * Checks if the progress reminder modal text matches the expected text.
   * @param {string} expectedText - The expected text.
   */
  async expectProgressReminderModalTextToBe(
    expectedText: string
  ): Promise<void> {
    await this.expectElementToBeVisible(progressReminderModalHeaderSelector);
    await this.expectTextContentToMatch(
      progressReminderModalHeaderSelector,
      expectedText
    );
  }

  /**
   * Checks if the rate options are not available.
   */
  async expectRateOptionsNotAvailable(): Promise<void> {
    await this.waitForStaticAssetsToLoad();
    const rateOptions = await this.page.$(rateOptionsSelector);
    if (rateOptions !== null) {
      throw new Error('Rate options found.');
    }
  }

  /**
   * Checks if the save progress button is visible.
   */
  async expectSaveProgressButtonToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(saveProgressButton);
  }

  /**
   * Checks if the sign-in button is present on the page.
   */
  async expectSignInButtonToBePresent(present: boolean = true): Promise<void> {
    await this.waitForStaticAssetsToLoad();
    try {
      await this.expectElementToBeVisible(signInButton, true, this.page, 5000);
    } catch (error) {
      try {
        await this.page.waitForSelector(singInButtonInProgressModal, {
          timeout: 5000,
        });

        showMessage('Sign-in button present.');
      } catch (error) {
        if (
          error instanceof Error &&
          error.message.includes('Timeout') &&
          !present
        ) {
          showMessage('Sign-in button not present.');
          return;
        }

        throw new Error(
          'Sign-in button not found.\n' +
            `Original error: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }

    if (!present) {
      throw new Error('Sign-in button is present, expected to be absent.');
    }
  }

  /**
   * Checks if submit button is visible.
   * @param {'Visible' | 'Hidden' | 'Disabled'} state - The expected state of the submit button.
   */
  async expectSubmitButtonToBe(
    state: 'Visible' | 'Hidden' | 'Disabled'
  ): Promise<void> {
    if (state === 'Disabled') {
      await this.page.waitForFunction(
        (selector: string) => {
          const submitButton: HTMLButtonElement | null =
            document.querySelector(selector);
          return submitButton?.disabled;
        },
        submitAnswerButton,
        {timeout: 60000}
      );
    } else {
      await this.expectElementToBeVisible(
        submitAnswerButton,
        state === 'Visible'
      );
    }
  }

  /**
   * Expects the subtopics in the practice tab to contain the expected subtopics.
   * @param {string[]} subtopicNames The expected subtopics.
   */
  async expectSubtopicListInPracticeTabToContain(
    subtopicNames: string[]
  ): Promise<void> {
    await this.expectElementToBeVisible(subtopicListItemInPracticeTabSelector);
    const subtopicsInList = await this.page.$$eval(
      subtopicListItemInPracticeTabSelector,
      subtopics => subtopics.map(subtopic => subtopic.textContent?.trim())
    );

    for (const subtopicName of subtopicNames) {
      expect(subtopicsInList).toContain(subtopicName);
    }
  }

  /**
   * Checks if suggestion section is visible or not.
   * @param {boolean} visible - Expected visibility.
   */
  async expectSuggestionSectionToBePresent(
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(suggestionSection, visible);
  }

  /**
   * Checks if non-interactive tab with given heading contains expected content in lesson card.
   * @param {string} tabHeading - The tab heading to check content for.
   * @param {string} tabContent - The content of tab
   */
  async expectTabElementInLessonCardToContain(
    tabHeading: string,
    tabContent: string
  ): Promise<void> {
    await this.expectElementToBeVisible(nonInteractiveTabsHeaderSelector);
    const tabHeaders = await this.page.$$eval(
      nonInteractiveTabsHeaderSelector,
      elements => elements.map(element => element.textContent?.trim())
    );

    const tabIndex = tabHeaders.indexOf(tabHeading);
    if (tabIndex === -1) {
      throw new Error(`Tab ${tabHeading} not found`);
    }

    const selector = `${nonInteractiveTabsHeaderSelector} .e2e-test-element-${tabIndex}`;
    await this.expectElementToBeVisible(selector);
    await this.clickOnElementWithSelector(selector);

    const contentSelector = `.e2e-test-tab-content-${tabIndex}`;
    await this.expectElementToBeVisible(contentSelector);
    const actualContent = await this.page.$eval(
      contentSelector,
      el => el.textContent
    );

    expect(actualContent).toContain(tabContent);
  }

  /**
   * Expects the tab title in the topic page to be the expected tab title.
   * @param {string} expectedTabTitle The expected tab title.
   */
  async expectTabTitleInTopicPageToBe(expectedTabTitle: string): Promise<void> {
    await this.expectElementToBeVisible(tabTitleInTopicPageSelector);

    await this.page.waitForFunction(
      ({
        selector,
        expectedTabTitle,
      }: {
        selector: string;
        expectedTabTitle: string;
      }) => {
        const tabTitle = document.querySelector(selector)?.textContent?.trim();
        return tabTitle === expectedTabTitle;
      },
      {selector: tabTitleInTopicPageSelector, expectedTabTitle},
      {timeout: 60000}
    );
  }

  /**
   * Checks if the text content of an element matches the expected value.
   * @param {string} selector - The CSS selector to find the element.
   * @param {string} value - The expected text content value.
   * @param {boolean} exactMatch - If true, checks for exact match. If false, checks if value is contained in text content.
   */
  async expectTextContentInElementWithSelectorToBe(
    selector: string,
    value: string,
    exactMatch: boolean = false
  ): Promise<void> {
    await this.expectElementToBeVisible(selector);

    const actualTextContent = await this.page.$eval(
      selector,
      element => (element as HTMLElement).textContent
    );

    if (!exactMatch && !actualTextContent?.includes(value)) {
      throw new Error(
        `Expected text content to contain ${value}, but found ${actualTextContent}`
      );
    } else if (exactMatch && actualTextContent !== value) {
      throw new Error(
        `Expected text content to be ${value}, but found ${actualTextContent}`
      );
    }
  }

  /**
   * Expects the user to be in the diagnostic test player.
   */
  async expectToBeInDiagnosticTestPlayer(): Promise<void> {
    await this.expectElementToBeVisible(diagnosticTestPlayerSelector);

    await this.isTextPresentOnPage('Learner Diagnostic Test');
  }

  /**
   * Verifies that the user is currently in a practice session.
   */
  async expectToBeInPracticeSession(): Promise<void> {
    expect(await this.isElementVisible(practiceSessionContainerSelector)).toBe(
      true
    );
  }

  /**
   * Verifies that the user is on the correct classroom page.
   * @param {string} classroomName - The expected name of the classroom.
   */
  async expectToBeOnClassroomPage(classroomName: string): Promise<void> {
    await this.expectTextContentToBe(
      classroomNameHeadingSelector,
      classroomName
    );
    showMessage(`The ${classroomName} classroom name is visible.`);
  }

  /**
   * This function verifies that the user is on the correct classroom page.
   * @param {number} statusCode The status code of the error page.
   */
  async expectToBeOnErrorPage(statusCode: number): Promise<void> {
    await this.expectElementToBeVisible(errorPageHeading);

    const errorText = await this.getTextContent(errorPageHeading);

    if (!errorText) {
      throw new Error(`Error text is not visible. URL: ${this.page.url()}`);
    }

    const currentStatusCode = Number(errorText.split(' ')[1]);

    if (currentStatusCode !== statusCode) {
      throw new Error(
        `Expected status code to be ${statusCode}, found: ${currentStatusCode}`
      );
    }

    showMessage(`User is on error page with status code ${statusCode}.`);
  }

  /**
   * Function to verify that the user is on the login page.
   * @param {string} expectedReturnUrl - Optional expected return_url.
   */
  async expectToBeOnLoginPage(expectedReturnUrl?: string): Promise<void> {
    await this.page.waitForFunction(
      ({url, returnUrl}: {url: string; returnUrl?: string}) => {
        const currentUrl = window.location.href;
        if (!currentUrl.includes(url)) {
          return false;
        }
        if (returnUrl !== undefined) {
          return (
            new URL(currentUrl).searchParams.get('return_url') === returnUrl
          );
        }
        return true;
      },
      {url: testConstants.URLs.Login, returnUrl: expectedReturnUrl},
      {timeout: 60000}
    );
  }

  /**
   * Verifies that the current page URL includes the expected page pathname.
   */
  async expectToBeOnPageAsLoggedOutUser(expectedPage: string): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.expectToBeOnPage(expectedPage);
  }

  /**
   * Function to verify if the user is on the story page.
   * @param {string} storyTitle - The title of the story.
   */
  async expectToBeOnStoryPage(storyTitle: string): Promise<void> {
    await this.page.waitForFunction(
      ({selector, value}: {selector: string; value: string}) => {
        const element = document.querySelector(selector);
        return element?.textContent?.trim() === value;
      },
      {selector: storyTitleSelector, value: storyTitle},
      {timeout: 60000}
    );
  }

  /**
   * Verifies that the topic page contains the given story names.
   * @param {string[]} storyNames - The names of the stories to check for.
   */
  async expectTopicToContainStories(storyNames: string[]): Promise<void> {
    const selector = this.isViewportAtMobileWidth()
      ? mobileStoryTitleSelector
      : desktopStoryTitleSelector;

    const storyNamesInPage = (
      await this.page.locator(selector).allTextContents()
    ).map(text => text.trim());

    for (const storyName of storyNames) {
      expect(storyNamesInPage).toContain(storyName);
    }
  }

  /**
   * Checks if a list of topics are present.
   * @param {string[]} expectedTopicNames - The names of the topics to check for.
   */
  async expectTopicsToBePresent(expectedTopicNames: string[]): Promise<void> {
    try {
      await this.expectElementToBeVisible(topicNameSelector);
      const topicNameTexts = (
        await this.page.locator(topicNameSelector).allTextContents()
      ).map(text => text.trim());

      for (const expectedName of expectedTopicNames) {
        if (!topicNameTexts.includes(expectedName.trim())) {
          throw new Error(`Topic "${expectedName}" not found in topic names.`);
        }
      }
    } catch (error) {
      const newError = new Error(`Failed to check for topics: ${error}`);
      if (error instanceof Error) {
        newError.stack = error.stack;
      }
      throw newError;
    }
  }

  /**
   * Expects the profile picture to be present.
   */
  async expectProfilePictureToBePresent(): Promise<void> {
    await this.expectElementToBeVisible(profilePictureSelector);
  }

  /**
   * Checks if progress bar is visible or not.
   * @param {boolean} visible - Expected visibility.
   */
  async expectProgressBarToBePresent(visible: boolean = true): Promise<void> {
    await this.expectElementToBeVisible(progressBarSelector, visible);
  }

  /**
   * Checks if the progress remainder is found or not, based on the shouldBeFound parameter. (It can be found when the an already played exploration is revisited or an ongoing exploration is reloaded, but only if the first checkpoint is reached.)
   * @param {boolean} shouldBeFound - Whether the progress remainder should be found or not.
   */
  async expectProgressReminder(shouldBeFound: boolean): Promise<void> {
    await this.waitForPageToFullyLoad();
    try {
      await this.expectElementToBeVisible(progressRemainderModalSelector);
      if (!shouldBeFound) {
        throw new Error('Progress remainder is found, which is not expected.');
      }
      showMessage('Progress reminder modal found.');
    } catch (error) {
      if (error instanceof Error && error.message.includes('Timeout')) {
        // Closing checkpoint modal if appears.
        const closeLessonInfoTooltipElement = await this.page.$(
          closeLessonInfoTooltipSelector
        );
        if (closeLessonInfoTooltipElement) {
          await this.clickOnElementWithSelector(closeLessonInfoTooltipSelector);
        }
        if (shouldBeFound) {
          throw new Error(
            'Progress remainder is not found, which is not expected.'
          );
        }
      } else {
        throw error;
      }
    }
  }

  /**
   * Checks if the search results contain a specific result.
   * @param {string[]} searchResultsExpected - The search result to check for.
   * @param {boolean} present - Whether the search results should be present or not.
   */
  async expectSearchResultsToContain(
    searchResultsExpected: string[],
    present: boolean = true
  ): Promise<void> {
    const selector = this.isViewportAtMobileWidth()
      ? explorationTitleSelector
      : lessonCardTitleSelector;
    await this.waitForPageToFullyLoad();
    if (!present && !(await this.isElementVisible(selector))) {
      return;
    }
    await this.page.waitForSelector(selector);
    const searchResultsElements = await this.page.$$(selector);
    const searchResults = await Promise.all(
      searchResultsElements.map(result =>
        this.page.evaluate(el => el.textContent.trim(), result)
      )
    );

    for (const searchResultExpected of searchResultsExpected) {
      if (searchResults.includes(searchResultExpected) === present) {
        showMessage(
          `Success: Search result "${searchResultExpected}" is ${present ? 'present' : 'not present'}.`
        );
      } else {
        throw new Error(
          `Expected search result "${searchResultExpected}" to be ${
            present ? 'present' : 'not present'
          }, but it was ${present ? 'not ' : ''}found.\nFound search results: ${searchResults}`
        );
      }
    }
  }

  /**
   * Checks if "Stay Anonymous" checkbox is checked or not.
   * @param {boolean} status - Boolean value representing that checkbox should be checked or not.
   */
  async expectStayAnonymousCheckboxToBePresent(
    status: boolean = true
  ): Promise<void> {
    if (status) {
      await this.expectElementToBeVisible(stayAnonymousCheckbox);
      showMessage('Stay anonymous checkbox is present.');
      return;
    } else {
      try {
        await this.expectElementToBeVisible(stayAnonymousCheckbox);
        throw new Error(
          'Stay anonymous checkbox is present, but it should not be.'
        );
      } catch (error) {
        if (error instanceof Error && error.message.includes('Timeout')) {
          showMessage('Stay anonymous checkbox is not present, as expected.');
        } else {
          throw error;
        }
      }
    }
  }

  /**
   * Verifies that the current page URL matches the expected classroom page URL.
   * @param {string} classroomURLFragment - The expected classroom URL fragment.
   * @param {string} [expectedClassroomName] - The expected classroom heading.
   */
  async expectToBeInClassroomPage(
    classroomURLFragment: string,
    expectedClassroomName?: string
  ): Promise<void> {
    const expectedUrl = `${testConstants.URLs.ClassroomsPage}/${classroomURLFragment}`;

    await this.page.waitForFunction(
      (url: string) => window.location.href === url,
      expectedUrl
    );
    if (expectedClassroomName !== undefined) {
      await expect(this.page.locator(classroomHeadingSelector)).toHaveText(
        expectedClassroomName
      );
    }
  }

  /**
   * Verifies that the user is on the community library page.
   */
  async expectToBeOnCommunityLibraryPage(): Promise<void> {
    await this.page.waitForFunction(
      (url: string) => window.location.href.includes(url),
      testConstants.URLs.CommunityLibrary
    );
  }

  /**
   * Checks that an exploration with the given title is shown in the community
   * library.
   * @param {string} explorationTitle - The title of the exploration.
   */
  async expectExplorationToBePresentInLibrary(
    explorationTitle: string
  ): Promise<void> {
    await expect(
      this.page
        .locator(explorationTitleSelector)
        .filter({hasText: explorationTitle})
        .first()
    ).toBeVisible();
    showMessage(`"${explorationTitle}" is shown in the community library.`);
  }

  /**
   * Navigates to the page of a collection.
   * @param {string} collectionId - The ID of the collection.
   */
  async navigateToCollectionPage(collectionId: string): Promise<void> {
    await this.goto(`${baseUrl}/collection/${collectionId}`);
  }

  /**
   * Checks the title shown at the top of the collection page.
   * @param {string} collectionTitle - The expected title of the collection.
   */
  async expectCollectionTitleToBe(collectionTitle: string): Promise<void> {
    await this.expectTextContentToContain(
      collectionPlayerTitleSelector,
      collectionTitle
    );
    showMessage(`Collection page shows "${collectionTitle}".`);
  }

  /**
   * Checks that an exploration is shown on the collection page.
   * @param {string} explorationTitle - The title of the exploration.
   */
  async expectExplorationToBePresentInCollection(
    explorationTitle: string
  ): Promise<void> {
    // On mobile the title is only in the label of the exploration's link.
    const exploration = this.isViewportAtMobileWidth()
      ? this.page.locator(
          `${mobileCollectionExplorationSelector}[aria-label$="${explorationTitle}"]`
        )
      : this.page
          .locator(desktopCollectionExplorationSelector)
          .filter({hasText: explorationTitle});
    await expect(exploration).toBeVisible();
    showMessage(`"${explorationTitle}" is shown on the collection page.`);
  }

  /**
   * Checks if Video RTE is present in current lesson card.
   */
  async expectVideoRTEToBePresent(): Promise<void> {
    await this.expectElementToBeVisible(youtubePlayerSelector);
  }

  /**
   * Checks if voiceover is playable.
   * @param {boolean} playable - If voiceover should be playable or not.
   */
  async expectVoiceoverIsPlayable(playable: boolean = true): Promise<void> {
    try {
      await this.startVoiceover();

      // Wait until slider value changes.
      const currentSliderValue = await this.page.$eval(
        audioSliderSelector,
        el => parseInt(el.textContent?.trim() ?? '', 10)
      );

      await this.page.waitForFunction(
        ({selector, value}: {selector: string; value: number}) => {
          const element = document.querySelector(selector);
          return parseInt(element?.textContent?.trim() ?? '', 10) >= value;
        },
        {selector: audioSliderSelector, value: currentSliderValue}
      );

      // Pause voiceover once checking is done.
      await this.pauseVoiceover();

      if (!playable) {
        throw new Error(
          'Voiceover expected to be not playable, but is playable'
        );
      }

      showMessage('Voiceover is playable.');
    } catch (error) {
      // If we don't press play button again, the voiceover in next interaction
      // will start playing automatically as we continue to next interaction.
      // This will make the test flaky. So, we need to press play button again.
      await this.expectElementToBeVisible(playVoiceoverButton);

      // Report error / success based on playable flag.
      await this.clickOnElementWithSelector(playVoiceoverButton);
      if (playable) {
        throw new Error(
          'Voiceover expected to be playable, but is not playable' + error
        );
      }

      showMessage('Voiceover is not playable.');
    }
  }

  /**
   * Checks if the voiceover is skippable.
   */
  async expectVoiceoverIsSkippable(): Promise<void> {
    await this.waitForPageToFullyLoad();
    const voiceoverDropdownElement = await this.page.$(voiceoverDropdown);
    if (voiceoverDropdownElement) {
      await this.clickOnElementWithSelector(voiceoverDropdown);
    }

    // Start playing the voiceover.
    await this.expectElementToBeVisible(playVoiceoverButton);
    await this.clickOnElementWithSelector(playVoiceoverButton);

    // Check voiceover current time and compare.
    await this.page.waitForFunction(
      ({selector, value}: {selector: string; value: number}) => {
        const element = document.querySelector(selector);
        return parseInt(element?.textContent?.trim() ?? '', 10) >= value;
      },
      {selector: audioSliderSelector, value: 2}
    );

    const currentSliderValue = await this.page.$eval(audioSliderSelector, el =>
      parseInt(el.textContent?.trim() ?? '', 10)
    );

    // Skipping the voiceover for 10 seconds.
    await this.expectElementToBeVisible(audioForwardButtonSelector);
    await this.clickOnElementWithSelector(audioForwardButtonSelector);
    await this.clickOnElementWithSelector(audioForwardButtonSelector);

    // If we skip voiceover twice, and wait for 5 seconds, the audio value should increase
    // between 10 to 15 seconds. We are checking for more than 12 seconds to avoid flaky test.
    await this.page.waitForFunction(
      ({selector, value}: {selector: string; value: number}) => {
        const element = document.querySelector(selector);
        return parseInt(element?.textContent?.trim() ?? '', 10) >= value;
      },
      {selector: audioSliderSelector, value: currentSliderValue + 12}
    );
  }

  /**
   * Checks if Audio bar is visible or not.
   * @param {boolean} visible - Expected visibility.
   */
  async expectVoiceoverBarToBePresent(visible: boolean = true): Promise<void> {
    let isVisible = true;

    try {
      await this.expectElementToBeVisible(voiceoverDropdown);
    } catch (error) {
      isVisible = false;
    }

    if (!visible === isVisible) {
      throw new Error(
        `Expected voiceover bar to be ${
          visible ? 'visible' : 'hidden'
        }, but it was ${isVisible ? 'visible' : 'hidden'}`
      );
    }
  }

  /**
   * Generates attribution
   */
  async generateAttribution(): Promise<void> {
    await this.expectElementToBeVisible(generateAttributionSelector);
    await this.clickOnElementWithSelector(generateAttributionSelector);
    await this.expectElementToBeVisible(attributionHtmlSectionSelector);
  }

  /**
   * Goes through the sign up process.
   * @param {string} email - The email to sign up with.
   * @param {string} username - The username to sign up with.
   */
  async goThroughSignUpProcess(email: string, username: string): Promise<void> {
    await this.expectElementToBeVisible(testConstants.SignInDetails.inputField);
    await this.typeInInputField(testConstants.SignInDetails.inputField, email);
    await this.clickOnElementWithText('Sign In');
    await this.page.waitForNavigation({waitUntil: 'networkidle'});
    await this.typeInInputField('input.e2e-test-username-input', username);
    await this.clickOnElementWithSelector(
      'input.e2e-test-agree-to-terms-checkbox'
    );
    await this.expectElementToBeVisible(
      'button.e2e-test-register-user:not([disabled])'
    );
    await this.clickOnElementWithSelector(
      '.e2e-test-email-preferences-radio-no'
    );
    await this.clickOnElementWithText(LABEL_FOR_SUBMIT_BUTTON);
    await this.page.waitForNavigation({waitUntil: 'networkidle'});
    await this.expectElementToBeVisible('button.e2e-test-register-user', false);
  }

  /**
   * Navigates back to the classroom from the topic page.
   */
  async navigateBackToClassroomFromTopicPage(): Promise<void> {
    const selector = this.isViewportAtMobileWidth()
      ? backToClassroomBreadcrumbSelectorMobile
      : backToClassroomLinkSelector;
    await this.expectElementToBeVisible(selector);
    await this.clickOnElementWithSelector(selector);

    await this.expectElementToBeVisible(selector, false);
  }

  /**
   * Function to navigate to the classroom page.
   * @param {string} urlFragment - The URL fragment for the classroom page.
   */
  async navigateToClassroomPage(urlFragment: string): Promise<void> {
    await this.goto(`${classroomsPageUrl}/${urlFragment}`);

    await this.waitForPageToFullyLoad();
    showMessage(
      `Navigated to classroom page: ${classroomsPageUrl}/${urlFragment}`
    );
  }

  /**
   * Navigates to the classrooms page.
   * @param {boolean} verifyURL - Whether to verify the URL after navigation. Defaults to true.
   */
  async navigateToClassroomsPage(verifyURL: boolean = true): Promise<void> {
    await this.goto(classroomsPageUrl, verifyURL);
  }

  /**
   * Navigates to the community library page using the navbar.
   */
  async navigateToCommunityLibraryOnNavbar(): Promise<void> {
    // Open navigation menu for mobile view.
    await this.openNavMenuInMobile();

    // Click on "Learn" if in desktop view.
    if (!this.isViewportAtMobileWidth()) {
      if ((await this.isElementVisible(navbarLearnTab)) !== true) {
        throw new Error('Learn tab is not visible in the navbar.');
      }
      await this.clickOnElementWithSelector(navbarLearnTab);
    }

    // Click on Community Library link.
    const selector = this.isViewportAtMobileWidth()
      ? communityLibraryLinkInNavMenuSelector
      : communityLibraryLinkInNavbarSelector;
    await this.clickOnElementWithSelector(selector);

    // Verify navigated to Community Library.
    if (
      (await this.isElementVisible(communityLibraryContainerSelector)) !== true
    ) {
      throw new Error('Community Library container is not visible.');
    }
  }

  /**
   * Navigates to the community library page.
   * @param {boolean} verifyURL - Whether to verify the URL after navigation. Defaults to true.
   */
  async navigateToCommunityLibraryPage(
    verifyURL: boolean = true
  ): Promise<void> {
    await this.goto(communityLibraryUrl, verifyURL);
  }

  /**
   * Verifies that a collection with the given title is visible in the
   * community library.
   * @param {string} collectionTitle - The exact collection title.
   */
  async expectCollectionToBeVisibleInLibrary(
    collectionTitle: string
  ): Promise<void> {
    const collectionTitleLocator = this.page
      .locator(collectionSummaryTileTitleSelector)
      .filter({
        has: this.page.getByText(collectionTitle, {exact: true}),
      });
    await expect(collectionTitleLocator).toBeVisible();
    await expect(collectionTitleLocator).toHaveText(collectionTitle);
  }

  /**
   * Navigates to the named collection from the community library and stores
   * its URL for later navigation after changing the site language.
   * @param {string} collectionName - The exact collection name.
   */
  async navigateToCollectionFromLibrary(collectionName: string): Promise<void> {
    const collectionTitleLocator = this.page
      .locator(collectionSummaryTileTitleSelector)
      .filter({
        has: this.page.getByText(collectionName, {exact: true}),
      });
    await expect(collectionTitleLocator).toBeVisible();
    await expect(collectionTitleLocator).toHaveText(collectionName);

    const collectionLink = collectionTitleLocator.locator(
      'xpath=ancestor-or-self::a[1]'
    );
    const href = await collectionLink.getAttribute('href');
    if (!href) {
      throw new Error(
        `Could not find a link for collection "${collectionName}".`
      );
    }

    this.storedCollectionUrl = new URL(href, this.page.url());
    await collectionLink.click();
    await this.waitForPageToFullyLoad();
  }

  /**
   * Expects the collection page to show its begin button.
   * @param {string} collectionName - The exact collection name.
   */
  async expectBeginCollectionButtonToBePresent(
    collectionName: string
  ): Promise<void> {
    await expect(
      this.page.locator(collectionPlayerTitleSelector)
    ).toContainText(`Begin ${collectionName}`);
  }

  /**
   * Expects the given exploration to be listed in the open collection.
   * @param {string} explorationTitle - The exact exploration title.
   */
  async expectExplorationToBeListedInCollection(
    explorationTitle: string
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      // On mobile, the title is stored as "1. <title>" in title-data,
      // and the desktop section is hidden at widths <= 942px.
      const mobileLink = this.page.locator(
        mobilePathSegmentLinkSelector +
          `[title-data$=${JSON.stringify('. ' + explorationTitle)}]`
      );
      await expect(mobileLink).toBeVisible();
      return;
    }
    const explorationLink = this.page
      .locator(collectionExplorationLinkSelector)
      .filter({
        has: this.page.getByText(explorationTitle, {exact: true}),
      });
    await expect(explorationLink).toBeVisible();
  }

  /**
   * Navigates to the named exploration from the open collection.
   * @param {string} explorationTitle - The exact exploration title.
   */
  async navigateToExplorationFromCollection(
    explorationTitle: string
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const mobileLink = this.page.locator(
        mobilePathSegmentLinkSelector +
          `[title-data$=${JSON.stringify('. ' + explorationTitle)}]`
      );
      await expect(mobileLink).toBeVisible();
      await mobileLink.locator(mobileCollectionExplorationSelector).click();
      const previewLink = this.page
        .locator(collectionMobilePreviewLinkSelector)
        .first();
      await expect(previewLink).toBeVisible();
      await previewLink.click();
    } else {
      const explorationLink = this.page
        .locator(collectionExplorationLinkSelector)
        .filter({
          has: this.page.getByText(explorationTitle, {exact: true}),
        });
      await expect(explorationLink).toBeVisible();
      await explorationLink.click();
    }
    await this.waitForPageToFullyLoad();
    await expect(this.page).toHaveURL(/\/explore\//);
  }

  /**
   * Accepts either of the known completion toast messages.
   * @param {string} primaryMessage - The primary toast message.
   * @param {string} fallbackMessage - The fallback toast message.
   */
  async expectExplorationCompletionToastMessageWithFallback(
    primaryMessage: string,
    fallbackMessage: string
  ): Promise<void> {
    const toast = this.page.locator(explorationCompletionToastMessage);
    await expect(toast).toBeVisible();
    const toastText = await toast.innerText();
    if (
      ![primaryMessage, fallbackMessage].some(message =>
        toastText.includes(message)
      )
    ) {
      throw new Error(
        `Expected completion toast to contain "${primaryMessage}" or ` +
          `"${fallbackMessage}", but found "${toastText}".`
      );
    }

    showMessage('Exploration has completed successfully');
    await expect(toast).toBeHidden();
  }

  /**
   * Clicks the back-to-collection link and verifies navigation to a
   * collection page.
   */
  async clickBackToCollectionButton(): Promise<void> {
    await this.page.locator(backToCollectionButtonSelector).click();
    await expect(this.page).toHaveURL(/\/collection\//);

    if (
      this.storedCollectionUrl?.searchParams.has('key') &&
      !new URL(this.page.url()).searchParams.has('key')
    ) {
      await this.page.goto(this.storedCollectionUrl.toString());
      await this.waitForPageToFullyLoad();
    }
  }

  /**
   * Navigates to the collection previously opened from the community library.
   */
  async navigateToCollectionPage(): Promise<void> {
    if (!this.storedCollectionUrl) {
      throw new Error(
        'No collection URL stored. Call navigateToCollectionFromLibrary first.'
      );
    }
    await this.page.goto(this.storedCollectionUrl.toString());
    await this.waitForPageToFullyLoad();
  }

  /**
   * Verifies the share-collection footer text.
   * @param {string} expectedText - The expected footer text.
   */
  async expectShareCollectionFooterText(expectedText: string): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      showMessage(
        'Skipping share collection footer text check on mobile viewport ' +
          '(element is hidden by CSS at widths below 658px).'
      );
      return;
    }

    const footer = this.page.locator(shareCollectionFooterSelector);
    await expect(footer).toBeVisible();
    const actualText = (await footer.innerText()).trim();
    if (actualText.toLowerCase() !== expectedText.toLowerCase()) {
      throw new Error(
        `Expected share collection footer text to be "${expectedText}", ` +
          `but found: "${actualText}".`
      );
    }
  }

  /**
   * Navigates to the Creator Guidelines page.
   */
  async navigateToCreatorGuidelinesPage(): Promise<void> {
    await this.goto(creatorGuidelinesUrl);
  }

  /**
   * Checks that the "forum" link on the Creator Guidelines page points to
   * /forum, and that /forum redirects to the Oppia Google Group. The Google
   * Group is not opened, since it is an external site.
   */
  async expectForumLinkOnCreatorGuidelinesPageToBeCorrect(): Promise<void> {
    await this.expectLinkToHaveHref(forumLinkInCreatorGuidelinesPage, '/forum');

    const response = await this.page.request.get(forumUrl, {maxRedirects: 0});
    expect(response.status()).toBe(302);
    expect(response.headers().location).toContain(forumRedirectUrlPrefix);
  }

  /**
   * Checks that the "Design Tips" link on the Creator Guidelines page points to
   * the Design Tips page. The link is not opened, since it leads to an
   * external site.
   */
  async expectDesignTipsLinkOnCreatorGuidelinesPageToBeCorrect(): Promise<void> {
    await this.expectLinkToHaveHref(
      designTipsLinkInCreatorGuidelinesPage,
      explorationDesignTipsUrl
    );
  }

  /**
   * Clicks the "Create an Exploration" button on the Creator Guidelines page
   * and checks that a new exploration is created and opened in the editor.
   * The button opens /creator-dashboard?mode=create, which redirects to the
   * editor of the new exploration. The editor keeps polling the server, so
   * this waits for its URL instead of for the network to be idle.
   */
  async clickCreateAnExplorationLinkOnCreatorGuidelinesPage(): Promise<void> {
    await this.expectElementToBeVisible(
      createAnExplorationButtonInCreatorGuidelinesPage
    );
    await Promise.all([
      this.page.waitForURL(newExplorationEditorUrlRegex),
      this.clickOnElementWithSelector(
        createAnExplorationButtonInCreatorGuidelinesPage
      ),
    ]);
  }

  /**
   * Clicks the "Browse our Explorations" button on the Creator Guidelines page
   * and checks that it opens the community library.
   */
  async clickBrowseOurExplorationsLinkOnCreatorGuidelinesPage(): Promise<void> {
    await this.expectElementToBeVisible(
      browseOurExplorationsButtonInCreatorGuidelinesPage
    );
    await this.clickButtonToNavigateToNewPage(
      browseOurExplorationsButtonInCreatorGuidelinesPage,
      communityLibraryUrl
    );
  }

  /**
   * Navigates to the learn tab in the topic page.
   */
  async navigateToLessonsTabInTopic(): Promise<void> {
    await this.expectElementToBeVisible(lessonsTabButtonSelector);
    await this.clickOnElementWithSelector(lessonsTabButtonSelector);

    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(lessonsTabContainerSelector);
  }

  /**
   * Function to navigate to the home page.
   * @param {boolean} verifyURL - Whether to verify the URL after navigation. Defaults to true.
   */
  async navigateToHome(verifyURL: boolean = true): Promise<void> {
    await this.goto(homeUrl, verifyURL);
  }

  /**
   * Navigates to the practice tab in the topic page.
   */
  async navigateToPracticeTabInTopic(): Promise<void> {
    const practiceTabExists = await this.page.$(practiceTabLink);
    if (!practiceTabExists) {
      await this.reloadPage();
      await this.expectElementToBeVisible(practiceTabLink);
    }
    if (this.isViewportAtMobileWidth()) {
      await this.page.evaluate(() => window.scrollTo(0, 0));
    }
    await this.clickOnElementWithSelector(practiceTabLink);
    await this.expectElementToBeVisible(practiceContainer);
    await this.expectElementToBeVisible(practiceTabButtonSelector);
    await this.clickOnElementWithSelector(practiceTabButtonSelector);

    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(practiceTabContainerSelector);

    showMessage('Navigated to practice tab in topic page.');
  }

  /**
   * Navigates to the revision tab in the topic page.
   */
  async navigateToRevisionTabInTopic(): Promise<void> {
    await this.expectElementToBeVisible(revisionTabButtonSelector);
    await this.clickOnElementWithSelector(revisionTabButtonSelector);

    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(revisionTabSelector);
  }

  /**
   * Opens the practice tab of a topic in the math classroom directly by URL.
   * @param {string} topicUrlFragment - The url fragment of the topic.
   */
  async navigateToPracticeTabUsingURL(topicUrlFragment: string): Promise<void> {
    await this.goto(`${mathClassroomUrl}/${topicUrlFragment}/practice`);
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(topicViewerContainerSelector);
  }

  /**
   * Opens a subtopic's study guide by clicking its card in the study tab of
   * the topic page.
   * @param {string} subtopicName - The name of the subtopic to open.
   */
  async selectReviewCardToLearn(subtopicName: string): Promise<void> {
    await this.expectElementToBeVisible(subtopicTitleInStudyTabSelector);
    const subtopicCards = await this.page.$$(subtopicTitleInStudyTabSelector);
    const subtopicTitles: string[] = [];
    for (const card of subtopicCards) {
      subtopicTitles.push((await card.innerText()).trim());
    }
    const cardIndex = subtopicTitles.indexOf(subtopicName);
    if (cardIndex === -1) {
      throw new Error(
        `No subtopic card found with the name "${subtopicName}". ` +
          `Found: ${JSON.stringify(subtopicTitles)}.`
      );
    }

    await this.clickOnElement(subtopicCards[cardIndex]);
    await this.expectElementToBeVisible(newSubtopicViewerContainerSelector);
    await this.expectElementToBeVisible(subtopicTitleInStudyTabSelector, false);
    showMessage(`Opened the study guide for ${subtopicName}.`);
  }

  /**
   * Checks that the open study guide shows the given title and sections.
   * @param {string} studyGuideTitle - The expected title of the study guide.
   * @param {string[][]} studyGuideSections - The expected sections, each given
   * as [heading, content].
   */
  async expectSubtopicStudyGuideToHaveTitleAndSections(
    studyGuideTitle: string,
    studyGuideSections: string[][]
  ): Promise<void> {
    await this.expectTextContentToBe(studyGuideTitleSelector, studyGuideTitle);

    for (const [index, section] of studyGuideSections.entries()) {
      if (section.length !== 2) {
        throw new Error(
          `Study guide section ${index + 1} should be [heading, content], ` +
            `but got ${JSON.stringify(section)}.`
        );
      }
      const [heading, content] = section;
      const sectionSelector = `${studyGuideSectionSelector}:nth-child(${index + 1})`;
      await this.expectTextContentToBe(
        `${sectionSelector} .card-title`,
        heading
      );
      await this.expectTextContentToContain(
        `${sectionSelector} .card-content`,
        content
      );
    }
    showMessage(`Study guide ${studyGuideTitle} has the expected sections.`);
  }

  /**
   * Expands the worked example in the open study guide.
   */
  async clickOnExpandWorkedexampleButton(): Promise<void> {
    await this.expectElementToBeVisible(expandWorkedExampleButton);
    await this.clickOnElementWithSelector(expandWorkedExampleButton);
    await this.expectElementToBeVisible(collapseWorkedExampleButton);
  }

  /**
   * Clicks the button that opens the next study guide in the topic.
   */
  async clickOnNextStudyGuideButton(): Promise<void> {
    await this.expectElementToBeVisible(goToNextStudyGuideButton);
    await this.clickOnElementWithSelector(goToNextStudyGuideButton);
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(newSubtopicViewerContainerSelector);
  }

  /**
   * Clicks the button that goes back to the list of study guides.
   */
  async clickOnStudyGuideMenuButton(): Promise<void> {
    await this.expectElementToBeVisible(goToStudyGuideMenuButton);
    await this.clickOnElementWithSelector(goToStudyGuideMenuButton);
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(subtopicTitleInStudyTabSelector);
  }

  /**
   * Clicks the button that opens the practice section for the open study
   * guide's subtopic.
   */
  async clickOnPracticeButton(): Promise<void> {
    await this.expectElementToBeVisible(goToPracticeSectionButton);
    await this.clickOnElementWithSelector(goToPracticeSectionButton);
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(
      newSubtopicViewerContainerSelector,
      false
    );
  }

  /**
   * Clicks the "Back to topic" button in the open study guide.
   */
  async clickOnBackToTopicButton(): Promise<void> {
    await this.expectElementToBeVisible(goBackToTopicButton);
    await this.clickOnElementWithSelector(goBackToTopicButton);
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(topicViewerContainerSelector);
  }

  /**
   * Navigates to the splash page.
   * @param {string} expectedURL - The expected URL after navigation. Defaults to `${baseUrl}/`.
   */
  async navigateToSplashPageAsLoggedOutUser(
    expectedURL: string = `${baseUrl}/`
  ): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.navigateToSplashPage(expectedURL);
  }

  /**
   * Navigates to the Get Started page.
   */
  async navigateToGetStartedPage(): Promise<void> {
    await this.goto(getStartedUrl);
    await this.expectElementToBeVisible(getStartedPageHeading);
  }

  /**
   * Checks that the link with the given text on the Get Started page points
   * to the expected URL. The link is not opened, since it leads to an
   * external site.
   * @param {string} linkText - The text of the link.
   * @param {string} expectedUrl - The expected href of the link.
   */
  private async expectGetStartedPageLinkToHaveHref(
    linkText: string,
    expectedUrl: string
  ): Promise<void> {
    await this.expectLinkToHaveHref(getStartedPageLink(linkText), expectedUrl);
  }

  /**
   * Checks that the "create one here" link on the Get Started page points to the Google account sign-up page.
   * The link is not opened, since it leads to an external site.
   */
  async expectCreateOneHereLinkOnGetStartedPageToBeCorrect(): Promise<void> {
    await this.expectGetStartedPageLinkToHaveHref(
      'create one here',
      googleSignUpLinkUrl
    );
  }

  /**
   * Checks that the "Welcome to Oppia" link on the Get Started page points to the "Welcome to Oppia" exploration.
   * The link is not opened, since it leads to an external site.
   */
  async expectWelcomeToOppiaLinkOnGetStartedPageToBeCorrect(): Promise<void> {
    await this.expectGetStartedPageLinkToHaveHref(
      'Welcome to Oppia',
      welcomeToOppiaUrl
    );
  }

  /**
   * Checks that the "Get Electrified!" link on the Get Started page points to the "Get Electrified!" collection.
   * The link is not opened, since it leads to an external site.
   */
  async expectGetElectrifiedLinkOnGetStartedPageToBeCorrect(): Promise<void> {
    await this.expectGetStartedPageLinkToHaveHref(
      'Get Electrified!',
      electromagnetismUrl
    );
  }

  /**
   * Checks that the "Programming with Carla" link on the Get Started page points to the "Programming with Carla" collection.
   * The link is not opened, since it leads to an external site.
   */
  async expectProgrammingWithCarlaLinkOnGetStartedPageToBeCorrect(): Promise<void> {
    await this.expectGetStartedPageLinkToHaveHref(
      'Programming with Carla',
      programmingWithCarlaUrl
    );
  }

  /**
   * Checks that the "in our user documentation" link on the Get Started page points to the "Creating an Exploration" user documentation.
   * The link is not opened, since it leads to an external site.
   */
  async expectInOurUserDocumentationLinkOnGetStartedPageToBeCorrect(): Promise<void> {
    await this.expectGetStartedPageLinkToHaveHref(
      'in our user documentation',
      creatingAnExplorationUrl
    );
  }

  /**
   * Checks that the "embed it in your own web page" link on the Get Started page points to the "Embedding an Exploration" user documentation.
   * The link is not opened, since it leads to an external site.
   */
  async expectEmbedItInYourOwnWebPageLinkOnGetStartedPageToBeCorrect(): Promise<void> {
    await this.expectGetStartedPageLinkToHaveHref(
      'embed it in your own web page',
      embeddingAnExplorationUrl
    );
  }

  /**
   * Clicks the "discover more ways to get involved" link on the Get Started
   * page and checks that it opens the Contact page.
   */
  async clickDiscoverMoreWaysToGetInvolvedLinkOnGetStartedPage(): Promise<void> {
    const link = getStartedPageLink('discover more ways to get involved');
    await this.expectElementToBeVisible(link);
    await this.clickButtonToNavigateToNewPage(link, contactUrl);
  }

  /**
   * Opens the feedback popup and checks if the feedback form is present.
   */
  async openFeedbackPopup(): Promise<void> {
    await this.expectElementToBeVisible('nav-options');
    await this.expectElementToBeVisible(feedbackPopupSelector);
    await this.clickOnElementWithSelector(feedbackPopupSelector);
    await this.expectElementToBeVisible(feedbackTextarea);
  }

  /**
   * Opens the lesson info modal.
   */
  async openLessonInfoModal(): Promise<void> {
    await this.expectElementToBeVisible(lessonInfoButton);
    await this.clickOnElementWithSelector(lessonInfoButton);
    await this.expectElementToBeVisible(lessonInfoCardSelector);
  }

  /**
   * Opens the mobile sidebar and waits for the animation to complete.
   * This ensures the sidebar is fully visible before interacting with elements
   * inside it.
   *
   * @throws Error if sidebar is already open (indicates a test logic error).
   */
  private async openMobileSidebar(): Promise<void> {
    // Assert precondition: sidebar should be closed.
    const sidebarAlreadyOpen = await this.page.$(mobileSidebarOpenSelector);
    if (sidebarAlreadyOpen) {
      throw new Error(
        'openMobileSidebar() called but sidebar is already open. ' +
          'This indicates a test logic error.'
      );
    }

    await this.expectElementToBeVisible(mobileNavbarOpenSidebarButton);

    // Check if navbar is hidden (e.g., scrolled up via Headroom).
    const buttonRect = await this.page.$eval(
      mobileNavbarOpenSidebarButton,
      el => {
        const rect = el.getBoundingClientRect();
        return {y: rect.y, height: rect.height};
      }
    );

    // If navbar is hidden (scrolled up), scroll to top to make it visible.
    if (buttonRect.y < 0) {
      await this.page.evaluate(() => window.scrollTo(0, 0));
      await this.page.waitForFunction(
        (selector: string) => {
          const el = document.querySelector(selector);
          if (!el) {
            return false;
          }
          const rect = el.getBoundingClientRect();
          return rect.y >= 0 && rect.height > 0;
        },
        mobileNavbarOpenSidebarButton,
        {timeout: 5000}
      );
    }

    // Wait for Angular to be stable before clicking.
    await this.waitForAngularStability();

    await this.page
      .locator(mobileNavbarOpenSidebarButton)
      .dispatchEvent('click');

    await this.expectElementToBeVisible(mobileSidebarOpenSelector);

    // Wait for the sidebar slide animation to complete by checking element
    // position stability.
    await this.waitForElementToStabilize(mobileSidebarOpenSelector);
  }

  /**
   * Open the navigation menu in mobile view.
   */
  async openNavMenuInMobile(): Promise<void> {
    if (!this.isViewportAtMobileWidth()) {
      showMessage('Skipped: Open Navigation Menu (mobile).');
      return;
    }
    await this.expectElementToBeVisible(mobileNavbarOpenSidebarButton);
    await this.openMobileSidebar();
    await this.expectElementToBeVisible(communityLibraryLinkInNavMenuSelector);
    showMessage('Opened Navigation Menu (mobile).');
  }

  /**
   * Pauses the voiceover by clicking on the pause button.
   */
  async pauseVoiceover(): Promise<void> {
    await this.expectElementToBeVisible(pauseVoiceoverButton);
    await this.clickOnElementWithSelector(pauseVoiceoverButton);
    await this.expectElementToBeVisible(playVoiceoverButton);
    showMessage('Voiceover paused successfully.');
  }

  /**
   * Finds and clicks the chapter with the given name within a story, then
   * verifies navigation to the exploration player.
   * @param {string} chapterName - The name of the chapter to play.
   */
  async playChapterFromStory(chapterName: string): Promise<void> {
    await this.skipLoginPrompt();

    await this.expectElementToBeVisible(chapterTitleSelector);
    const chapterTitles = await this.page.$$(chapterTitleSelector);
    for (const chapter of chapterTitles) {
      const chapterText = await this.page.evaluate(
        el => el.textContent.trim(),
        chapter
      );
      if (chapterText.trim().includes(chapterName.trim())) {
        await this.clickOnElement(chapter);
        await this.expectPageURLToContain(testConstants.URLs.ExplorationPlayer);
        return;
      }
    }

    throw new Error(`Chapter "${chapterName}" not found.`);
  }

  /**
   * Navigates to and plays an exploration by its ID.
   * @param {string | null} explorationId - The ID of the exploration to play.
   */
  async playExplorationAsLoggedOutUser(
    explorationId: string | null
  ): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.playExploration(baseUrl, explorationId);
  }

  /**
   * Gives feedback on the exploration.
   * @param {string} feedback - The feedback to give on the exploration.
   * @param {boolean} stayAnonymous - Whether to stay anonymous while giving feedback.
   */
  async giveFeedback(feedback: string, stayAnonymous?: boolean): Promise<void> {
    // TODO(19443): Once this issue is resolved (which was not allowing to make the feedback
    // in mobile viewport which is required for testing the feedback messages tab),
    // remove this part of skipping this function for Mobile viewport and make it run in mobile viewport
    // as well. see: https://github.com/oppia/oppia/issues/19443.
    if (process.env.MOBILE === 'true') {
      return;
    }
    await this.openFeedbackPopup();
    await this.writeAndSubmitFeedback(feedback, stayAnonymous ?? false);
  }

  /**
   * Searches for a specific lesson in the search results and opens it.
   * @param {string} lessonTitle - The title of the lesson to search for.
   */
  async playLessonFromSearchResults(lessonTitle: string): Promise<void> {
    try {
      // The desktop card renders its title with the
      // 'e2e-test-exploration-tile-title' class, while the mobile card uses the
      // 'mobile-exploration-title' class. Pick the selector matching the
      // current viewport so this helper works on both desktop and mobile.
      const lessonTitleSelector = this.isViewportAtMobileWidth()
        ? mobileLessonCardTitleSelector
        : lessonCardTitleSelector;
      await this.expectElementToBeVisible(lessonTitleSelector);
      const searchResultsElements = await this.page.$$(lessonTitleSelector);
      const searchResults = await Promise.all(
        searchResultsElements.map(result =>
          this.page.evaluate(el => el.textContent.trim(), result)
        )
      );

      const lessonIndex = searchResults.indexOf(lessonTitle);
      if (lessonIndex === -1) {
        throw new Error(
          `Lesson "${lessonTitle}" not found in search results.\nFound: ${searchResults.join(', ')}`
        );
      }

      // TODO(#26453): The search page fires /searchhandler/data multiple
      // times on load, causing Angular to re-render the search results list and
      // detach ElementHandle references mid-operation. To avoid stale handles,
      // we re-query the DOM by selector and index on each poll and at click time
      // rather than holding an ElementHandle across async boundaries. Remove this
      // workaround once the upstream re-rendering issue is fixed.
      await this.page.waitForFunction(
        ({selector, index, clickableFn}) => {
          const element = document.querySelectorAll(selector)[index];
          if (!element) {
            return false;
          }
          const fn = new Function(
            'element',
            `return (${clickableFn})(element)`
          );
          return fn(element);
        },
        {
          selector: lessonTitleSelector,
          index: lessonIndex,
          clickableFn: isElementClickable.toString(),
        }
      );

      await this.page.evaluate(
        ({selector, index}) => {
          const element = document.querySelectorAll(selector)[
            index
          ] as HTMLElement;
          element.click();
        },
        {selector: lessonTitleSelector, index: lessonIndex}
      );
      await this.waitForStaticAssetsToLoad();

      await this.expectElementToBeVisible(lessonTitleSelector, false);
      showMessage(`Lesson "${lessonTitle}" opened from search results.`);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      const newError = new Error(
        `Failed to open lesson from search results: ${err.message}`
      );
      newError.stack = err.stack;
      throw newError;
    }
  }

  /**
   * Returns to the story from the last state of an exploration.
   */
  async returnToStoryFromLastState(): Promise<void> {
    await this.clickOnElementWithSelector(returnToStoryFromLastStateSelector);
    await this.expectElementToBeVisible(storyViewerContainerSelector);
    showMessage('Returned to story from the last state.');
  }

  /**
   * Return to Learner Dashboard from exploration completion card.
   */
  async returnToLibraryFromExplorationCompletion(): Promise<void> {
    await this.expectElementToBeVisible(returnToLibraryButtonSelector);
    await this.clickOnElementWithSelector(returnToLibraryButtonSelector);
  }

  /**
   * Saves the progress.(To be used when save progress modal is opened.)
   */
  async saveProgress(): Promise<void> {
    await this.expectElementToBeVisible(saveProgressButton);

    // TODO(#26357): Remove this wait once the frontend race condition is fixed.
    // The saveProgressBtnTooltipSelector div is rendered directly below the
    // button in a flex column when checkpointStatusArray[0] === 'in-progress'.
    // This happens when the modal opens before Angular's async checkpoint
    // service has updated completedCheckpointsCount. While the tooltip is
    // present, elementFromPoint at the button's center returns the tooltip div
    // instead of the button, causing waitForElementToBeClickable to time out.
    // We wait here until the tooltip disappears (i.e. completedCheckpointsCount
    // has been updated to reflect the reached checkpoint).
    await this.expectElementToBeVisible(saveProgressBtnTooltipSelector, false);

    await this.clickOnElementWithSelector(saveProgressButton);

    await this.expectElementToBeVisible(signInBoxInSaveProressModalSelector);
  }

  /**
  /**
   * Selects and opens a topic by its name.
   * @param {string} topicName - The name of the topic to select and open.
   */
  async selectAndOpenTopic(topicName: string): Promise<void> {
    try {
      await this.expectElementToBeVisible(topicNameSelector);
      const topicNames = await this.page.$$(topicNameSelector);
      for (const name of topicNames) {
        const nameText = await this.page.evaluate(
          el => el.textContent.trim(),
          name
        );
        if (nameText === topicName.trim()) {
          await Promise.all([
            this.page.waitForNavigation({waitUntil: 'networkidle'}),
            this.clickOnElement(name),
          ]);

          await this.expectElementToBeVisible(topicViewerContainerSelector);
          showMessage(`Topic ${topicName} is opened successfully.`);
          return;
        }
      }

      throw new Error(`Topic "${topicName}" not found in topic names.`);
    } catch (error) {
      const newError = new Error(`Failed to select and open topic: ${error}`);
      newError.stack = error instanceof Error ? error.stack : newError.stack;
      throw newError;
    }
  }

  /**
   * Selects and opens a chapter within a story to learn.
   * @param {string} storyName - The name of the story containing the chapter.
   * @param {string} chapterName - The name of the chapter to select and open.
   */
  async selectChapterWithinStoryToLearn(
    storyName: string,
    chapterName: string
  ): Promise<void> {
    const isMobileViewport = this.isViewportAtMobileWidth();
    const storyTitleSelector = isMobileViewport
      ? mobileStoryTitleSelector
      : desktopStoryTitleSelector;

    try {
      await this.expectElementToBeVisible(storyTitleSelector);
      const storyTitles = await this.page.$$(storyTitleSelector);
      for (const title of storyTitles) {
        const titleText = await this.page.evaluate(
          el => el.textContent.trim(),
          title
        );
        if (titleText.trim() === storyName.trim()) {
          await this.clickOnElement(title);
          await this.expectElementToBeVisible(chapterTitleSelector);

          await this.skipLoginPrompt();

          await this.expectElementToBeVisible(chapterTitleSelector);
          const chapterTitles = await this.page.$$(chapterTitleSelector);
          for (const chapter of chapterTitles) {
            const chapterText = await this.page.evaluate(
              el => el.textContent.trim(),
              chapter
            );
            if (chapterText.trim().includes(chapterName.trim())) {
              await this.clickOnElement(chapter);

              await this.expectPageURLToContain(
                testConstants.URLs.ExplorationPlayer
              );
              showMessage(`Chapter ${chapterName} is opened successfully.`);
              return;
            }
          }

          throw new Error(
            `Chapter "${chapterName}" not found in story "${storyName}".`
          );
        }
      }

      throw new Error(`Story "${storyName}" not found in story titles.`);
    } catch (error) {
      const newError = new Error(
        `Failed to select and open chapter within story: ${error}`
      );
      newError.stack = error instanceof Error ? error.stack : newError.stack;
      throw newError;
    }
  }

  /**
   * Function to skip the login prompt that appears while surfing being logged out.
   */
  async skipLoginPrompt(): Promise<void> {
    await this.waitForStaticAssetsToLoad();

    const isLoginPromptContainerPresent =
      await this.page.$(loginPromptContainer);
    if (isLoginPromptContainerPresent) {
      await this.clickOnElementWithText('SKIP');
    }

    await this.expectElementToBeVisible(loginPromptContainer, false);
  }

  /**
   * Shares the exploration.
   * @param {string} platform - The platform to share the exploration on. This should be the name of the platform (e.g., 'facebook', 'twitter')
   * @param {string | null} explorationId - The id of the exploration.
   */
  async shareExplorationAndVerifyRedirect(
    platform: string,
    explorationId: string | null
  ): Promise<void> {
    await this.expectElementToBeVisible(shareExplorationButtonSelector);
    await this.clickOnElementWithSelector(shareExplorationButtonSelector);

    await this.waitForStaticAssetsToLoad();
    await this.expectElementToBeVisible(
      `.e2e-test-share-link-${platform.toLowerCase()}`
    );
    const aTag = await this.page.$(
      `.e2e-test-share-link-${platform.toLowerCase()}`
    );
    if (!aTag) {
      throw new Error(`No share link found for ${platform}.`);
    }
    const href = await this.page.evaluate(
      a => (a as HTMLAnchorElement).href,
      aTag
    );
    let expectedUrl: string;
    switch (platform) {
      case 'Facebook':
        expectedUrl =
          testConstants.SocialsShare.Facebook.Domain +
          explorationId +
          testConstants.SocialsShare.Facebook.queryString;
        break;
      case 'Twitter':
        expectedUrl = testConstants.SocialsShare.Twitter.Domain + explorationId;
        break;
      case 'Classroom':
        expectedUrl =
          testConstants.SocialsShare.Classroom.Domain + explorationId;
        break;
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }

    if (href !== expectedUrl) {
      throw new Error(
        `The ${platform} share link does not match the expected URL. Expected: ${expectedUrl}, Found: ${href}`
      );
    }
    await this.closeAttributionModal();
  }

  /**
   * Shares the exploration.
   * @param {string} platform - The platform to share the exploration on. This should be the name of the platform (e.g., 'facebook', 'twitter')
   * @param {'FaceBook' | 'Twitter' | 'Classroom'} explorationId - The id of the exploration.
   */
  async shareExplorationFromLessonInfoModal(
    platform: 'Facebook' | 'Twitter' | 'Classroom',
    explorationId: string | null
  ): Promise<void> {
    await this.waitForStaticAssetsToLoad();
    await this.expectElementToBeVisible(
      `.e2e-test-share-link-${platform.toLowerCase()}`
    );
    const aTag = await this.page.$(
      `.e2e-test-share-link-${platform.toLowerCase()}`
    );
    if (!aTag) {
      throw new Error(`No share link found for ${platform}.`);
    }
    const href = await this.page.evaluate(
      a => (a as HTMLAnchorElement).href,
      aTag
    );
    let expectedUrl: string;
    switch (platform) {
      case 'Facebook':
        expectedUrl =
          testConstants.SocialsShare.Facebook.Domain +
          explorationId +
          testConstants.SocialsShare.Facebook.queryString;
        break;
      case 'Twitter':
        expectedUrl = testConstants.SocialsShare.Twitter.Domain + explorationId;
        break;
      case 'Classroom':
        expectedUrl =
          testConstants.SocialsShare.Classroom.Domain + explorationId;
        break;
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }

    if (href !== expectedUrl) {
      throw new Error(
        `The ${platform} share link does not match the expected URL. Expected: ${expectedUrl}, Found: ${href}`
      );
    }
  }

  /**
   * Skips the current question in the diagnostic test.
   */
  async skipQuestionInDiagnosticTest(): Promise<void> {
    const initialProgress = await this.getTextContent(currentProgessSelector);
    await this.expectElementToBeVisible(skipQuestionButton);

    await this.clickOnElementWithSelector(skipQuestionButton);

    await this.page.waitForFunction(
      ({selector, value}: {selector: string; value: string}) => {
        const element = document.querySelector(selector);
        return element?.textContent?.trim() !== value;
      },
      {selector: currentProgessSelector, value: initialProgress}
    );
  }

  /**
   * Starts a diagnostic test.
   */
  async startDiagnosticTest(): Promise<void> {
    await this.expectElementToBeVisible(startDiagnosticTestButtonSelector);

    await this.clickOnElementWithSelector(startDiagnosticTestButtonSelector);
    await this.expectElementToBeVisible(
      startDiagnosticTestButtonSelector,
      false
    );
  }

  /**
   * Starts an exploration with a progress URL.
   * @param {string} progressUrl - The URL to navigate to.
   * @param {boolean} verifyURL - Whether to verify the URL after navigation. Defaults to true.
   */
  async startExplorationUsingProgressUrl(
    progressUrl: string,
    verifyURL: boolean = true
  ): Promise<void> {
    await this.goto(progressUrl, verifyURL);
  }

  /**
   * Starts a practice session for the given subtopics.
   * @param {string[]} subtopicNames - The names of the subtopics to start a practice session for.
   */
  async startPracticeSession(subtopicNames: string[]): Promise<void> {
    await this.expectElementToBeVisible(subtopicListItemInPracticeTabSelector);

    const subtopicElements = await this.page.$$(
      subtopicListItemInPracticeTabSelector
    );

    const subtopicsAdded = new Set<string>();

    for (const subtopicElement of subtopicElements) {
      const subtopicName = await subtopicElement.evaluate(el =>
        el.textContent?.trim()
      );
      if (!subtopicName) {
        continue;
      }
      if (subtopicNames.includes(subtopicName)) {
        const labelElement = await subtopicElement.$('label');

        if (labelElement) {
          await this.clickOnElement(labelElement);
          await this.page.waitForFunction(
            (element: HTMLInputElement | null) => element?.checked === true,
            await labelElement.$('input'),
            {timeout: 60000}
          );

          subtopicsAdded.add(subtopicName);
        }
      }
    }

    await this.expectElementToBeVisible(startPracticeButtonSelector);
    await this.clickOnElementWithSelector(startPracticeButtonSelector);
    await this.expectElementToBeVisible(startPracticeButtonSelector, false);
  }

  /**
   * Starts the voiceover by clicking on the audio bar (dropdown) and the play circle.
   */
  async startVoiceover(): Promise<void> {
    await this.waitForPageToFullyLoad();

    const isDropdownVisible = await this.isElementVisible(voiceoverDropdown);
    if (isDropdownVisible) {
      await this.expandVoiceoverBar();
    }
    await this.expectElementToBeVisible(playVoiceoverButton);
    await this.clickOnElementWithSelector(playVoiceoverButton);
    await this.expectElementToBeVisible(pauseVoiceoverButton);

    showMessage('Started playing the voiceover.');
  }

  /**
   * Function to submit an answer to a form input field.
   * @param {string} answer - The answer to submit.
   */
  async submitAnswer(answer: string): Promise<void> {
    // Allow input elements to be rendered and ready for interaction.
    await this.page.waitForTimeout(1000);
    await this.waitForElementToBeClickable(submitResponseToInteractionInput);
    await this.clearAllTextFrom(submitResponseToInteractionInput);
    await this.typeInInputField(submitResponseToInteractionInput, answer);
    await this.clickOnSubmitAnswerButton();
  }

  /**
   * Submits the answer in the text area.
   * @param {string} answer - The answer to submit.
   */
  async submitAnswerInTextArea(answer: string): Promise<void> {
    await this.waitForElementToBeClickable(submitResponseToInteractionTextArea);
    await this.typeInInputField(submitResponseToInteractionTextArea, answer);
    await this.clickOnSubmitAnswerButton();
  }

  /**
   * Types an invalid username in the username input field and blurs it.
   * Blur is needed to trigger validation on the input field.
   * @param {string} invalidUsername - The invalid username to type.
   */
  async typeInvalidUsernameInUsernameInput(
    invalidUsername: string
  ): Promise<void> {
    await this.typeInInputField(signUpUsernameInputField, invalidUsername);
    await this.page.evaluate(selector => {
      (document.querySelector(selector) as HTMLElement)?.blur();
    }, signUpUsernameInputField);
  }

  /*
   * Function to verify if the checkpoint modal appears on the screen.
   */
  async verifyCheckpointModalAppears(): Promise<void> {
    try {
      await this.expectElementToBeVisible(checkpointModalSelector);
      showMessage('Checkpoint modal found.');
      // Closing the checkpoint modal.
      await this.clickOnElementWithSelector(closeLessonInfoTooltipSelector);
      await this.expectElementToBeVisible(checkpointModalSelector, false);
    } catch (error) {
      if (error instanceof Error && error.message.includes('Timeout')) {
        const newError = new Error('Checkpoint modal not found.');
        newError.stack = error.stack;
        throw newError;
      }
      throw error;
    }
  }

  /**
   * Verifies if the voiceover is playing.
   * @param {boolean} shouldBePlaying - If the voiceover should be playing or not.
   */
  async verifyVoiceoverIsPlaying(shouldBePlaying: boolean): Promise<void> {
    try {
      await this.page.waitForSelector(audioSliderSelector);
      const currentSliderValue = await this.page.$eval(
        audioSliderSelector,
        el => parseInt(el.textContent?.trim() ?? '', 10)
      );

      // Wait until value of audio slider is greater than to currentSliderValue.
      await this.page.waitForFunction(
        ({selector, value}: {selector: string; value: number}) => {
          const element = document.querySelector(selector);
          return parseInt(element?.textContent?.trim() ?? '', 10) >= value;
        },
        {selector: audioSliderSelector, value: currentSliderValue}
      );

      if (shouldBePlaying) {
        showMessage('Voiceover is playing, as expected.');
      } else {
        throw new Error('Voiceover is playing, expected to be paused.');
      }
    } catch (error) {
      if (shouldBePlaying) {
        const err = error instanceof Error ? error : new Error(String(error));
        err.message =
          'Voiceover is not playing, expected to be playing.\n' + err.message;
        throw err;
      } else {
        showMessage('Voiceover is not playing, as expected.');
      }
    }
  }

  /**
   * Function to use a hint.
   */
  async viewHint(): Promise<void> {
    // Hint is shown after one minute.
    await this.expectElementToBeVisible(
      hintButtonSelector,
      true,
      this.page,
      80000
    );
    await this.clickOnElementWithSelector(hintButtonSelector);

    await this.expectElementToBeVisible(gotItButtonSelector);
  }

  /**
   * Simulates the action of viewing the solution by clicking on the view solution button and the continue to solution button.
   * @param {number} timeout - The maximum time to wait for the view solution button to be visible, in milliseconds. Defaults to 60000 ms (1 minute).
   */
  async viewSolution(timeout: number = 60000): Promise<void> {
    await this.expectElementToBeVisible(
      viewSolutionButton,
      true,
      this.page,
      timeout
    );
    await this.clickOnElementWithSelector(viewSolutionButton);
    await this.clickOnElementWithSelector(continueToSolutionButton);
    await this.expectElementToBeVisible(closeSolutionModalButton);
  }

  /**
   * Waits until the number of hint models is equal to the expected count.
   * @param {number} numberOfHintModals - The expected number of hint models.
   */
  async waitForHintModelsToBe(numberOfHintModals: number): Promise<void> {
    // Wait until number of elements equals the expected count.
    await this.page.waitForFunction(
      ({
        selector,
        expectedLength,
      }: {
        selector: string;
        expectedLength: number;
      }) => {
        const elements = document.querySelectorAll(selector);
        return elements.length === expectedLength;
      },
      {selector: hintButtonSelector, expectedLength: numberOfHintModals},
      {
        // Each hint modal takes about 1 minute to appear.
        timeout: numberOfHintModals * 65000,
      }
    );
  }

  /**
   * Waits until audio is playing.
   */
  async waitUntilAudioIsPlaying(): Promise<void> {
    // First, confirm playback has actually started.
    await this.page.waitForFunction((selector: string) => {
      const element = document.querySelector(selector);
      return Number(element?.getAttribute('aria-valuenow')) > 0;
    }, audioSliderSelector);
    // Wait until the audio slider value reaches 0, indicating that audio is finished.
    await this.page.waitForFunction((selector: string) => {
      const element = document.querySelector(selector);
      return Number(element?.getAttribute('aria-valuenow')) === 0;
    }, audioSliderSelector);

    // While mouse is over pause button, the pause button doesn't change its state.
    await this.page.mouse.move(10, 10);
  }

  /**
   * Write feedback in the feedback popup and submit it.
   * @param {string} feedback - The feedback to write in the popup.
   * @param {boolean} stayAnonymous - Whether to stay anonymous while giving feedback.
   * @param {boolean} verifyFeedbackPopup - Whether to verify the feedback popup after submission.
   */
  async writeAndSubmitFeedback(
    feedback: string,
    stayAnonymous: boolean = false,
    verifyFeedbackPopup: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(feedbackTextarea);
    await this.typeInInputField(feedbackTextarea, feedback);

    // If stayAnonymous is true, clicking on the "stay anonymous" checkbox.
    if (stayAnonymous) {
      await this.clickOnElementWithSelector(stayAnonymousCheckbox);
    }

    await this.clickOnElementWithText('Submit');

    if (verifyFeedbackPopup) {
      await this.expectFeedbackSubmissionPopupToAppear();
    }
  }

  /**
   * Verifies that the footer version info matches the expected pattern.
   * @param {RegExp} pattern - The regular expression pattern to match against the version text.
   */
  async expectFooterVersionToMatchPattern(pattern: RegExp): Promise<void> {
    await this.expectElementToBeVisible(footerVersionInfoSelector);
    const versionText = (
      (await this.page.locator(footerVersionInfoSelector).textContent()) ?? ''
    ).trim();

    if (!pattern.test(versionText)) {
      throw new Error(
        `Footer version text "${versionText}" does not match expected pattern ${pattern}`
      );
    }

    showMessage(`Footer version verified: ${versionText}`);
  }

  /**
   * Function to click the Teach button in the About Menu on navbar
   * and check if it opens the Teach page.
   */
  async clickTeachButtonInAboutMenuOnNavbar(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileNavbarButtonSelector);
      await this.openMobileSidebar();
      await this.clickOnElementWithSelector(mobileSidebarExpandAboutMenuButton);
      await this.clickButtonToNavigateToNewPage(
        mobileSidebarTeachButton,
        teachUrl
      );
    } else {
      await this.expectElementToBeVisible(navbarAboutTab);
      await this.clickOnElementWithSelector(navbarAboutTab);
      await this.clickButtonToNavigateToNewPage(
        navbarAboutTabTeachButton,
        teachUrl
      );
    }
  }

  /**
   * Validates that a given subheading text appears on the Parents and Teachers page.
   *
   * @param subheading - The expected subheading text to be found.
   */
  async subheadingInParentsAndTeachersPageToContain(
    subheading: string
  ): Promise<void> {
    await this.expectAnyElementWithSelectorToHaveTextContent(
      subheadingInParentsAndTeachersPageSelector,
      subheading
    );
  }

  /**
   * Checks that the "Check out our guide" button in the Teach page links to
   * the Parents and Teachers guide.
   */
  async verifyGuideButtonInTeachPage(): Promise<void> {
    await this.expectElementToBeVisible(guideButtonInTeachPage);
    await expect(this.page.locator(guideButtonInTeachPage)).toHaveAttribute(
      'href',
      parentsTeachersGuideUrl
    );
  }

  /**
   * Checks that the "Check out our blog" button in the Teach page links to
   * the blog page.
   */
  async clickAndVerifyBlogButtonInTeachPage(): Promise<void> {
    await this.expectElementToBeVisible(blogButtonInTeachPage);
    await expect(this.page.locator(blogButtonInTeachPage)).toHaveAttribute(
      'href',
      blogPageLink
    );
  }

  /**
   * Checks that the first LinkedIn button in the Teach page links to the
   * corresponding lesson creator's LinkedIn profile. The link is not opened,
   * since LinkedIn requires users to log in before showing profile pages.
   */
  async clickLinkedInButtonInTeachPage(): Promise<void> {
    const firstLinkedInButton = this.page
      .locator(lessonCreatorLinkedinButtonInTeachPage)
      .first();
    await expect(firstLinkedInButton).toBeVisible();
    await expect(firstLinkedInButton).toHaveAttribute(
      'href',
      lessonCreatorLinkedInUrl
    );
  }

  /**
   * Verifies the lesson creators carousel in the Teach page: the first
   * creator is shown, and on mobile, "next" shows the second creator and
   * "prev" goes back to the first.
   */
  async expectLessonCreatorsCarouselToBeFunctionalInTeachPage(): Promise<void> {
    const firstName = creatorsCarouselNamesInTeachPage[0];
    const secondName = creatorsCarouselNamesInTeachPage[1];

    await this.expectElementToBeVisible(creatorsCarouselSelectorInTeachPage);
    await this.expectTextContentToContain(
      creatorsCarouselNameInTeachPage,
      firstName
    );

    if (!this.isViewportAtMobileWidth()) {
      // The carousel displays all creators at once in desktop view as it has
      // enough space.
      return;
    }

    await this.clickOnElementWithSelector(creatorsCarouselNextButton);
    await this.expectTextContentToContain(
      creatorsCarouselNameInTeachPage,
      secondName
    );

    await this.clickOnElementWithSelector(creatorsCarouselPrevButton);
    await this.expectTextContentToContain(
      creatorsCarouselNameInTeachPage,
      firstName
    );
    showMessage(
      'The lesson creators carousel in teach page is working correctly.'
    );
  }

  /**
   * Verifies that the expand button of the Lesson Creation Steps accordion in
   * the Teach page opens the panel content and the close button closes it.
   */
  async expectLessonCreationStepsAccordionToBeFunctionalInTeachPage(): Promise<void> {
    await this.expectElementToBeVisible(lessonCreationSectionInTeachPage);

    await this.clickOnElementWithSelector(
      lessonCreationAccordionExpandButtonInTeachPage
    );
    await this.expectElementToBeVisible(
      lessonCreationAccordionPanelContentInTeachPage
    );
    showMessage('Lesson Creation accordion expand button is working correctly');

    await this.clickOnElementWithSelector(
      lessonCreationAccordionCloseButtonInTeachPage
    );
    await this.expectElementToBeVisible(
      lessonCreationAccordionPanelContentInTeachPage,
      false
    );
    showMessage('Lesson Creation accordion close button is working correctly');
  }

  /**
   * Closes the mobile sidebar and waits for it to disappear.
   *
   * @throws Error if sidebar is already closed (indicates a test logic error).
   */
  private async closeMobileSidebar(): Promise<void> {
    const sidebarOpen = await this.page.$(mobileSidebarOpenSelector);
    if (!sidebarOpen) {
      throw new Error(
        'closeMobileSidebar() called but sidebar is already closed. ' +
          'This indicates a test logic error.'
      );
    }

    await this.clickOnElementWithSelector(mobileNavbarOpenSidebarButton);
    await this.expectElementToBeVisible(mobileSidebarOpenSelector, false);
  }

  /**
   * Checks that the link with the given text (among the elements matching
   * the selector) points to the expected URL. The link is not opened, since
   * it leads to an external site.
   * @param {string} selector - The selector of the links.
   * @param {string} linkText - The exact (trimmed) text of the link.
   * @param {string} expectedUrl - The expected href of the link.
   */
  async openExternalLinkBySelectorAndText(
    selector: string,
    linkText: string,
    expectedUrl: string
  ): Promise<void> {
    await this.expectElementToBeAttachedInDOM(selector);

    const url = await this.page.$$eval(
      selector,
      (elements, searchText) => {
        for (const element of elements) {
          if (element.textContent?.trim() === searchText) {
            return element.getAttribute('href');
          }
        }
        return null;
      },
      linkText
    );

    if (!url) {
      throw new Error(`Link with text "${linkText}" not found.`);
    }
    if (url !== expectedUrl) {
      throw new Error(
        `Link "${linkText}" points to ${url}, expected ${expectedUrl}.`
      );
    }
    showMessage(`Link "${linkText}" points to ${expectedUrl}.`);
  }

  /**
   * Checks if the text content of any element with the given selector
   * matches the given value exactly.
   * @param {string} selector - The CSS selector to find the elements.
   * @param {string} value - The expected text content value.
   */
  async expectAnyElementWithSelectorToHaveTextContent(
    selector: string,
    value: string
  ): Promise<void> {
    await this.expectElementToBeVisible(selector);
    const values = await this.page.$$eval(selector, elements =>
      elements.map(element => element.textContent ?? '')
    );

    if (!values.includes(value)) {
      throw new Error(
        `Expected text content to contain ${value}, but found ${values.join(',')}`
      );
    }
  }

  /**
   * Types the given email into the newsletter input field (in the footer),
   * clicks the Subscribe button, and waits for the thanks message.
   * @param {string} email - The email to subscribe with.
   */
  async submitEmailForNewsletter(email: string): Promise<void> {
    await this.waitForElementToBeClickable(newsletterEmailInputField);
    await this.typeInInputField(newsletterEmailInputField, email);
    await this.clickOnElementWithSelector(newsletterSubscribeButton);
    await this.expectElementToBeVisible(newsletterSubscriptionThanksMessage);
  }

  /**
   * Checks that the "Thanks for subscribing!" message is shown after
   * subscribing to the newsletter.
   */
  async expectNewsletterSubscriptionThanksMessage(): Promise<void> {
    await this.expectTextContentToContain(
      newsletterSubscriptionThanksMessage,
      'Thanks for subscribing!'
    );
    showMessage('Subscribed to newsletter successfully');
  }

  /**
   * Checks that the element with the given selector links to the expected
   * external URL. The link is not opened, since it leads to an external site.
   * @param {string} selector - The selector of the link.
   * @param {string} expectedUrl - The expected href of the link.
   */
  async expectLinkToHaveHref(
    selector: string,
    expectedUrl: string
  ): Promise<void> {
    await this.expectElementToBeVisible(selector);
    const url = await this.page.$eval(selector, element =>
      element.getAttribute('href')
    );
    if (url !== expectedUrl) {
      throw new Error(
        `The ${selector} links to ${url}, expected ${expectedUrl}.`
      );
    }
  }

  /**
   * Checks if heading in about us page matches the expected heading.
   * @param {string} heading - The expected heading.
   */
  async expectAboutUsPageHeadingToBe(heading: string): Promise<void> {
    await this.expectTextContentInElementWithSelectorToBe(
      aboutUsHeadingSelector,
      heading
    );
  }

  /**
   * Checks if given subheading is available in about page. Curly quotes and
   * extra whitespace are normalized before comparing.
   * @param {string} subheading - The expected subheading.
   */
  async expectSubheadingInAboutUsPageToContain(
    subheading: string
  ): Promise<void> {
    const normalizeSubheadingText = (text: string | null | undefined): string =>
      (text ?? '')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/\s+/g, ' ')
        .trim();

    await this.expectElementToBeVisible(aboutUsSubheadingSelector);
    const subheadings = await this.page.$$eval(
      aboutUsSubheadingSelector,
      elements => elements.map(element => element.textContent ?? '')
    );

    const normalizedExpectedSubheading = normalizeSubheadingText(subheading);
    const normalizedSubheadings = subheadings.map(normalizeSubheadingText);

    if (normalizedSubheadings.includes(normalizedExpectedSubheading)) {
      showMessage(`Subheading ${subheading} is present.`);
    } else {
      throw new Error(
        `Subheading "${subheading}" is not present. Subheading present: ${subheadings.join(', ')}`
      );
    }
  }

  /**
   * Checks if given goal is listed in any section of about page.
   * @param {string} sectionGoal - The expected section goal.
   */
  async expectSectionGoalsInAboutPageToContain(
    sectionGoal: string
  ): Promise<void> {
    await this.expectAnyElementWithSelectorToHaveTextContent(
      aboutPageSectionGoalTitleSelector,
      sectionGoal
    );
  }

  /**
   * Checks if explore lessons button is visible in about page.
   */
  async expectExploreLessonsButtonInAboutPageToBePresent(): Promise<void> {
    await this.expectElementToBeVisible(
      exploreLessonsButtonInAboutUsPageSelector
    );
  }

  /**
   * Checks if android app button is visible in about page.
   */
  async expectAndroidAppButtonInAboutPageToBePresent(): Promise<void> {
    await this.expectElementToBeVisible(androidAppButtonInAboutUsPageSelector);
  }

  /**
   * Verifies that the expand button of the Features accordion in the About
   * page opens the panel content and the close button closes it.
   */
  async expectFeaturesAccordionToBeFunctionalInAboutPage(): Promise<void> {
    await this.expectElementToBeVisible(featuresSectionInAboutPage);

    const isMobile = this.isViewportAtMobileWidth();
    const panelContentSelector = isMobile
      ? featuresAccordionPanelContentMobileInAboutPage
      : featuresAccordionPanelContentDesktopInAboutPage;
    const expandButtonSelector = isMobile
      ? featuresAccordionExpandButtonMobileInAboutPage
      : featuresAccordionExpandButtonDesktopInAboutPage;
    const closeButtonSelector = isMobile
      ? featuresAccordionCloseButtonMobileInAboutPage
      : featuresAccordionCloseButtonDesktopInAboutPage;

    await this.clickOnElementWithSelector(expandButtonSelector);
    await this.expectElementToBeVisible(panelContentSelector);

    // The close button is clicked through the DOM, since it can be covered
    // by the expanded panel.
    await this.page.$eval(closeButtonSelector, button =>
      (button as HTMLElement).click()
    );

    // The panel is closed when it is removed or loses the "show" class.
    await this.page.waitForFunction((selector: string) => {
      const panel = document.querySelector(selector);
      return !panel || !panel.classList.contains('show');
    }, panelContentSelector);
  }

  /**
   * Verifies that the Volunteer carousel in the About page shows the first
   * slide, moves to the next slide, and moves back to the first slide.
   */
  async expectVolunteerCarouselToBeFunctionalInAboutPage(): Promise<void> {
    const isMobile = this.isViewportAtMobileWidth();
    const carouselSelector = isMobile
      ? volunteerCarouselSelectorMobileInAboutPage
      : volunteerCarouselSelectorDesktopInAboutPage;
    const slideHeadingSelector = isMobile
      ? volunteerCarouselSlideHeadingMobileInAboutPage
      : volunteerCarouselSlideHeadingDesktopInAboutPage;
    const nextButtonSelector = isMobile
      ? volunteerCarouselNextButtonMobileInAboutPage
      : volunteerCarouselNextButtonDesktopInAboutPage;
    const prevButtonSelector = isMobile
      ? volunteerCarouselPrevButtonMobileInAboutPage
      : volunteerCarouselPrevButtonDesktopInAboutPage;
    const firstSlideHeading = volunteerCarouselSlideHeadingsInAboutPage[0];
    // Desktop shows two slides at a time, so "next" jumps two headings.
    const secondSlideHeading = isMobile
      ? volunteerCarouselSlideHeadingsInAboutPage[1]
      : volunteerCarouselSlideHeadingsInAboutPage[2];

    await this.expectElementToBeVisible(carouselSelector);

    // The text content checks wait until the slide transition finishes.
    await this.expectTextContentToContain(
      slideHeadingSelector,
      firstSlideHeading
    );

    await this.clickOnElementWithSelector(nextButtonSelector);
    await this.expectTextContentToContain(
      slideHeadingSelector,
      secondSlideHeading
    );

    await this.clickOnElementWithSelector(prevButtonSelector);
    await this.expectTextContentToContain(
      slideHeadingSelector,
      firstSlideHeading
    );
  }

  /**
   * Checks the number of partnership story boards in the About page.
   * @param {number} n - The expected number of story boards.
   */
  async expectPartnershipStoryBoardsToBe(n: number): Promise<void> {
    const selector = this.isViewportAtMobileWidth()
      ? partnershipStoryBoardMobileSelector
      : partnershipStoryBoardDesktopSelector;
    await this.expectElementToBeAttachedInDOM(selector);
    await this.expectNumberOfElementsToBe(selector, n);
  }

  /**
   * Checks the number of impact stats listed in the About page.
   * @param {number} n - The expected number of impact stats.
   */
  async expectImpactStatsTitlesToBe(n: number): Promise<void> {
    await this.expectElementToBeAttachedInDOM(impactStatsTitleSelector);
    await this.expectNumberOfElementsToBe(impactStatsTitleSelector, n);
  }

  /**
   * Checks the number of impact charts shown in the About page.
   * @param {number} n - The expected number of charts.
   */
  async expectImpactChartsToBe(n: number): Promise<void> {
    await this.expectElementToBeAttachedInDOM(impactChartContainerSelector);
    await this.expectNumberOfElementsToBe(impactChartContainerSelector, n);
  }

  /**
   * Checks that the "View Report" button on the About page is visible.
   */
  async expectViewReportButtonInAboutPageToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(impactReportButtonInAboutPage);
  }

  /**
   * Opens the Impact Report submenu in the About menu of the navbar (or the
   * mobile sidebar) and checks that the 2024, 2023 and 2022 report links
   * point to the right URLs.
   */
  async verifyImpactReportButtonInAboutMenuOnNavbar(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileNavbarButtonSelector);
      await this.openMobileSidebar();

      await this.clickOnElementWithSelector(mobileSidebarExpandAboutMenuButton);
      await this.expectElementToBeVisible(
        mobileSidebarExpandImpactReportSubMenuButton
      );
      await this.clickOnElementWithSelector(
        mobileSidebarExpandImpactReportSubMenuButton
      );

      await this.openExternalLinkBySelectorAndText(
        mobileSidebarImpactReportButton,
        '2024',
        impactReport2024Url
      );
      await this.openExternalLinkBySelectorAndText(
        mobileSidebarImpactReportButton,
        '2023',
        impactReport2023Url
      );
      await this.openExternalLinkBySelectorAndText(
        mobileSidebarImpactReportButton,
        '2022',
        impactReport2022Url
      );

      // Collapse the About menu and close the sidebar, so the next test can
      // open it again.
      await this.clickOnElementWithSelector(mobileSidebarExpandAboutMenuButton);
      await this.closeMobileSidebar();
    } else {
      await this.expectElementToBeVisible(navbarAboutTab);
      await this.clickOnElementWithSelector(navbarAboutTab);
      await this.openExternalLinkBySelectorAndText(
        navbarAboutTabImpactReportButton,
        '2024',
        impactReport2024Url
      );
      await this.openExternalLinkBySelectorAndText(
        navbarAboutTabImpactReportButton,
        '2023',
        impactReport2023Url
      );
      await this.openExternalLinkBySelectorAndText(
        navbarAboutTabImpactReportButton,
        '2022',
        impactReport2022Url
      );

      // Close the About dropdown, so the next step can open it again.
      await this.page.keyboard.press('Escape');
      await this.page.mouse.move(0, 0);
      await this.expectElementToBeVisible(navbarAboutTabAboutButton, false);
    }
  }

  /**
   * Navigates to the Blog page using the Oppia website footer.
   */
  async clickOnBlogLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerBlogLink);
    await this.clickButtonToNavigateToNewPage(footerBlogLink, blogUrl);
  }

  /**
   * Navigates to the About page using the Oppia website footer.
   */
  async clickOnAboutLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerAboutLink);
    await this.clickButtonToNavigateToNewPage(footerAboutLink, aboutUrl);
  }

  /**
   * Checks that the "Forum" link in the footer links to the Oppia Google
   * Group. The link is not opened, since it leads to an external site.
   */
  async expectForumLinkInFooterToBeCorrect(): Promise<void> {
    await this.expectLinkToHaveHref(
      footerForumLink,
      testConstants.URLs.GoogleGroups.Oppia
    );
  }

  /**
   * Navigates to the Get Started page using the Oppia website footer.
   */
  async clickOnGetStartedLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerGetStartedLink);
    await this.clickButtonToNavigateToNewPage(
      footerGetStartedLink,
      testConstants.URLs.GetStarted
    );
  }

  /**
   * Navigates to the Creator Guidelines page using the Oppia website footer.
   */
  async clickOnCreatorGuidelinesLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerCreatorGuidelinesLink);
    await this.clickButtonToNavigateToNewPage(
      footerCreatorGuidelinesLink,
      testConstants.URLs.CreatorGuidelines
    );
  }

  /**
   * Navigates to the Teach page using the "For Parents/Teachers" link in the
   * Oppia website footer.
   */
  async clickOnForParentsSlashTeachersLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerTeachLink);
    await this.clickButtonToNavigateToNewPage(footerTeachLink, teachUrl);
  }

  /**
   * Navigates to the Community Library page using the Oppia website footer.
   */
  async clickOnBrowseTheLibraryLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerCommunityLibraryLink);
    await this.clickButtonToNavigateToNewPage(
      footerCommunityLibraryLink,
      communityLibraryUrl
    );
  }

  /**
   * Navigates to the Contact page using the Oppia website footer.
   */
  async clickOnContactUsLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerContactUsLink);
    await this.clickButtonToNavigateToNewPage(
      footerContactUsLink,
      testConstants.URLs.Contact
    );
  }

  /**
   * Navigates to the Terms page using the Oppia website footer.
   */
  async clickOnTermsOfServiceLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerTermsLink);
    await this.clickButtonToNavigateToNewPage(
      footerTermsLink,
      testConstants.URLs.Terms
    );
  }

  /**
   * Navigates to the Privacy Policy page using the Oppia website footer.
   */
  async clickOnPrivacyPolicyLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerPrivacyPolicyLink);
    await this.clickButtonToNavigateToNewPage(
      footerPrivacyPolicyLink,
      testConstants.URLs.PrivacyPolicy
    );
  }

  /**
   * Navigates to the Donate page using the "Donate" link in the Oppia
   * website footer.
   */
  async clickOnDonateLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerDonateLink);
    // The Donate page has a DonorBox iframe that keeps network
    // connections open, so wait for 'load' instead of 'networkidle'.
    await this.clickAndWaitForNavigation(footerDonateLink, true, 60000, 'load');
    await this.expectPageURLToContain(donateUrl);
  }

  /**
   * Navigates to the Volunteer page using the "volunteer" link in the Oppia
   * website footer.
   */
  async clickOnVolunteerLinkInFooter(): Promise<void> {
    await this.expectElementToBeVisible(footerVolunteerLink);
    await this.clickButtonToNavigateToNewPage(
      footerVolunteerLink,
      testConstants.URLs.Volunteer
    );
  }

  /**
   * Checks that the YouTube icon in the footer links to Oppia's YouTube
   * channel. The link is not opened, since it leads to an external site.
   */
  async expectYouTubeIconInFooterToBeCorrect(): Promise<void> {
    await this.expectLinkToHaveHref(
      footerYouTubeIcon,
      `https://www.youtube.com/channel/${oppiaSocials.YouTube.Id}`
    );
  }

  /**
   * Checks that the Facebook icon in the footer links to Oppia's Facebook
   * page. The link is not opened, since it leads to an external site.
   */
  async expectFacebookIconInFooterToBeCorrect(): Promise<void> {
    await this.expectLinkToHaveHref(
      footerFacebookIcon,
      `https://www.facebook.com/${oppiaSocials.FaceBook.Id}`
    );
  }

  /**
   * Checks that the Twitter (X) icon in the footer links to Oppia's X
   * profile. The link is not opened, since it leads to an external site.
   */
  async expectTwitterIconInFooterToBeCorrect(): Promise<void> {
    await this.expectLinkToHaveHref(
      footerTwitterIcon,
      `https://x.com/${oppiaSocials.Twitter.Id}`
    );
  }

  /**
   * Checks that the GitHub icon in the footer links to Oppia's GitHub
   * organization. The link is not opened, since it leads to an external site.
   */
  async expectGithubIconInFooterToBeCorrect(): Promise<void> {
    await this.expectLinkToHaveHref(
      footerGithubIcon,
      `https://github.com/${oppiaSocials.Github.Id}`
    );
  }

  /**
   * Checks that the LinkedIn icon in the footer links to Oppia's LinkedIn
   * page. The link is not opened, since it leads to an external site.
   */
  async expectLinkedInIconInFooterToBeCorrect(): Promise<void> {
    await this.expectLinkToHaveHref(
      footerLinkedInIcon,
      `https://www.linkedin.com/company/${oppiaSocials.LinkedIn.Id}`
    );
  }

  /**
   * Checks that the Google Play button in the footer links to the Oppia
   * Android app. The link is not opened, since it leads to an external site.
   */
  async expectGooglePlayButtonInFooterToBeCorrect(): Promise<void> {
    await this.expectLinkToHaveHref(
      footerGooglePlayButton,
      `https://play.google.com/store/apps/details?id=${oppiaSocials.GooglePlay.Id}`
    );
  }

  /**
   * Clicks the Donate button in the Get Involved menu on the navbar (or the
   * mobile sidebar) and checks that it opens the Donate page.
   */
  async clickDonateButtonInGetInvolvedMenuOnNavbar(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileNavbarButtonSelector);
      await this.openMobileSidebar();
      await this.clickOnElementWithSelector(
        mobileSidebarExpandGetInvolvedMenuButton
      );
      // The Donate page has a DonorBox iframe that keeps network
      // connections open, so wait for 'load' instead of 'networkidle'.
      await this.clickAndWaitForNavigation(
        mobileSidebarGetInvolvedMenuDonateButton,
        true,
        60000,
        'load'
      );
    } else {
      await this.expectElementToBeVisible(navbarGetInvolvedTab);
      await this.clickOnElementWithSelector(navbarGetInvolvedTab);
      await this.clickAndWaitForNavigation(
        navbarGetInvolvedTabDonateButton,
        true,
        60000,
        'load'
      );
    }
    await this.expectPageURLToContain(donateUrl);
  }

  /**
   * Clicks the Donate button on the navbar (in the sidebar on mobile) and
   * checks that it opens the Donate page.
   */
  async clickDonateButtonOnNavbar(): Promise<void> {
    const navbarDonateButton = this.isViewportAtMobileWidth()
      ? navbarDonateMobileButton
      : navbarDonateDesktopButton;
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileNavbarButtonSelector);
      await this.openMobileSidebar();
    }
    await this.expectElementToBeVisible(navbarDonateButton);
    await this.clickAndWaitForNavigation(
      navbarDonateButton,
      true,
      60000,
      'load'
    );
    await this.expectPageURLToContain(donateUrl);
  }

  /**
   * Checks that the DonorBox iframe is visible on the Donate page.
   * Only its visibility is tested, since the DonorBox is a third-party
   * service.
   */
  async isDonorBoxVisbleOnDonatePage(): Promise<void> {
    await this.expectElementToBeAttachedInDOM(donorBoxIframe);

    if (!this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(donorBoxIframe);
      await this.waitForDonorBoxFrameToLoad();
    }
    showMessage('The donor box is visible on the donate page.');
  }

  /**
   * Waits for the DonorBox iframe to start loading its page.
   */
  private async waitForDonorBoxFrameToLoad(): Promise<void> {
    const maxWaitMsecs = 20000;
    const pollIntervalMsecs = 500;
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitMsecs) {
      const donorBoxFrame = this.page
        .frames()
        .find(frame => frame.url().includes('donorbox.org'));
      if (donorBoxFrame) {
        return;
      }
      await this.page.waitForTimeout(pollIntervalMsecs);
    }

    throw new Error(
      'The DonorBox iframe did not finish loading within the expected time.'
    );
  }

  /**
   * Checks that the Donate page heading matches the given heading.
   * @param {string} heading - The expected heading.
   */
  async expectDonationPageHeadingToBe(heading: string): Promise<void> {
    await this.expectTextContentInElementWithSelectorToBe(
      donationHeadingSelector,
      heading
    );
  }

  /**
   * Checks that the "Our Impact" section is visible on the Donate page.
   */
  async expectOurImpactSectionInDonationPageToBePresent(): Promise<void> {
    await this.expectElementToBeVisible(ourImpactSectionSelector);
  }

  /**
   * Checks that the "Our Network" section is visible on the Donate page.
   */
  async expectOurNetworkSectionInDonationPageToBePresent(): Promise<void> {
    await this.expectElementToBeVisible(ourNetworkHeadingSelector);
    await this.expectTextContentInElementWithSelectorToBe(
      ourNetworkHeadingSelector,
      'Our Network'
    );
    await this.expectElementToBeVisible(ourNetworkSectionSelector);
    await this.expectElementToBeVisible(donationHighlightsSelector);
  }

  /**
   * Checks that the "Our Learners" section is visible on the Donate page.
   */
  async expectOurLearnersSectionInDonationPageToBePresent(): Promise<void> {
    await this.expectElementToBeVisible(ourLearnersSectionSelector);
  }

  /**
   * Checks that the "Ready to make an impact?" text is present on the page.
   */
  async expectReadyToMakeAnImpactToBePresent(): Promise<void> {
    await this.expectTextContentInElementWithSelectorToBe(
      readyToMakeDonationSelector,
      ' Ready to make an impact? '
    );
  }

  /**
   * Navigates to the "Thanks for donating" modal on the Donate page.
   * Waits only for the 'load' event, since the DonorBox iframe on the
   * Donate page keeps network connections open.
   */
  async navigateToDonationThanksModalOnDonatePage(): Promise<void> {
    await this.page.goto(donatePageThanksModalURL, {waitUntil: 'load'});
    await this.expectElementToBeVisible(thanksForDonatingDismissButton);
  }

  /**
   * Clicks the dismiss button in the "Thanks for donating" modal on the
   * Donate page, and checks that the modal closes and the Donate page is
   * shown.
   */
  async dismissDonationThanksModalOnDonatePage(): Promise<void> {
    await this.expectElementToBeVisible(thanksForDonatingDismissButton);
    await this.clickOnElementWithSelector(thanksForDonatingDismissButton);
    await this.expectElementToBeVisible(thanksForDonatingModalOpen, false);
    await this.expectElementToBeVisible(donatePage);
    showMessage(
      'The dismiss button closes the Donation thanks modal on Donate page ' +
        'and shows the Donate page.'
    );
  }

  /**
   * Checks that the "Watch a video" button in the donation thanks modal has
   * the correct text and links to the Oppia video page.
   */
  async expectWatchAVideoButtonInDonationThanksModalToHaveCorrectLink(): Promise<void> {
    await this.expectElementToBeVisible(watchAVideoButtonInDonationModal);
    await this.expectTextContentToBe(
      watchAVideoButtonInDonationModal,
      'Watch a video'
    );
    await this.expectLinkToHaveHref(
      watchAVideoButtonInDonationModal,
      donateThanksWatchAVideoUrl
    );
    showMessage('The Watch A Video button has the right link.');
  }

  /**
   * Clicks the "Read our blog" button in the donation thanks modal and verifies
   * that it navigates to the blog page.
   */
  async clickReadOurBlogButtonInDonationThanksModalOnDonatePage(): Promise<void> {
    await this.expectElementToBeVisible(readOurBlogButtonInDonationModal);
    await this.expectTextContentToBe(
      readOurBlogButtonInDonationModal,
      'Read our blog'
    );
    await this.clickButtonToNavigateToNewPage(
      readOurBlogButtonInDonationModal,
      blogUrl
    );
    showMessage('The Read Our Blog button opens the blog page.');
  }

  /**
   * Checks that the "Watch a video" button shown after subscribing to the
   * newsletter has the correct link.
   */
  async expectWatchAVideoButtonToHaveCorrectLink(): Promise<void> {
    await this.expectLinkToHaveHref(
      watchAVideoButtonInThanksForSubscribe,
      watchAVideoUrl
    );
    showMessage('The Watch a Video button has the right link.');
  }

  /**
   * Checks that the "Read our blog" button shown after subscribing to the
   * newsletter has the correct link.
   */
  async expectReadBlogButtonToHaveCorrectLink(): Promise<void> {
    await this.expectLinkToHaveHref(
      readOurBlogButtonInThanksForSubscribe,
      readBlogUrl
    );
    showMessage('The Read our blog button has the right link.');
  }

  /**
   * Function to navigate to the blog page.
   */
  async navigateToBlogPage(): Promise<void> {
    await this.goto(blogUrl);
  }

  /**
   * Navigates to the Privacy Policy page.
   */
  async navigateToPrivacyPolicyPage(): Promise<void> {
    await this.goto(privacyPolicyUrl);
  }

  /**
   * Clicks the link to the Oppia home page on the Privacy Policy page and
   * checks that it lands on the home page.
   */
  async clickLinkToHomePageOnPrivacyPolicyPage(): Promise<void> {
    await this.clickAndWaitForNavigation('https://www.oppia.org');
    await expect(this.page).toHaveURL(homeUrl);
  }

  /**
   * Checks that the link about managing cookies on the Privacy Policy page
   * points to the expected page. The link is not opened, since it leads to an
   * external site.
   */
  async expectCookiesLinkOnPrivacyPolicyPageToBeCorrect(): Promise<void> {
    await this.openExternalLinkBySelectorAndText(
      privacyPolicyPageLinks,
      allAboutCookiesUrl,
      allAboutCookiesUrl
    );
  }

  /**
   * Checks that the link about Google Analytics partner policies on the
   * Privacy Policy page points to the expected page. The link is not opened,
   * since it leads to an external site.
   */
  async expectGoogleAnalyticsLinkOnPrivacyPolicyPageToBeCorrect(): Promise<void> {
    await this.openExternalLinkBySelectorAndText(
      privacyPolicyPageLinks,
      googleAnalyticsPartnersLinkOnPrivacyPolicyPage,
      googleAnalyticsPartnersLinkOnPrivacyPolicyPage
    );
  }

  /**
   * Checks that the link to opt out of Google Analytics on the Privacy Policy
   * page points to the expected page. The link is not opened, since it leads
   * to an external site.
   */
  async expectGoogleAnalyticsOptOutLinkOnPrivacyPolicyPageToBeCorrect(): Promise<void> {
    await this.openExternalLinkBySelectorAndText(
      privacyPolicyPageLinks,
      googleAnalyticsOptOutUrl,
      googleAnalyticsOptOutUrl
    );
  }

  /**
   * Navigates to the Terms of Use page.
   */
  async navigateToTermsPage(): Promise<void> {
    await this.goto(termsUrl);
  }

  /**
   * Checks that the "oppia-announce" Google Group sign-up link on the Terms
   * page points to the expected page. The link is not opened, since it leads
   * to an external site.
   */
  async expectGoogleGroupSignUpLinkInTermsPageToBeCorrect(): Promise<void> {
    await this.expectLinkToHaveHref(
      googleGroupSignUpLinkInTermsPage,
      oppiaAnnounceGoogleGroupUrl
    );
  }

  /**
   * Clicks the Privacy Policy link on the Terms page and checks that it opens
   * the Privacy Policy page.
   */
  async clickPrivacyPolicyLinkInTermsPage(): Promise<void> {
    await this.expectElementToBeVisible(privacyPolicyLinkInTermsPage);
    await this.clickButtonToNavigateToNewPage(
      privacyPolicyLinkInTermsPage,
      privacyPolicyUrl
    );
  }

  /**
   * Clicks a bookmark in the "Terms of Use" menu on the Terms page and checks
   * that the page scrolls to the corresponding section.
   * @param {string} bookmark - The text of the bookmark to click.
   */
  async clickBookmarkInTermsPage(bookmark: string): Promise<void> {
    const bookmarkLink = this.page
      .locator(bookmarkMenuInTermsPage)
      .getByText(bookmark, {exact: true});
    await expect(bookmarkLink).toBeVisible();
    await bookmarkLink.click();

    // The "Hosted Created Content and IP" bookmark has a shorter label than
    // the heading of its section.
    const heading =
      bookmark === 'Hosted Created Content and IP'
        ? 'Hosted Created Content and Intellectual Property'
        : bookmark;
    await expect(
      this.page.getByRole('heading', {level: 2, name: heading, exact: true})
    ).toBeInViewport({ratio: 1});
    showMessage(`Scrolled successfully to the bookmark: ${bookmark}`);
  }

  /**
   * Navigates to the blog page via the navbar (About > Blog).
   */
  async navigateToBlogPageViaNavbar(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      // On mobile, navigate directly to blog URL since there's no blog button
      // in sidebar.
      // Todo(#25094): Add blog button to mobile sidebar and remove this
      // direct navigation.
      await this.navigateToBlogPage();
    } else {
      await this.expectElementToBeVisible(navbarAboutTab);
      await this.clickOnElementWithSelector(navbarAboutTab);
      await this.clickButtonToNavigateToNewPage(
        navbarAboutTabBlogButton,
        blogUrl
      );
    }
  }

  /**
   * Expects the blog welcome message to be visible.
   * @param {string} expectedText - The expected welcome message.
   */
  async expectBlogWelcomeMessageToBeVisible(
    expectedText: string
  ): Promise<void> {
    await this.expectTextContentToBe(blogWelcomeHeadingSelector, expectedText);
  }

  /**
   * Expects the number of blog posts on the current page to be equal to the
   * given number.
   * @param {number} number - The expected number of blog posts.
   */
  async expectNumberOfBlogPostsOnPageToBe(number: number): Promise<void> {
    await expect(this.page.locator(blogPostTileItemSelector)).toHaveCount(
      number
    );

    showMessage(`Found ${number} blog post(s) on the page as expected.`);
  }

  /**
   * Expects a blog post with the given title to be present on the page.
   * @param {string} title - The title of the blog post to check for.
   */
  async expectBlogPostWithTitleToBePresent(title: string): Promise<void> {
    await this.expectTextContentToContain(blogPostListSelector, title);
    showMessage(`Blog post with title "${title}" is present.`);
  }

  /**
   * Expects a blog post with the given title and tag to be visible.
   * @param {string} title - The expected blog post title.
   * @param {string} tag - The expected tag on the blog post.
   */
  async expectBlogPostWithTitleAndTagToBeVisible(
    title: string,
    tag: string
  ): Promise<void> {
    const matchingPostTile = this.page
      .locator(blogPostTileItemSelector)
      .filter({
        has: this.page
          .locator(blogPostTitleSelector)
          .getByText(title, {exact: true}),
      })
      .first();
    await expect(matchingPostTile).toBeVisible();
    await expect(
      matchingPostTile
        .locator(blogPostTagSelector)
        .getByText(tag, {exact: true})
    ).toBeVisible();
  }

  /**
   * Expects all blog posts to have at least one tag.
   */
  async expectBlogPostsToHaveAtLeastOneTag(): Promise<void> {
    const postTagContainers = this.page.locator(blogPostTagContainerSelector);
    await expect(postTagContainers.first()).toBeVisible();
    const count = await postTagContainers.count();
    for (let i = 0; i < count; i++) {
      const tags = postTagContainers.nth(i).locator(blogPostTagSelector);
      await expect(tags.first()).toBeVisible();
    }
  }

  /**
   * Function to check whether the pagination controls are visible.
   */
  async expectBlogPaginationControlsVisible(): Promise<void> {
    await this.expectElementToBeVisible(blogPaginationSelector);
  }

  /**
   * Returns the trimmed title of the first blog post visible on the page.
   */
  async getFirstBlogPostTitle(): Promise<string> {
    await this.expectElementToBeVisible(blogPostTitleSelector);
    const title = await this.page
      .locator(blogPostTitleSelector)
      .first()
      .textContent();
    return title?.trim() ?? '';
  }

  /**
   * Clicks the previous button in the blog pagination controls.
   * @param {string} expectedFirstPostTitle - Optional expected first post title
   * after navigating back.
   */
  async clickPreviousBlogPage(expectedFirstPostTitle?: string): Promise<void> {
    const firstPostTitle = await this.getFirstBlogPostTitle();

    await this.clickOnElementWithSelector(blogPaginationPrevSelector);

    const firstTitleLocator = this.page.locator(blogPostTitleSelector).first();
    if (expectedFirstPostTitle !== undefined) {
      await expect(firstTitleLocator).toHaveText(expectedFirstPostTitle);
    } else {
      await expect(firstTitleLocator).not.toHaveText(firstPostTitle);
    }
  }

  /**
   * Clicks the next button in the blog pagination controls.
   */
  async clickNextBlogPage(): Promise<void> {
    const firstPostTitle = await this.getFirstBlogPostTitle();

    await this.clickOnElementWithSelector(blogPaginationNextSelector);

    await expect(
      this.page.locator(blogPostTitleSelector).first()
    ).not.toHaveText(firstPostTitle);
  }

  /**
   * Expects the blog page layout to be correct with all required elements.
   */
  async expectBlogPageLayoutToBeCorrect(): Promise<void> {
    await this.expectElementToBeVisible(postsDisplayHeadingSelector);
    await this.expectElementToBeVisible(blogPostTitleSelector);
    await this.expectElementToBeVisible(blogPostAuthorSelector);
    await this.expectElementToBeVisible(blogPostPublishDateSelector);
    await this.expectElementToBeVisible(blogPostTagContainerSelector);

    if ((await this.page.locator(blogPaginationSelector).count()) > 0) {
      await this.expectElementToBeVisible(blogPaginationSelector);
    }

    showMessage('Blog page layout is correct with all required elements.');
  }

  /**
   * Clicks on the first blog post in the list.
   */
  async clickOnFirstBlogPost(): Promise<void> {
    await this.expectElementToBeVisible(blogPostTitleSelector);
    await this.clickOnElementWithSelector(blogPostTitleSelector);

    await this.expectElementToBeVisible(blogPostPageCardSelector);
  }

  /**
   * Expects blog post title to be visible.
   */
  async expectBlogPostTitleToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(blogPostTitleContainerSelector);
  }

  /**
   * Expects blog post author name to be visible.
   */
  async expectBlogPostAuthorToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(blogAuthorNameSelector);
  }

  /**
   * Expects blog post publish date to be visible.
   */
  async expectBlogPostPublishDateToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(blogPostPublishDateSelector);
  }

  /**
   * Expects blog post content to be visible.
   */
  async expectBlogPostContentToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(blogPostContentSelector);
  }

  /**
   * Expects blog post tags to be visible.
   */
  async expectBlogPostTagsToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(blogCardTagContainerSelector);
  }

  /**
   * Expects blog share button to be visible.
   */
  async expectBlogShareButtonToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(blogShareButtonSelector);
  }

  /**
   * Expects suggested posts section to be visible (if present).
   */
  async expectSuggestedBlogPostsSectionToBeVisible(): Promise<void> {
    if (
      (await this.page.locator(blogSuggestedForYouSectionSelector).count()) > 0
    ) {
      await this.expectElementToBeVisible(blogSuggestedForYouHeadingSelector);
    }
  }

  /**
   * Function to navigate to the Creator Dashboard.
   * @param {boolean} verifyURL - Whether to verify the URL after navigation. Defaults to true.
   */
  async navigateToCreatorDashboard(verifyURL: boolean = true): Promise<void> {
    await this.goto(creatorDashboardUrl, verifyURL);
  }

  /**
   * Function to navigate to the Learner Dashboard.
   * @param {boolean} verifyURL - Whether to verify the URL after navigation. Defaults to true.
   */
  async navigateToLearnerDashboard(verifyURL: boolean = true): Promise<void> {
    await this.goto(learnerDashboardUrl, verifyURL);
  }

  /**
   * Function to navigate to the Moderator Page.
   * @param {boolean} verifyURL - Whether to verify the URL after navigation. Defaults to true.
   */
  async navigateToModeratorPage(verifyURL: boolean = true): Promise<void> {
    await this.goto(moderatorPageUrl, verifyURL);
  }

  /**
   * Function to navigate to the Preferences Page.
   * @param {boolean} verifyURL - Whether to verify the URL after navigation. Defaults to true.
   */
  async navigateToPreferencesPage(verifyURL: boolean = true): Promise<void> {
    await this.goto(preferencesPageUrl, verifyURL);
  }

  /**
   * Function to navigate to the Topics and Skills Dashboard Page.
   * @param {boolean} verifyURL - Whether to verify the URL after navigation. Defaults to true.
   */
  async navigateToTopicsAndSkillsDashboardPage(
    verifyURL: boolean = true
  ): Promise<void> {
    await this.goto(topicsAndSkillsDashboardUrl, verifyURL);
  }

  /**
   * Navigates to the "For Parents/Teachers" (Teach) page.
   */
  async navigateToTeachPage(): Promise<void> {
    await this.goto(teachUrl);
  }

  /**
   * Clicks the "Explore Lessons" button at the top of the Teach page and
   * checks that it opens the classrooms page. The button is only shown at
   * mobile width, so this does nothing on desktop.
   */
  async clickExploreLessonsButtonAtTheTopInTeachPage(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.clickButtonToNavigateToNewPage(
        exploreLessonsButtonAtTheTopInTeachPage,
        classroomsPageUrl
      );
    }
  }

  /**
   * Clicks the "Explore Lessons" button at the bottom of the Teach page and
   * checks that it opens the classrooms page.
   */
  async clickExploreLessonsButtonAtTheBottomInTeachPage(): Promise<void> {
    await this.clickButtonToNavigateToNewPage(
      exploreLessonsButtonAtTheBottomInTeachPage,
      classroomsPageUrl
    );
  }

  /**
   * Clicks the "Get Android App" button in the Teach page and checks that it
   * opens the Android page.
   */
  async clickGetAndroidAppButtonInTeachPage(): Promise<void> {
    await this.clickButtonToNavigateToNewPage(
      getAndroidAppButtonInTeachPage,
      androidUrl
    );
  }

  /**
   * Checks that the testimonials carousel in the Teach page moves to the next
   * testimonial and back: with the next/previous buttons at mobile width, and
   * with the slide indicators on desktop.
   */
  async expectTestimonialsCarouselToBeFunctionalInTeachPage(): Promise<void> {
    await this.expectElementToBeVisible(testimonialCarouselSelectorInTeachPage);
    const [firstName, secondName] = testimonialCarouselNamesInTeachPage;
    const activeTestimonialName = this.page.locator(
      testimonialCarouselNameInTeachPage
    );
    const carouselIndicators = this.page.locator(
      testimonialCarouselIndicatorsInTeachPage
    );

    await expect(activeTestimonialName).toContainText(firstName);

    // Move to the next testimonial.
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(testimonialCarouselNextButton);
    } else {
      await carouselIndicators.nth(1).click();
    }
    await expect(activeTestimonialName).toContainText(secondName);

    // Move back to the previous testimonial.
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(testimonialCarouselPrevButton);
    } else {
      await carouselIndicators.nth(0).click();
    }
    await expect(activeTestimonialName).toContainText(firstName);
    showMessage('The testimonial carousel in teach page is working correctly.');
  }

  /**
   * Verifies that the "View Impact Report" button in the About page
   * links to the 2025 Impact Report.
   */
  async clickViewReportButtonInAboutPage(): Promise<void> {
    await this.expectElementToBeVisible(impactReportButtonInAboutPage);
    await expect(
      this.page.locator(impactReportButtonInAboutPage)
    ).toHaveAttribute('href', impactReport2025Url);
  }

  /**
   * Selects the Partner tab on the About page and verifies that the
   * "Partner with us" button links to the Partnerships form.
   */
  async clickPartnerWithUsButtonInAboutPage(): Promise<void> {
    const partnerTab = this.isViewportAtMobileWidth()
      ? partnerMobileTabInAboutPage
      : partnerDesktopTabInAboutPage;
    const partnerWithUsButton = this.isViewportAtMobileWidth()
      ? partnerWithUsMobileButtonInAboutPage
      : partnerWithUsDesktopButtonInAboutPage;

    await this.expectElementToBeVisible(partnerTab);
    await this.clickOnElementWithSelector(partnerTab);
    await this.expectElementToBeVisible(partnerWithUsButton);
    await expect(this.page.locator(partnerWithUsButton)).toHaveAttribute(
      'href',
      partnershipsFormUrl
    );
  }

  /**
   * Changes the site language to the given language, selects the Partner
   * tab on the About page, and verifies that the "Partner with us" button
   * links to the translated Partnerships form.
   *
   * @param {string} langCode - Language code (e.g. 'pt-br').
   */
  async clickPartnerWithUsButtonInAboutPageInGivenLanguage(
    langCode: string
  ): Promise<void> {
    await this.changeSiteLanguage(langCode);
    const partnerTab = this.isViewportAtMobileWidth()
      ? partnerMobileTabInAboutPage
      : partnerDesktopTabInAboutPage;
    const partnerWithUsButton = this.isViewportAtMobileWidth()
      ? partnerWithUsMobileButtonInAboutPage
      : partnerWithUsDesktopButtonInAboutPage;

    await this.expectElementToBeVisible(partnerTab);
    await this.clickOnElementWithSelector(partnerTab);
    await this.expectElementToBeVisible(partnerWithUsButton);
    await expect(this.page.locator(partnerWithUsButton)).toHaveAttribute(
      'href',
      partnershipsFormInPortugueseUrl
    );
    await this.changeSiteLanguage('en');
  }

  /**
   * Selects the Partner tab on the About page and clicks the "Learn More"
   * button to navigate to the Partnerships page.
   */
  async clickPartnerLearnMoreButtonInAboutPage(): Promise<void> {
    const partnerTab = this.isViewportAtMobileWidth()
      ? partnerMobileTabInAboutPage
      : partnerDesktopTabInAboutPage;
    const partnerLearnMoreButton = this.isViewportAtMobileWidth()
      ? partnerLearnMoreMobileButtonInAboutPage
      : partnerLearnMoreDesktopButtonInAboutPage;

    await this.expectElementToBeVisible(partnerTab);
    await this.clickOnElementWithSelector(partnerTab);
    await this.expectElementToBeVisible(partnerLearnMoreButton);
    await this.clickOnElementWithSelector(partnerLearnMoreButton);
    await this.waitForPageToFullyLoad();
    await expect(this.page).toHaveURL(partnershipsUrl);
  }

  /**
   * Verifies that the "Partner with us" button at the top of the Partnerships page
   * links to the Partnerships form.
   */
  async clickPartnerWithUsButtonInPartnershipsPage(): Promise<void> {
    await this.expectElementToBeVisible(
      partnerWithUsButtonAtTheTopOfPartnershipsPage
    );
    await expect(
      this.page.locator(partnerWithUsButtonAtTheTopOfPartnershipsPage)
    ).toHaveAttribute('href', partnershipsFormUrl);
  }

  /**
   * Changes the site language to the given language and verifies that the
   * "Partner with us" button at the bottom of the Partnerships page links
   * to the translated Partnerships form.
   *
   * @param {string} langCode - Language code (e.g. 'pt-br').
   */
  async clickPartnerWithUsButtonInPartnershipsPageInGivenLanguage(
    langCode: string
  ): Promise<void> {
    await this.changeSiteLanguage(langCode);
    await this.expectElementToBeVisible(
      partnerWithUsButtonAtTheBottomOfPartnershipsPage
    );
    await expect(
      this.page.locator(partnerWithUsButtonAtTheBottomOfPartnershipsPage)
    ).toHaveAttribute('href', partnershipsFormInPortugueseUrl);
    await this.changeSiteLanguage('en');
  }

  /**
   * Function to navigate to the Robots.txt page.
   */
  async navigateToRobotsTxt(): Promise<void> {
    await this.goto(robotsTxtUrl, false);
  }

  /**
   * Function to navigate to the Sitemap XML page.
   */
  async navigateToSitemapXml(): Promise<void> {
    await this.goto(sitemapXmlUrl, false);
  }

  /**
   * Function to navigate to the Donate page.
   */
  async navigateToDonatePage(): Promise<void> {
    await this.goto(donateUrl);
  }

  /**
   * Function to navigate to the Partnerships page.
   */
  async navigateToPartnershipsPage(): Promise<void> {
    await this.goto(partnershipsUrl);
  }

  /**
   * Function to navigate to the Teachers page.
   */
  async navigateToTeachersPage(): Promise<void> {
    await this.goto(teachersUrl);
  }

  /**
   * Function to navigate to the Parents page.
   */
  async navigateToParentsPage(): Promise<void> {
    await this.goto(parentsUrl);
  }

  /**
   * Verifies that the current page returns an HTTP 200 status code via a fetch request.
   */
  async verifyCurrentPageStatus200(): Promise<void> {
    const url = this.page.url();
    if (!url) {
      throw new Error('Cannot verify status: current page URL is empty.');
    }

    const status: number | null = await this.page.evaluate(
      async (u: string) => {
        try {
          const res = await fetch(u, {
            method: 'GET',
            credentials: 'same-origin',
          });
          return res.status;
        } catch {
          return null;
        }
      },
      url
    );

    if (status !== 200) {
      throw new Error(`Expected ${url} to return HTTP 200 but got ${status}`);
    }
  }

  /**
   * Verifies that sitemap.xml contains valid XML URL entries.
   */
  async verifySitemapXmlContent(): Promise<void> {
    const content = await this.page.content();
    if (!content.includes(sitemapXmlLocTag)) {
      throw new Error(
        `Expected sitemap.xml to contain "${sitemapXmlLocTag}" URL entries, but none were found.`
      );
    }
  }

  /**
   * Function to verify SEO metadata on the current page.
   */
  async verifySEOMetadata(
    expected: {
      title?: string;
      ogTitle?: string;
      description?: string;
      ogDescription?: string;
      applicationName?: string;
    } = {}
  ): Promise<void> {
    await this.page.waitForSelector('head title', {state: 'attached'});
    await this.page.waitForSelector(metaOgTitleSelector, {state: 'attached'});

    if (expected.title !== undefined) {
      const title = (await this.page.title()).trim();
      if (title !== expected.title) {
        throw new Error(
          `<title> mismatch. Expected: "${expected.title}", Found: "${title}"`
        );
      }
    }

    if (expected.ogTitle !== undefined) {
      const ogTitle = await this.page
        .locator(metaOgTitleSelector)
        .getAttribute('content');
      if (ogTitle !== expected.ogTitle) {
        throw new Error(
          `meta property='og:title' mismatch. Expected: "${expected.ogTitle}", Found: "${ogTitle}"`
        );
      }
    }

    if (expected.description !== undefined) {
      const description = await this.page
        .locator(metaDescriptionSelector)
        .first()
        .getAttribute('content');
      if (description !== expected.description) {
        throw new Error(
          `meta description mismatch (name/itemprop). Expected: "${expected.description}", Found: "${description}"`
        );
      }
    }

    if (expected.ogDescription !== undefined) {
      const ogDescription = await this.page
        .locator(metaOgDescriptionSelector)
        .getAttribute('content');
      if (ogDescription !== expected.ogDescription) {
        throw new Error(
          `meta property='og:description' mismatch. Expected: "${expected.ogDescription}", Found: "${ogDescription}"`
        );
      }
    }

    if (expected.applicationName !== undefined) {
      const appName = await this.page
        .locator(metaApplicationNameSelector)
        .getAttribute('content');
      if (appName !== expected.applicationName) {
        throw new Error(
          `meta name='application-name' mismatch. Expected: "${expected.applicationName}", Found: "${appName}"`
        );
      }
    }
  }

  /**
   * Selects and plays a chapter from a story page.
   * @param {string} chapterName - The name of the chapter to play.
   */
  async selectAndPlayChapter(chapterName: string): Promise<void> {
    await this.playChapterFromStory(chapterName);
  }

  /**
   * Checks if the sign-up button is present on the page.
   */
  async expectSignUpButtonToBePresent(): Promise<void> {
    await this.waitForStaticAssetsToLoad();
    await this.expectElementToBeVisible(signUpButton);
    showMessage('Sign-up button present.');
  }

  /**
   * Loads the next chapter from the exploration completion state.
   */
  async loadNextChapterFromLastState(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      return;
    }
    await this.page.waitForSelector(explorationCompletionToastMessage, {
      state: 'hidden',
    });

    await this.clickAndWaitForNavigation(nextLessonButton, true);

    await this.page.waitForSelector(nextLessonButton, {
      state: 'hidden',
    });
  }

  /**
   * Simulates pressing a keyboard shortcut.
   * @param {string} shortcut - The keyboard shortcut to press.
   */
  async simulateKeyboardShortcut(shortcut: string): Promise<void> {
    await this.page.keyboard.press(shortcut);
  }

  /**
   * Simulates pressing a keyboard shortcut and verifies that the expected element is focused.
   * @param {string} shortcut - The keyboard shortcut to press.
   */
  async verifyFocusAfterShortcut(shortcut: string): Promise<void> {
    await this.waitForPageToFullyLoad();
    await this.simulateKeyboardShortcut(shortcut);

    let selector = '';
    switch (shortcut) {
      case 's':
        selector = mainContentSelector;
        break;
      case 'j':
        selector = `${nextCardArrowButton}, ${nextCardButton}`;
        break;
      case 'k':
        selector = previousCardButton;
        break;
      default:
        throw new Error(`Unsupported shortcut: ${shortcut}`);
    }

    await this.page.waitForFunction(
      (sel: string) => {
        return Boolean(document.activeElement?.matches(sel));
      },
      selector,
      {timeout: 5000}
    );

    // Remove focus from the focused element.
    await this.page.evaluate(() => {
      (document.activeElement as HTMLElement)?.blur();
    });
  }

  /**
   * Function to click the Contact Us button in the Get Involved Menu
   * on navbar and check if it opens the Contact page.
   */
  async clickContactUsButtonInGetInvolvedMenuOnNavbar(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.openMobileSidebar();
      await this.clickOnElementWithSelector(
        mobileSidebarExpandGetInvolvedMenuButton
      );
      await this.expectElementToBeVisible(
        mobileSidebarGetInvolvedMenuContactUsButton
      );
      await this.clickButtonToNavigateToNewPage(
        mobileSidebarGetInvolvedMenuContactUsButton,
        contactUrl
      );
    } else {
      await this.expectElementToBeVisible(navbarGetInvolvedTab);
      await this.clickOnElementWithSelector(navbarGetInvolvedTab);
      await this.clickButtonToNavigateToNewPage(
        navbarGetInvolvedTabContactUsButton,
        contactUrl
      );
    }
  }

  /**
   * Checks if the subheading in the contact us page matches the expected text.
   * @param {string} subheading - The expected subheading text.
   */
  async verifyContactUsSubHeading(subheading: string): Promise<void> {
    await this.expectElementToBeVisible(contactUsSubheadingSelector);
    const actualSubheading = await this.page
      .locator(contactUsSubheadingSelector)
      .textContent();
    const trimmedSubheading = actualSubheading ? actualSubheading.trim() : '';

    if (trimmedSubheading !== subheading) {
      throw new Error(
        `Expected subheading to be "${subheading}", but found "${trimmedSubheading}"`
      );
    }
  }

  /**
   * Checks if content card with given heading exists in contact us page.
   * @param {string} heading - The heading to check for in content cards.
   */
  async expectContactUsPageToContainContentCardWithHeading(
    heading: string
  ): Promise<void> {
    const headings = await this.page
      .locator(contactUsContentCardHeadingSelector)
      .allTextContents();
    const trimmedHeadings = headings.map(h => h.trim());

    if (trimmedHeadings.includes(heading)) {
      showMessage(`Heading "${heading}" is present.`);
    } else {
      throw new Error(
        `Heading "${heading}" is not present. Headings present: ${trimmedHeadings.join(', ')}`
      );
    }
  }

  /**
   * Checks if content cards with given headings exist in contact us page.
   * @param {string[]} headings - The headings to check for in content cards.
   */
  async expectContactUsPageToContainContentCardsWithHeading(
    headings: string[]
  ): Promise<void> {
    for (const heading of headings) {
      await this.expectContactUsPageToContainContentCardWithHeading(heading);
    }
  }

  /**
   * Function to navigate to the Contact Us page.
   */
  async navigateToContactUsPage(): Promise<void> {
    await this.goto(contactUrl);
  }

  /**
   * Clicks the "DONATE TODAY" button on the Contact Us page and checks that
   * it navigates to the donate URL.
   *
   * Note: The donate page contains an external DonorBox iframe that keeps
   * network connections open, so we wait only for the 'load' event.
   */
  async clickDonateTodayButtonInContactUsPage(): Promise<void> {
    await this.clickAndWaitForNavigation('DONATE TODAY', false, 60000, 'load');
    await this.expectPageURLToContain(donateUrl);
  }

  /**
   * Clicks the "BECOME A PARTNER" button on the Contact Us page and checks that
   * it navigates to the correct URL.
   */
  async clickBecomeAPartnerButtonInContactUsPage(): Promise<void> {
    await this.clickButtonToNavigateToNewPage(
      'BECOME A PARTNER',
      partnershipsUrl,
      false
    );
  }

  /**
   * Clicks the "BECOME A VOLUNTEER" button on the Contact Us page and checks that
   * it navigates to the correct URL.
   */
  async clickVolunteerButtonInContactUsPage(): Promise<void> {
    await this.clickButtonToNavigateToNewPage(
      'BECOME A VOLUNTEER',
      volunteerUrl,
      false
    );
  }

  /**
   * Checks the admin email link in the Contact Us page and verifies
   * that it contains the correct mail URL.
   */
  async verifyAdminEmailLinkInContactUsPage(): Promise<void> {
    await this.openExternalLinkBySelectorAndText(
      emailLinkSelector,
      'admin@oppia.org',
      'https://mail.google.com/mail/?view=cm&fs=1&to=admin@oppia.org'
    );
  }

  /**
   * Checks the second press email link in the Contact Us page and verifies
   * that it contains the correct mail URL.
   */
  async verifyPressEmailLinkInContactUsPage(): Promise<void> {
    await this.openExternalLinkBySelectorAndText(
      emailLinkSelector,
      'press@oppia.org',
      'https://mail.google.com/mail/?view=cm&fs=1&to=press@oppia.org'
    );
  }

  /**
   * Navigates to the Volunteer page.
   */
  async navigateToVolunteerPage(): Promise<void> {
    await this.goto(volunteerUrl);
  }

  /**
   * Clicks the Volunteer button in the Get Involved menu on the navbar (or the
   * mobile sidebar) and checks that it opens the Volunteer page.
   */
  async clickVolunteerButtonInGetInvolvedMenuOnNavbar(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileNavbarButtonSelector);
      await this.openMobileSidebar();
      await this.clickOnElementWithSelector(
        mobileSidebarExpandGetInvolvedMenuButton
      );
      await this.clickButtonToNavigateToNewPage(
        mobileSidebarGetInvolvedMenuVolunteerButton,
        volunteerUrl
      );
    } else {
      await this.expectElementToBeVisible(navbarGetInvolvedTab);
      await this.clickOnElementWithSelector(navbarGetInvolvedTab);
      await this.clickButtonToNavigateToNewPage(
        navbarGetInvolvedTabVolunteerButton,
        volunteerUrl
      );
    }
  }

  /**
   * Checks that one of the headings on the Volunteer page contains the given
   * text.
   * @param {string} heading - The expected heading text.
   */
  async expectVolunteerPageHeadingToContain(heading: string): Promise<void> {
    await this.expectAnyElementWithSelectorToHaveTextContent(
      volunteerPageHeadingSelector,
      heading
    );
  }

  /**
   * Checks that the volunteer expectations tabs can be toggled through the tab
   * labels in desktop and through the arrow buttons in mobile.
   */
  async expectVolunteerExpectationsTabsToBeFunctionalInVolunteerPage(): Promise<void> {
    await this.expectElementToBeVisible(tabsSectionInVolunteerPage);

    const tabLabels = this.page.locator(tabsLabelsInVolunteerPage);
    const expectedFirstTabHeading = 'Outreach volunteer expectations';
    const expectedSecondTabHeading = 'Software volunteer expectations';

    await this.expectElementContentToContain(
      tabsFirstVolunteerExpectationsInVolunteerPage,
      expectedFirstTabHeading
    );

    // Toggle to the next tab.
    if (!this.isViewportAtMobileWidth()) {
      await tabLabels.nth(1).click();
    } else {
      await this.clickOnElementWithSelector(tabsNextButtonInVolunteerPage);
    }

    await this.expectElementContentToContain(
      tabsSecondVolunteerExpectationsInVolunteerPage,
      expectedSecondTabHeading
    );

    // Toggle to the previous tab.
    if (!this.isViewportAtMobileWidth()) {
      await tabLabels.nth(0).click();
    } else {
      await this.clickOnElementWithSelector(tabsPreviousButtonInVolunteerPage);
    }

    await this.expectElementContentToContain(
      tabsFirstVolunteerExpectationsInVolunteerPage,
      expectedFirstTabHeading
    );
  }

  /**
   * Clicks the Explore Volunteer Openings button at the top of the Volunteer
   * page and checks that it opens the Oppia Idealist page.
   */
  async clickExploreVolunteerOpeningsButtonAtTheTopOfVolunteerPage(): Promise<void> {
    await this.clickLinkButtonToNewTab(
      exploreVolunteerOpeningsButtonAtTheTopOfVolunteerPage,
      'Explore Volunteer Openings at the top of the Volunteer page',
      volunteerIdealistPageUrl,
      'Oppia Idealist page'
    );
  }

  /**
   * Clicks the Explore Volunteer Openings button at the bottom of the Volunteer
   * page and checks that it opens the Oppia Idealist page.
   */
  async clickExploreVolunteerOpeningsButtonAtTheBottomOfVolunteerPage(): Promise<void> {
    await this.clickLinkButtonToNewTab(
      exploreVolunteerOpeningsButtonAtTheBottomOfVolunteerPage,
      'Explore Volunteer Openings at the bottom of the Volunteer page',
      volunteerIdealistPageUrl,
      'Oppia Idealist page'
    );
  }
}

export const LoggedOutUserFactory = (page: Page): LoggedOutUser => {
  return new LoggedOutUser(page);
};
