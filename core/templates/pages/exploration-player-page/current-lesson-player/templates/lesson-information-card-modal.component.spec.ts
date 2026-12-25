// Copyright 2022 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for lesson information card modal component.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {NO_ERRORS_SCHEMA, Pipe, PipeTransform} from '@angular/core';
import {EventEmitter} from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  waitForAsync,
  fakeAsync,
  tick,
} from '@angular/core/testing';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {TranslateService} from '@ngx-translate/core';
import {MockTranslateService} from '../../../../components/forms/schema-based-editors/integration-tests/schema-based-editors.integration.spec';
import {
  ExplorationRatings,
  TranslatableExplorationMetadataField,
} from '../../../../domain/summary/learner-exploration-summary.model';
import {UrlService} from '../../../../services/contextual/url.service';
import {UserService} from '../../../../services/user.service';
import {WindowRef} from '../../../../services/contextual/window-ref.service';
import {I18nLanguageCodeService} from '../../../../services/i18n-language-code.service';
import {MockTranslatePipe} from '../../../../tests/unit-test-utils';
import {ExplorationEngineService} from '../../services/exploration-engine.service';
import {PlayerTranscriptService} from '../../services/player-transcript.service';
import {LessonInformationCardModalComponent} from './lesson-information-card-modal.component';
import {SignInEventService} from 'services/sign-in-event.service';
import {LocalStorageService} from '../../../../services/local-storage.service';
import {DateTimeFormatService} from '../../../../services/date-time-format.service';
import {ProgressUrlService} from '../../services/progress-url.service';
import {UrlInterpolationService} from '../../../../domain/utilities/url-interpolation.service';
import {RatingComputationService} from '../../../../components/ratings/rating-computation/rating-computation.service';
import {CheckpointCelebrationUtilityService} from '../../services/checkpoint-celebration-utility.service';
import {PlayerPositionService} from '../../services/player-position.service';
import {StateCard} from '../../../../domain/state_card/state-card.model';
import {State} from '../../../../domain/state/state.model';
import {ExplorationModeService} from '../../services/exploration-mode.service';
import {FocusManagerService} from '../../../../services/stateful/focus-manager.service';
import {FeedbackModalType} from 'domain/feedback/feedback.model';
import {FeedbackModalComponent} from 'base-components/feedback-modal.component';
import {MatBottomSheet} from '@angular/material/bottom-sheet';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';

@Pipe({name: 'truncateAndCapitalize'})
class MockTruncateAndCapitalizePipe implements PipeTransform {
  transform(value: string, params: Object | undefined): string {
    return value;
  }
}

@Pipe({name: 'summarizeNonnegativeNumber'})
export class MockSummarizeNonnegativeNumberPipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

@Pipe({name: 'limitTo'})
export class MockLimitToPipe implements PipeTransform {
  transform(value: string): string {
    return value;
  }
}

class MockCheckpointCelebrationUtilityService {
  private isOnCheckpointedState: boolean = false;

  getCheckpointMessage(
    completedCheckpointCount: number,
    totalCheckpointCount: number
  ): string {
    return (
      'checkpoint ' + completedCheckpointCount + '/' + totalCheckpointCount
    );
  }

  getIsOnCheckpointedState(): boolean {
    return this.isOnCheckpointedState;
  }
}
class MockPlayerPositionService {
  onActiveCardChanged = new EventEmitter<void>();

  private displayedCardIndex: number = 0;

  setDisplayedCardIndex(index: number) {
    this.displayedCardIndex = index;
    this.onActiveCardChanged.emit();
  }

  getDisplayedCardIndex(): number {
    return this.displayedCardIndex;
  }
}

class MockSignInEventService {
  onUserSignIn = new EventEmitter<void>();
}

class MockWindowRef {
  nativeWindow = {
    location: {
      pathname: '/learn/math',
      href: '',
      reload: () => {},
      toString: () => {
        return 'http://localhost:8181/?lang=es';
      },
    },
    localStorage: {
      last_uploaded_audio_lang: 'en',
      removeItem: (name: string) => {},
    },
    gtag: () => {},
    history: {
      pushState(data: object, title: string, url?: string | null) {},
    },
    document: {
      body: {
        style: {
          overflowY: 'auto',
        },
      },
    },
  };
}

class MockPlatformFeatureService {
  status = {
    WebFeedbackModalEnabled: {
      isEnabled: false,
    },
  };
}

class MockMatBottomSheet {
  open = jasmine.createSpy('open').and.returnValue({});
}

class MockNgbModal {
  open = jasmine.createSpy('open').and.returnValue({
    componentInstance: {} as {feedbackModalType?: FeedbackModalType},
  });
}

describe('Lesson Information card modal component', () => {
  let fixture: ComponentFixture<LessonInformationCardModalComponent>;
  let componentInstance: LessonInformationCardModalComponent;
  let mockWindowRef: MockWindowRef;
  let i18nLanguageCodeService: I18nLanguageCodeService;
  let dateTimeFormatService: DateTimeFormatService;
  let ratingComputationService: RatingComputationService;
  let urlInterpolationService: UrlInterpolationService;
  let urlService: UrlService;
  let userService: UserService;
  let progressUrlService: ProgressUrlService;
  let localStorageService: LocalStorageService;
  let checkpointCelebrationUtilityService: CheckpointCelebrationUtilityService;
  let playerPositionService: PlayerPositionService;
  let ngbActiveModal: NgbActiveModal;
  let playerTranscriptService: PlayerTranscriptService;
  let explorationEngineService: ExplorationEngineService;
  let explorationModeService: ExplorationModeService;
  let focusManagerService: FocusManagerService;
  let mockPlatformFeatureService = new MockPlatformFeatureService();
  let bottomSheet: MockMatBottomSheet;
  let ngbModal: MockNgbModal;
  let windowDimensionsService: WindowDimensionsService;

  let expId = 'expId';
  let expTitle = 'Exploration Title';
  let expDesc = 'Exploration Objective';
  let expCategory = 'Exploration Category';
  let rating: ExplorationRatings;

  beforeEach(waitForAsync(() => {
    mockWindowRef = new MockWindowRef();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [
        LessonInformationCardModalComponent,
        MockTranslatePipe,
        MockTruncateAndCapitalizePipe,
        MockSummarizeNonnegativeNumberPipe,
        MockLimitToPipe,
      ],
      providers: [
        NgbActiveModal,
        PlayerTranscriptService,
        PlayerPositionService,
        ExplorationEngineService,
        DateTimeFormatService,
        RatingComputationService,
        UrlInterpolationService,
        {
          provide: CheckpointCelebrationUtilityService,
          useClass: MockCheckpointCelebrationUtilityService,
        },
        {
          provide: WindowRef,
          useValue: mockWindowRef,
        },
        {
          provide: PlayerPositionService,
          useClass: MockPlayerPositionService,
        },
        {
          provide: TranslateService,
          useClass: MockTranslateService,
        },
        {
          provide: SignInEventService,
          useClass: MockSignInEventService,
        },
        {
          provide: MatBottomSheet,
          useClass: MockMatBottomSheet,
        },
        {
          provide: NgbModal,
          useClass: MockNgbModal,
        },
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LessonInformationCardModalComponent);
    componentInstance = fixture.componentInstance;
    ngbActiveModal = TestBed.inject(NgbActiveModal);

    componentInstance.expInfo = {
      category: expCategory,
      community_owned: true,
      activity_type: '',
      last_updated_msec: 0,
      ratings: rating,
      id: expId,
      created_on_msec: 2,
      human_readable_contributors_summary: {
        'contributer 1': {
          num_commits: 2,
        },
        'contributer 2': {
          num_commits: 2,
        },
      },
      language_code: '',
      num_views: 100,
      objective: expDesc,
      status: 'private',
      tags: ['tag1', 'tag2'],
      thumbnail_bg_color: '#fff',
      thumbnail_icon_url: 'icon_url',
      title: expTitle,
    };

    i18nLanguageCodeService = TestBed.inject(I18nLanguageCodeService);
    dateTimeFormatService = TestBed.inject(DateTimeFormatService);
    ratingComputationService = TestBed.inject(RatingComputationService);
    urlInterpolationService = TestBed.inject(UrlInterpolationService);
    urlService = TestBed.inject(UrlService);
    userService = TestBed.inject(UserService);
    localStorageService = TestBed.inject(LocalStorageService);
    playerTranscriptService = TestBed.inject(PlayerTranscriptService);
    playerPositionService = TestBed.inject(PlayerPositionService);
    explorationEngineService = TestBed.inject(ExplorationEngineService);
    progressUrlService = TestBed.inject(ProgressUrlService);
    checkpointCelebrationUtilityService = TestBed.inject(
      CheckpointCelebrationUtilityService
    );
    explorationModeService = TestBed.inject(ExplorationModeService);
    focusManagerService = TestBed.inject(FocusManagerService);
    bottomSheet = TestBed.inject(
      MatBottomSheet
    ) as unknown as MockMatBottomSheet;
    ngbModal = TestBed.inject(NgbModal) as unknown as MockNgbModal;
    windowDimensionsService = TestBed.inject(WindowDimensionsService);

    spyOn(
      i18nLanguageCodeService,
      'isHackyTranslationAvailable'
    ).and.returnValues(true, false);
    spyOn(i18nLanguageCodeService, 'isCurrentLanguageEnglish').and.returnValues(
      false,
      true
    );
  });

  it('should initialize the component', () => {
    spyOn(ratingComputationService, 'computeAverageRating').and.returnValue(3);
    spyOn(componentInstance, 'getLastUpdatedString').and.returnValue('June 28');
    spyOn(componentInstance, 'getExplorationTagsSummary').and.callThrough();

    componentInstance.ngOnInit();

    expect(componentInstance.explorationId).toEqual(expId);
    expect(componentInstance.expTitle).toEqual(expTitle);
    expect(componentInstance.expDesc).toEqual(expDesc);
    expect(componentInstance.expCategory).toEqual(expCategory);
    expect(componentInstance.averageRating).toBe(3);
    expect(componentInstance.numViews).toBe(100);
    expect(componentInstance.lastUpdatedString).toBe('June 28');
    expect(componentInstance.explorationIsPrivate).toBe(true);
    expect(componentInstance.explorationTags).toEqual({
      tagsToShow: ['tag1', 'tag2'],
      tagsInTooltip: [],
    });
    expect(componentInstance.infoCardBackgroundCss).toEqual({
      'background-color': '#fff',
    });
    expect(componentInstance.infoCardBackgroundImageUrl).toEqual('icon_url');

    expect(componentInstance.expTitleTranslationKey).toEqual(
      'I18N_EXPLORATION_expId_TITLE'
    );
    expect(componentInstance.expDescTranslationKey).toEqual(
      'I18N_EXPLORATION_expId_DESCRIPTION'
    );

    // Translation is only displayed if the language is not English
    // and it's hacky translation is available.
    let hackyExpTitleTranslationIsDisplayed =
      componentInstance.isHackyExpTitleTranslationDisplayed();
    expect(hackyExpTitleTranslationIsDisplayed).toBe(true);
    let hackyExpDescTranslationIsDisplayed =
      componentInstance.isHackyExpDescTranslationDisplayed();
    expect(hackyExpDescTranslationIsDisplayed).toBe(false);
  });

  it('should not display hacky translation when metadata field is translated by backend', () => {
    componentInstance.expInfo.translated_metadata_fields = [
      TranslatableExplorationMetadataField.TITLE,
      TranslatableExplorationMetadataField.OBJECTIVE,
    ];
    expect(componentInstance.isHackyExpTitleTranslationDisplayed()).toBe(false);
    expect(componentInstance.isHackyExpDescTranslationDisplayed()).toBe(false);
  });

  it("should determine if exploration isn't private upon initialization", () => {
    componentInstance.expInfo.status = 'public';

    componentInstance.ngOnInit();

    expect(componentInstance.explorationIsPrivate).toBe(false);
  });

  it('should throw error if unique url id is null', fakeAsync(() => {
    spyOn(userService, 'getLoginUrlAsync').and.returnValue(
      Promise.resolve('https://oppia.org/login')
    );
    componentInstance.loggedOutProgressUniqueUrlId = null;
    expect(() => {
      componentInstance.onLoginButtonClicked();
      tick();
    }).toThrowError();
  }));

  it('should generate checkpoint status array upon initialization', () => {
    componentInstance.checkpointCount = 3;
    componentInstance.completedCheckpointsCount = 1;

    componentInstance.ngOnInit();

    expect(componentInstance.checkpointStatusArray).toEqual([
      'completed',
      'in-progress',
      'incomplete',
    ]);

    componentInstance.checkpointCount = 1;
    componentInstance.completedCheckpointsCount = 0;

    componentInstance.ngOnInit();

    expect(componentInstance.checkpointStatusArray).toEqual(['in-progress']);

    componentInstance.checkpointCount = 3;
    componentInstance.completedCheckpointsCount = 3;

    componentInstance.ngOnInit();

    expect(componentInstance.checkpointStatusArray).toEqual([
      'completed',
      'completed',
      'completed',
    ]);
  });

  it('should get completed progress-bar width', () => {
    componentInstance.checkpointCount = 3;
    componentInstance.completedCheckpointsCount = 0;

    expect(componentInstance.getCompletedProgressBarWidth()).toEqual(0);

    componentInstance.completedCheckpointsCount = 1;

    expect(componentInstance.getCompletedProgressBarWidth()).toEqual(25);

    componentInstance.completedCheckpointsCount = 2;

    expect(componentInstance.getCompletedProgressBarWidth()).toEqual(75);
  });

  it(
    'should correctly set logged-out progress learner URL ' +
      'when unique progress URL ID exists',
    fakeAsync(() => {
      spyOn(explorationModeService, 'isInStoryChapterMode').and.returnValue(
        true
      );
      spyOn(urlService, 'getTopicUrlFragmentFromLearnerUrl').and.returnValue(
        ''
      );
      spyOn(
        urlService,
        'getClassroomUrlFragmentFromLearnerUrl'
      ).and.returnValue('');
      spyOn(urlService, 'getOrigin').and.returnValue('https://oppia.org');
      spyOn(urlService, 'getStoryUrlFragmentFromLearnerUrl').and.returnValue(
        ''
      );
      spyOn(progressUrlService, 'getUniqueProgressUrlId').and.returnValue(
        'abcdef'
      );

      componentInstance.ngOnInit();

      expect(componentInstance.loggedOutProgressUniqueUrl).toEqual(
        'https://oppia.org/progress/abcdef'
      );
    })
  );

  it('should fetch checkpoint message if on checkpointed state', () => {
    const getIsOnCheckpointedState = spyOn(
      checkpointCelebrationUtilityService,
      'getIsOnCheckpointedState'
    ).and.returnValue(false);
    spyOn(
      checkpointCelebrationUtilityService,
      'getCheckpointMessage'
    ).and.returnValue('checkpoint message');

    componentInstance.ngOnInit();

    expect(getIsOnCheckpointedState).toHaveBeenCalled();
    expect(
      checkpointCelebrationUtilityService.getCheckpointMessage
    ).not.toHaveBeenCalled();
    expect(
      componentInstance.translatedCongratulatoryCheckpointMessage
    ).toBeUndefined();

    getIsOnCheckpointedState.and.returnValue(true);

    componentInstance.ngOnInit();

    expect(
      checkpointCelebrationUtilityService.getCheckpointMessage
    ).toHaveBeenCalled();
    expect(componentInstance.translatedCongratulatoryCheckpointMessage).toEqual(
      'checkpoint message'
    );
  });

  it('should get image url correctly', () => {
    let imageUrl = 'image_url';
    spyOn(urlInterpolationService, 'getStaticImageUrl').and.returnValue(
      'interpolated_url'
    );

    expect(componentInstance.getStaticImageUrl(imageUrl)).toEqual(
      'interpolated_url'
    );
    expect(urlInterpolationService.getStaticImageUrl).toHaveBeenCalledWith(
      imageUrl
    );
  });

  it('should determine if current language is RTL', () => {
    const isLanguageRTLSpy = spyOn(
      i18nLanguageCodeService,
      'isCurrentLanguageRTL'
    ).and.returnValue(true);

    expect(componentInstance.isLanguageRTL()).toBe(true);

    isLanguageRTLSpy.and.returnValue(false);

    expect(componentInstance.isLanguageRTL()).toBe(false);
  });

  it('should get exploration tags summary', () => {
    let arrayOfTags = ['tag1', 'tag2'];

    expect(
      componentInstance.getExplorationTagsSummary(['tag1', 'tag2'])
    ).toEqual({
      tagsToShow: arrayOfTags,
      tagsInTooltip: [],
    });

    arrayOfTags = [
      'this is a long tag.',
      'this is also a long tag',
      'this takes the tags length past 45 characters',
    ];

    expect(componentInstance.getExplorationTagsSummary(arrayOfTags)).toEqual({
      tagsToShow: [arrayOfTags[0], arrayOfTags[1]],
      tagsInTooltip: [arrayOfTags[2]],
    });
  });

  it('should get updated string', () => {
    let dateTimeString = 'datetime_string';
    spyOn(
      dateTimeFormatService,
      'getLocaleAbbreviatedDatetimeString'
    ).and.returnValue(dateTimeString);

    expect(componentInstance.getLastUpdatedString(12)).toEqual(dateTimeString);
  });

  it('should save logged-out learner progress correctly', fakeAsync(() => {
    spyOn(progressUrlService, 'setUniqueProgressUrlId').and.returnValue(
      Promise.resolve()
    );
    spyOn(progressUrlService, 'getUniqueProgressUrlId').and.returnValue(
      'abcdef'
    );
    spyOn(urlService, 'getOrigin').and.returnValue('https://oppia.org');

    componentInstance.saveLoggedOutProgress();
    tick(100);

    expect(componentInstance.loggedOutProgressUniqueUrl).toEqual(
      'https://oppia.org/progress/abcdef'
    );
    expect(componentInstance.loggedOutProgressUniqueUrlId).toEqual('abcdef');
  }));

  it('should store unique progress URL ID when login button is clicked', fakeAsync(() => {
    spyOn(userService, 'getLoginUrlAsync').and.returnValue(
      Promise.resolve('https://oppia.org/login')
    );
    spyOn(localStorageService, 'updateUniqueProgressIdOfLoggedOutLearner');
    componentInstance.loggedOutProgressUniqueUrlId = 'abcdef';

    expect(mockWindowRef.nativeWindow.location.href).toEqual('');

    componentInstance.onLoginButtonClicked();
    tick(100);

    expect(
      localStorageService.updateUniqueProgressIdOfLoggedOutLearner
    ).toHaveBeenCalledWith('abcdef');
    expect(mockWindowRef.nativeWindow.location.href).toEqual(
      'https://oppia.org/login'
    );
  }));

  it('should correctly close save progress menu', () => {
    componentInstance.saveProgressMenuIsShown = true;

    componentInstance.closeSaveProgressMenu();

    expect(componentInstance.saveProgressMenuIsShown).toBe(false);
  });

  it('should move focus into the save progress menu when it opens', () => {
    spyOn(focusManagerService, 'setFocus');
    componentInstance.loggedOutProgressUniqueUrlId = 'abcdef';

    componentInstance.saveLoggedOutProgress();

    expect(focusManagerService.setFocus).toHaveBeenCalledWith(
      'saveProgressMenuOpened'
    );
  });

  it('should return focus to the save progress button when the menu closes', () => {
    spyOn(focusManagerService, 'setFocus');
    componentInstance.saveProgressMenuIsShown = true;

    componentInstance.closeSaveProgressMenu();

    expect(focusManagerService.setFocus).toHaveBeenCalledWith(
      'saveProgressButton'
    );
  });

  // Renders the real template. The mock data is not valid input for the
  // static image URL lookup, and the translation spies set up above return
  // different values on each call, which Angular reports as an error when it
  // re-checks the template. So these helpers get fixed values here.
  const renderTemplate = (): void => {
    spyOn(urlInterpolationService, 'getStaticImageUrl').and.returnValue(
      '/assets/images/dummy_icon.svg'
    );
    spyOn(
      componentInstance,
      'isHackyExpTitleTranslationDisplayed'
    ).and.returnValue(false);
    spyOn(
      componentInstance,
      'isHackyExpDescTranslationDisplayed'
    ).and.returnValue(false);
    fixture.detectChanges();
  };

  describe('when the save progress menu is open', () => {
    let saveProgressMenu: HTMLElement;
    let createAccountButton: HTMLElement;
    let signInButton: HTMLElement;
    let closeButton: HTMLElement;

    beforeEach(() => {
      componentInstance.userIsLoggedIn = false;
      componentInstance.checkpointCount = 3;
      componentInstance.completedCheckpointsCount = 2;
      componentInstance.saveProgressMenuIsShown = true;
      renderTemplate();

      saveProgressMenu = fixture.nativeElement.querySelector(
        '.save-progress-menu'
      );
      createAccountButton = saveProgressMenu.querySelector(
        '.create-account-btn'
      ) as HTMLElement;
      signInButton = saveProgressMenu.querySelector(
        '.sign-in-link'
      ) as HTMLElement;
      closeButton = saveProgressMenu.querySelector(
        '.save-progress-close-button'
      ) as HTMLElement;
    });

    const pressTab = (
      target: HTMLElement,
      shiftKeyIsPressed: boolean = false
    ): KeyboardEvent => {
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey: shiftKeyIsPressed,
        bubbles: true,
        cancelable: true,
      });
      target.dispatchEvent(event);
      return event;
    };

    it('should render Sign In as a keyboard-focusable button', () => {
      expect(signInButton.tagName).toBe('BUTTON');
      expect(signInButton.getAttribute('type')).toBe('button');
      expect(signInButton.tabIndex).toBe(0);
    });

    it('should start the login flow once when Sign In is activated', () => {
      spyOn(componentInstance, 'onLoginButtonClicked');

      signInButton.click();

      expect(componentInstance.onLoginButtonClicked).toHaveBeenCalledTimes(1);
    });

    it('should mark the menu as a modal dialog named by its heading', () => {
      const heading = saveProgressMenu.querySelector('h3') as HTMLElement;

      expect(saveProgressMenu.getAttribute('role')).toBe('dialog');
      expect(saveProgressMenu.getAttribute('aria-modal')).toBe('true');
      expect(saveProgressMenu.getAttribute('aria-labelledby')).toBe(heading.id);
    });

    it('should move focus from the last element to the first on Tab', () => {
      closeButton.focus();
      const outsideKeydownListener = jasmine.createSpy('outsideListener');
      fixture.nativeElement.addEventListener('keydown', outsideKeydownListener);

      const event = pressTab(closeButton);

      expect(document.activeElement).toBe(createAccountButton);
      expect(event.defaultPrevented).toBe(true);
      expect(outsideKeydownListener).not.toHaveBeenCalled();
    });

    it('should move focus from the first element to the last on Shift+Tab', () => {
      createAccountButton.focus();

      const event = pressTab(createAccountButton, true);

      expect(document.activeElement).toBe(closeButton);
      expect(event.defaultPrevented).toBe(true);
    });

    it('should let Tab move normally between elements inside the menu', () => {
      createAccountButton.focus();

      const event = pressTab(createAccountButton);

      expect(document.activeElement).toBe(createAccountButton);
      expect(event.defaultPrevented).toBe(false);
    });

    it('should let Shift+Tab move normally from a middle element', () => {
      signInButton.focus();

      const event = pressTab(signInButton, true);

      expect(event.defaultPrevented).toBe(false);
    });

    it('should ignore keys other than Tab', () => {
      closeButton.focus();
      const event = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      });

      closeButton.dispatchEvent(event);

      expect(document.activeElement).toBe(closeButton);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  it('should not call saveLoggedOutProgress from a keydown on the Save Progress button', () => {
    componentInstance.userIsLoggedIn = false;
    componentInstance.checkpointCount = 3;
    componentInstance.completedCheckpointsCount = 2;
    renderTemplate();
    spyOn(componentInstance, 'saveLoggedOutProgress');
    const saveProgressButton =
      fixture.nativeElement.querySelector('.save-progress-btn');

    // Native buttons turn Enter into a click event, so a separate Enter
    // handler would run saveLoggedOutProgress twice.
    saveProgressButton.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})
    );
    saveProgressButton.click();

    expect(componentInstance.saveLoggedOutProgress).toHaveBeenCalledTimes(1);
  });

  it('should return 0% when no checkpoints are completed', () => {
    componentInstance.completedCheckpointsCount = 0;
    componentInstance.checkpointCount = 5;

    expect(componentInstance.getProgressPercentage()).toEqual('0');
  });

  it('should return 100% when all checkpoints are completed', () => {
    componentInstance.completedCheckpointsCount = 5;
    componentInstance.checkpointCount = 5;

    expect(componentInstance.getProgressPercentage()).toEqual('100');
  });

  it('should return the correct percentage for 25% progress', () => {
    componentInstance.completedCheckpointsCount = 1;
    componentInstance.checkpointCount = 4;

    expect(componentInstance.getProgressPercentage()).toEqual('25');
  });

  it('should round down to the nearest whole number', () => {
    componentInstance.completedCheckpointsCount = 2;
    componentInstance.checkpointCount = 7;

    expect(componentInstance.getProgressPercentage()).toEqual('28');
  });

  it('should get checkpoints card indexes', () => {
    const numCards = 5;
    spyOn(playerTranscriptService, 'getNumCards').and.returnValue(numCards);

    let cards: StateCard[] = [];
    for (let i = 0; i < numCards; i++) {
      const cardSpy = jasmine.createSpyObj<StateCard>('StateCard', [
        'getStateName',
      ]);

      (cardSpy.getStateName as jasmine.Spy).and.returnValue(String(i));

      cards.push(cardSpy);
    }

    spyOn(playerTranscriptService, 'getCard').and.callFake((index: number) => {
      return cards[index];
    });

    spyOn(explorationEngineService, 'getStateFromStateName').and.callFake(
      (stateName: string) => {
        return {cardIsCheckpoint: parseInt(stateName) % 2 === 0} as State;
      }
    );

    const result = componentInstance.getCheckpointCardIndexes();
    expect(result).toEqual([0, 2, 4]);
  });

  it('should be able to return to all checkpoints', () => {
    spyOn(playerPositionService, 'setDisplayedCardIndex').and.callThrough();
    spyOn(playerPositionService.onActiveCardChanged, 'emit');
    const closeSpy = spyOn(ngbActiveModal, 'close');

    componentInstance.checkpointCount = 4;
    componentInstance.completedCheckpointsCount = 4;

    componentInstance.ngOnInit();

    const checkpointsCardsIndexs = [1, 2, 5, 10];
    const getCheckpointCardIndexesSpy = spyOn(
      componentInstance,
      'getCheckpointCardIndexes'
    ).and.returnValue(checkpointsCardsIndexs);

    for (let i = 0; i < checkpointsCardsIndexs.length; i++) {
      const cardIndex = checkpointsCardsIndexs[i];
      componentInstance.returnToCheckpointIfCompleted(i);
      expect(getCheckpointCardIndexesSpy).toHaveBeenCalled();
      expect(playerPositionService.setDisplayedCardIndex).toHaveBeenCalledWith(
        cardIndex
      );
      expect(playerPositionService.onActiveCardChanged.emit).toHaveBeenCalled();
      expect(playerPositionService.getDisplayedCardIndex()).toEqual(cardIndex);
      expect(closeSpy).toHaveBeenCalled();
    }
  });

  it('should be able to return to a checkpoint more than once', () => {
    const setDisplayedCardIndexSpy = spyOn(
      playerPositionService,
      'setDisplayedCardIndex'
    ).and.callThrough();
    const emitSpy = spyOn(playerPositionService.onActiveCardChanged, 'emit');
    const closeSpy = spyOn(ngbActiveModal, 'close');

    componentInstance.checkpointCount = 4;
    componentInstance.completedCheckpointsCount = 2;

    componentInstance.ngOnInit();

    const checkpointsCardIndexs = [1, 2, 5, 10];
    const getCheckpointCardIndexesSpy = spyOn(
      componentInstance,
      'getCheckpointCardIndexes'
    ).and.returnValue(checkpointsCardIndexs);

    const checkpointIndex = 1;

    componentInstance.returnToCheckpointIfCompleted(checkpointIndex);

    expect(getCheckpointCardIndexesSpy).toHaveBeenCalled();
    expect(setDisplayedCardIndexSpy).toHaveBeenCalledWith(
      checkpointsCardIndexs[checkpointIndex]
    );
    expect(emitSpy).toHaveBeenCalled();
    expect(playerPositionService.getDisplayedCardIndex()).toEqual(
      checkpointsCardIndexs[checkpointIndex]
    );
    expect(closeSpy).toHaveBeenCalled();

    componentInstance.returnToCheckpointIfCompleted(checkpointIndex);

    expect(getCheckpointCardIndexesSpy).toHaveBeenCalled();
    expect(playerPositionService.setDisplayedCardIndex).toHaveBeenCalledWith(
      checkpointsCardIndexs[checkpointIndex]
    );
    expect(playerPositionService.onActiveCardChanged.emit).toHaveBeenCalled();
    expect(playerPositionService.getDisplayedCardIndex()).toEqual(
      checkpointsCardIndexs[checkpointIndex]
    );
    expect(closeSpy).toHaveBeenCalled();
  });

  it('should log an error if there is no card index associated with the checkpoint', () => {
    spyOn(console, 'error');

    componentInstance.checkpointCount = 4;

    componentInstance.ngOnInit();

    const invalidCheckpointIndex = 5;

    componentInstance.returnToCheckpointIfCompleted(invalidCheckpointIndex);

    expect(console.error).toHaveBeenCalledWith(
      'No card index associated with this checkpoint.'
    );
  });

  it('should do nothing if the checkpoint is not completed yet', () => {
    const setDisplayedCardIndexSpy = spyOn(
      playerPositionService,
      'setDisplayedCardIndex'
    ).and.callThrough();
    const emitSpy = spyOn(playerPositionService.onActiveCardChanged, 'emit');
    const closeSpy = spyOn(ngbActiveModal, 'close');

    componentInstance.checkpointCount = 4;
    componentInstance.completedCheckpointsCount = 2;

    componentInstance.ngOnInit();

    const checkpointsCardIndexs = [1, 2, 5, 10];
    const getCheckpointCardIndexesSpy = spyOn(
      componentInstance,
      'getCheckpointCardIndexes'
    ).and.returnValue(checkpointsCardIndexs);

    componentInstance.ngOnInit();

    const incompleteCheckpointIndex = 3;

    componentInstance.returnToCheckpointIfCompleted(incompleteCheckpointIndex);
    expect(getCheckpointCardIndexesSpy).toHaveBeenCalled();

    expect(setDisplayedCardIndexSpy).not.toHaveBeenCalled();
    expect(emitSpy).not.toHaveBeenCalled();
    expect(closeSpy).not.toHaveBeenCalled();
  });

  it('should be able to return to checkpoint after raising no card index error', () => {
    const setDisplayedCardIndexSpy = spyOn(
      playerPositionService,
      'setDisplayedCardIndex'
    ).and.callThrough();
    const emitSpy = spyOn(playerPositionService.onActiveCardChanged, 'emit');
    const closeSpy = spyOn(ngbActiveModal, 'close');
    spyOn(console, 'error');

    componentInstance.checkpointCount = 4;
    componentInstance.completedCheckpointsCount = 2;

    componentInstance.ngOnInit();

    const checkpointsCardIndexs = [1, 2, 5, 10];
    const getCheckpointCardIndexesSpy = spyOn(
      componentInstance,
      'getCheckpointCardIndexes'
    ).and.returnValue(checkpointsCardIndexs);

    const invalidCheckpointIndex = 6;

    const validCheckpointIndex = 1;

    componentInstance.returnToCheckpointIfCompleted(invalidCheckpointIndex);

    expect(console.error).toHaveBeenCalledWith(
      'No card index associated with this checkpoint.'
    );

    componentInstance.returnToCheckpointIfCompleted(validCheckpointIndex);

    expect(getCheckpointCardIndexesSpy).toHaveBeenCalled();
    expect(setDisplayedCardIndexSpy).toHaveBeenCalledWith(
      checkpointsCardIndexs[validCheckpointIndex]
    );
    expect(emitSpy).toHaveBeenCalled();
    expect(playerPositionService.getDisplayedCardIndex()).toEqual(
      checkpointsCardIndexs[validCheckpointIndex]
    );
    expect(closeSpy).toHaveBeenCalled();
  });

  it('should be able to return to checkpoint after trying to click incomplete checkpoint', () => {
    const setDisplayedCardIndexSpy = spyOn(
      playerPositionService,
      'setDisplayedCardIndex'
    ).and.callThrough();
    const emitSpy = spyOn(playerPositionService.onActiveCardChanged, 'emit');
    const closeSpy = spyOn(ngbActiveModal, 'close');
    spyOn(console, 'error');

    componentInstance.checkpointCount = 4;
    componentInstance.completedCheckpointsCount = 2;

    componentInstance.ngOnInit();

    const checkpointsCardIndexs = [1, 2, 5, 10];
    const getCheckpointCardIndexesSpy = spyOn(
      componentInstance,
      'getCheckpointCardIndexes'
    ).and.returnValue(checkpointsCardIndexs);

    const incompleteCheckpointIndex = 3;

    const validCheckpointIndex = 1;

    componentInstance.returnToCheckpointIfCompleted(incompleteCheckpointIndex);

    expect(getCheckpointCardIndexesSpy).toHaveBeenCalled();

    expect(setDisplayedCardIndexSpy).not.toHaveBeenCalled();
    expect(emitSpy).not.toHaveBeenCalled();
    expect(closeSpy).not.toHaveBeenCalled();

    componentInstance.returnToCheckpointIfCompleted(validCheckpointIndex);

    expect(getCheckpointCardIndexesSpy).toHaveBeenCalled();
    expect(setDisplayedCardIndexSpy).toHaveBeenCalledWith(
      checkpointsCardIndexs[validCheckpointIndex]
    );
    expect(emitSpy).toHaveBeenCalled();
    expect(playerPositionService.getDisplayedCardIndex()).toEqual(
      checkpointsCardIndexs[validCheckpointIndex]
    );
    expect(closeSpy).toHaveBeenCalled();
  });

  it('should return true for WebFeedbackModalEnabled when feature is enabled', () => {
    mockPlatformFeatureService.status.WebFeedbackModalEnabled.isEnabled = true;
    const result = componentInstance.isWebFeedbackModalFeatureFlagEnabled();
    expect(result).toBe(true);
  });

  it('should open the report lesson issue bottom sheet on mobile screens', () => {
    spyOn(windowDimensionsService, 'getWidth').and.returnValue(768);

    componentInstance.showReportAnIssueModal();

    expect(bottomSheet.open).toHaveBeenCalledWith(FeedbackModalComponent, {
      data: {feedbackModalType: FeedbackModalType.LESSON_ISSUE},
    });
    expect(ngbModal.open).not.toHaveBeenCalled();
  });

  it('should open the report lesson issue modal on desktop screens', () => {
    spyOn(windowDimensionsService, 'getWidth').and.returnValue(1024);

    componentInstance.showReportAnIssueModal();

    expect(ngbModal.open).toHaveBeenCalledWith(FeedbackModalComponent, {
      backdrop: 'static',
    });
    expect(
      ngbModal.open.calls.mostRecent().returnValue.componentInstance
        .feedbackModalType
    ).toBe(FeedbackModalType.LESSON_ISSUE);
    expect(bottomSheet.open).not.toHaveBeenCalled();
  });

  it('should open the lesson feedback bottom sheet on mobile screens', () => {
    spyOn(windowDimensionsService, 'getWidth').and.returnValue(768);

    componentInstance.showSendLessonFeedbackModal();

    expect(bottomSheet.open).toHaveBeenCalledWith(FeedbackModalComponent, {
      data: {feedbackModalType: FeedbackModalType.LESSON_FEEDBACK},
    });
    expect(ngbModal.open).not.toHaveBeenCalled();
  });

  it('should open the lesson feedback modal on desktop screens', () => {
    spyOn(windowDimensionsService, 'getWidth').and.returnValue(1024);

    componentInstance.showSendLessonFeedbackModal();

    expect(ngbModal.open).toHaveBeenCalledWith(FeedbackModalComponent, {
      backdrop: 'static',
    });
    expect(
      ngbModal.open.calls.mostRecent().returnValue.componentInstance
        .feedbackModalType
    ).toBe(FeedbackModalType.LESSON_FEEDBACK);
    expect(bottomSheet.open).not.toHaveBeenCalled();
  });

  it('should detect whether the screen is mobile sized', () => {
    const getWidthSpy = spyOn(windowDimensionsService, 'getWidth');

    getWidthSpy.and.returnValue(768);
    expect(componentInstance.isMobileScreenSize()).toBe(true);

    getWidthSpy.and.returnValue(769);
    expect(componentInstance.isMobileScreenSize()).toBe(false);
  });
});
