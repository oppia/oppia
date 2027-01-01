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
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Unit tests for TranslationModalComponent.
 */

import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import {ChangeDetectorRef, ElementRef, NO_ERRORS_SCHEMA} from '@angular/core';

import {
  ComponentFixture,
  fakeAsync,
  flushMicrotasks,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {
  NgbModal,
  NgbActiveModal,
  NgbModalRef,
} from '@ng-bootstrap/ng-bootstrap';
import {AppConstants} from 'app.constants';
import {CkEditorCopyContentService} from 'components/ck-editor-helpers/ck-editor-copy-content.service';
import {
  TranslationModalComponent,
  TranslationOpportunity,
} from 'pages/contributor-dashboard-page/modal-templates/translation-modal.component';
import {TranslationLanguageService} from 'pages/exploration-editor-page/translation-tab/services/translation-language.service';
import {AlertsService} from 'services/alerts.service';
import {PageContextService} from 'services/page-context.service';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {
  ImageLocalStorageService,
  ImagesData,
} from 'services/image-local-storage.service';
import {CustomizationArgsForRteType} from 'services/rte-helper-modal.component';
import {SiteAnalyticsService} from 'services/site-analytics.service';
import {UserService} from 'services/user.service';
import {TranslateTextService} from '../services/translate-text.service';
import {WrapTextWithEllipsisPipe} from 'filters/string-utility-filters/wrap-text-with-ellipsis.pipe';
import {TranslateTextBackendApiService} from 'pages/contributor-dashboard-page/services/translate-text-backend-api.service';
// This throws "TS2307". We need to
// suppress this error because rte-text-components are not strictly typed yet.
// @ts-ignore This throws "Type null is not assignable to type". We need to suppress this error because we are testing the null case.
import {RteOutputDisplayComponent} from 'rich_text_components/rte-output-display.component';
import {TranslatedContent} from 'domain/exploration/translated-content.model';
import {ConfirmTranslationExitModalComponent} from 'components/translation-suggestion-page/confirm-translation-exit-modal/confirm-translation-exit-modal.component';
import {ConfirmFormulaAsTextModalComponent} from 'pages/contributor-dashboard-page/modal-templates/confirm-formula-as-text-modal.component';
import {TranslationModalUneditedConfirmationModalComponent} from 'pages/contributor-dashboard-page/modal-templates/translation-modal-unedited-confirmation-modal.component';
import {AutoTranslationConfirmationModalComponent} from 'pages/contributor-dashboard-page/modal-templates/auto-translation-confirmation-modal.component';
import {WindowRef} from 'services/contextual/window-ref.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {UnicodeSchema} from 'services/schema-default-value.service';
import {MockTranslatePipe} from 'tests/unit-test-utils';
import {
  FetchExplorationBackendResponse,
  ReadOnlyExplorationBackendApiService,
} from 'domain/exploration/read-only-exploration-backend-api.service';
import {ComputeGraphService} from 'services/compute-graph.service';

enum ExpansionTabType {
  CONTENT,
  TRANSLATION,
}

class MockChangeDetectorRef {
  detectChanges(): void {}
}

class MockConfirmTranslationExitModal {
  componentInstance = {};
  result = Promise.resolve();
  close(): void {}
  dismiss(): void {}
}

class MockConfirmFormulaAsTextModal {
  componentInstance = {};
  result = Promise.resolve();
  close(): void {}
  dismiss(): void {}
}

class MockTranslationModalUneditedConfirmationModal {
  componentInstance = {};
  result = Promise.resolve();
  close(): void {}
  dismiss(): void {}
}

class MockImageLocalStorageService {
  private storedImages: Map<string, ImagesData> = new Map();

  getStoredImagesData(): ImagesData[] {
    return Array.from(this.storedImages.values());
  }

  flushStoredImagesData(): void {
    this.storedImages.clear();
  }

  getFilenameToBase64MappingAsync(): Promise<Record<string, string>> {
    return Promise.resolve({});
  }
}

interface MockBeforeUnloadEvent {
  preventDefault: () => void;
  returnValue: string;
}

class MockPlatformFeatureService {
  get status() {
    return {
      EnableTranslationOppsWithNewOppModels: {
        isEnabled: false,
      },
      EnableAutomaticTranslationSuggestions: {
        isEnabled: true,
      },
    };
  }
}

describe('Translation Modal Component', () => {
  let pageContextService: PageContextService;
  let mockPlatformFeatureService: MockPlatformFeatureService;
  let readOnlyExplorationBackendApiService: jasmine.SpyObj<ReadOnlyExplorationBackendApiService>;
  let computeGraphService: jasmine.SpyObj<ComputeGraphService>;
  let translateTextService: TranslateTextService;
  let translateTextBackendApiService: TranslateTextBackendApiService;
  let translationLanguageService: TranslationLanguageService;
  let ckEditorCopyContentService: CkEditorCopyContentService;
  let siteAnalyticsService: SiteAnalyticsService;
  let imageLocalStorageService: ImageLocalStorageService;
  let getUserContributionRightsDataAsyncSpy: jasmine.Spy;
  let userService: UserService;
  let alertsService: AlertsService;
  let activeModal: NgbActiveModal;
  let httpTestingController: HttpTestingController;
  let fixture: ComponentFixture<TranslationModalComponent>;
  let component: TranslationModalComponent;
  let changeDetectorRef: MockChangeDetectorRef = new MockChangeDetectorRef();
  let wds: WindowDimensionsService;
  let ngbModal: NgbModal;
  let mockModalRef: NgbModalRef;
  let mockWindow: {
    addEventListener: jasmine.Spy;
    removeEventListener: jasmine.Spy;
    gtag: jasmine.Spy;
    location: {
      pathname: string;
      href: string;
    };
    getSelection?: jasmine.Spy;
    document?: {querySelector: () => HTMLElement | null};
  };

  const opportunity: TranslationOpportunity = {
    id: '1',
    heading: 'Heading',
    subheading: 'subheading',
    progressPercentage: '20',
    actionButtonTitle: 'Action Button',
    inReviewCount: 12,
    totalCount: 50,
    translationsCount: 20,
    reviewerOnlyContentCount: 0,
    entityType: AppConstants.ENTITY_TYPE.EXPLORATION,
  };
  const getContentTranslatableItemWithText = (text: string) => {
    return {
      content_format: 'html',
      content_value: text,
      content_type: 'content',
      interaction_id: null,
      rule_type: null,
    };
  };
  const createSampleReadOnlyExplorationBackendResponse = (
    initStateName: string = 'stateName1'
  ): FetchExplorationBackendResponse => {
    return {
      exploration_id: '0',
      is_logged_in: true,
      session_id: 'KERH',
      draft_change_list_id: 0,
      displayable_language_codes: [],
      exploration: {
        init_state_name: initStateName,
        param_changes: [],
        param_specs: {},
        states: {},
        title: 'Exploration',
        language_code: 'en',
        next_content_id_index: 5,
        objective: 'To learn',
      },
      exploration_metadata: {
        title: 'Exploration',
        category: 'Algebra',
        objective: 'To learn',
        language_code: 'en',
        tags: [],
        blurb: '',
        author_notes: '',
        states_schema_version: 50,
        init_state_name: initStateName,
        param_specs: {},
        param_changes: [],
        auto_tts_enabled: false,
        edits_allowed: true,
      },
      version: 1,
      can_edit: true,
      preferred_audio_language_code: 'en',
      preferred_language_codes: [],
      auto_tts_enabled: true,
      record_playthrough_probability: 1,
      has_viewed_lesson_info_modal_once: false,
      furthest_reached_checkpoint_exp_version: 1,
      furthest_reached_checkpoint_state_name: 'State B',
      most_recently_reached_checkpoint_state_name: 'State A',
      most_recently_reached_checkpoint_exp_version: 1,
    };
  };
  const sampleCustomizationArgs: CustomizationArgsForRteType = {
    heading: 'Sample Header',
    content: 'You have opened the collapsible block.',
    filepath: '',
    caption: '',
    alt: '',
    url: '',
    text: 'concept card',
    math_content: {
      raw_latex: '',
      svg_filename: '',
    },
    skill_id: '',
    tab_contents: [
      {
        title: 'Hint introduction',
        content:
          'This set of tabs shows some hints. Click on the other tabs to' +
          ' display the relevant hints.',
      },
      {
        title: 'Hint 1',
        content: 'This is a first hint.',
      },
    ],
    video_id: '',
    start: 0,
    end: 0,
    autoplay: false,
    question: 'Sample Question',
    answer: '',
  };

  beforeEach(waitForAsync(() => {
    mockPlatformFeatureService = new MockPlatformFeatureService();
    readOnlyExplorationBackendApiService = jasmine.createSpyObj(
      'ReadOnlyExplorationBackendApiService',
      ['fetchExplorationAsync']
    );
    readOnlyExplorationBackendApiService.fetchExplorationAsync.and.returnValue(
      Promise.resolve(
        createSampleReadOnlyExplorationBackendResponse('stateName1')
      )
    );
    computeGraphService = jasmine.createSpyObj('ComputeGraphService', [
      'computeBfsTraversalOfStates',
    ]);
    computeGraphService.computeBfsTraversalOfStates.and.returnValue([
      'stateName1',
      'stateName2',
    ]);
    mockModalRef = {
      componentInstance: {},
      result: Promise.resolve(),
      close: () => {},
      dismiss: () => {},
    } as NgbModalRef;
    mockWindow = {
      addEventListener: jasmine.createSpy('addEventListener'),
      removeEventListener: jasmine.createSpy('removeEventListener'),
      gtag: jasmine.createSpy('gtag'),
      location: {
        pathname: '/signup',
        href: '',
      },
    };

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [
        TranslationModalComponent,
        WrapTextWithEllipsisPipe,
        ConfirmTranslationExitModalComponent,
        ConfirmFormulaAsTextModalComponent,
        TranslationModalUneditedConfirmationModalComponent,
        MockTranslatePipe,
      ],
      providers: [
        NgbActiveModal,
        {
          provide: ChangeDetectorRef,
          useValue: changeDetectorRef,
        },
        {
          provide: NgbModal,
          useValue: {
            open: () => mockModalRef,
          },
        },
        {
          provide: ConfirmTranslationExitModalComponent,
          useClass: MockConfirmTranslationExitModal,
        },
        {
          provide: ConfirmFormulaAsTextModalComponent,
          useClass: MockConfirmFormulaAsTextModal,
        },
        {
          provide: TranslationModalUneditedConfirmationModalComponent,
          useClass: MockTranslationModalUneditedConfirmationModal,
        },
        {
          provide: WindowRef,
          useValue: {nativeWindow: mockWindow},
        },
        {
          provide: ImageLocalStorageService,
          useClass: MockImageLocalStorageService,
        },
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
        {
          provide: ReadOnlyExplorationBackendApiService,
          useValue: readOnlyExplorationBackendApiService,
        },
        {
          provide: ComputeGraphService,
          useValue: computeGraphService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
    pageContextService = TestBed.inject(PageContextService);
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TranslationModalComponent);
    component = fixture.componentInstance;
    component.opportunity = opportunity;
    httpTestingController = TestBed.inject(HttpTestingController);
    ckEditorCopyContentService = TestBed.inject(CkEditorCopyContentService);
    activeModal = TestBed.inject(NgbActiveModal);
    translateTextService = TestBed.inject(TranslateTextService);
    translateTextBackendApiService = TestBed.inject(
      TranslateTextBackendApiService
    );
    spyOn(
      translateTextBackendApiService,
      'getAutomaticTranslationLanguagesAsync'
    ).and.returnValue(Promise.resolve(['es']));
    siteAnalyticsService = TestBed.inject(SiteAnalyticsService);
    imageLocalStorageService = TestBed.inject(ImageLocalStorageService);
    translationLanguageService = TestBed.inject(TranslationLanguageService);
    translationLanguageService.setActiveLanguageCode('es');
    userService = TestBed.inject(UserService);
    alertsService = TestBed.inject(AlertsService);
    wds = TestBed.inject(WindowDimensionsService);
    ngbModal = TestBed.inject(NgbModal);
    component.contentContainer = new ElementRef({offsetHeight: 150});
    component.translationContainer = new ElementRef({offsetHeight: 150});
    component.contentPanel = new RteOutputDisplayComponent(
      null as never,
      null as never,
      new ElementRef({offsetHeight: 200}),
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never
    );
    getUserContributionRightsDataAsyncSpy = spyOn(
      userService,
      'getUserContributionRightsDataAsync'
    );
    getUserContributionRightsDataAsyncSpy.and.returnValue(
      Promise.resolve({
        can_suggest_questions: false,
        can_submit_translation_for_language_codes: [],
        can_review_translation_for_language_codes: ['ar'],
        can_review_voiceover_for_language_codes: [],
        can_review_questions: false,
      })
    );
  });

  it('should confirm each RTE component separately when its modal is saved', fakeAsync(() => {
    let capturedSubmit: ((arg: unknown) => void) | undefined;
    // The spy is set up before ngOnInit, which wraps it.
    // eslint-disable-next-line dot-notation
    spyOn(component['rteHelperService'], 'openCustomizationModal').and.callFake(
      (
        _new: boolean,
        _id: string,
        _specs: unknown,
        _attrs: unknown,
        onSubmit?: (arg: unknown) => void
      ) => {
        capturedSubmit = onSubmit;
      }
    );
    component.ngOnInit();
    const req = httpTestingController.expectOne(
      '/gettranslatabletexthandler?exp_id=1&language_code=es'
    );
    req.flush({
      state_names_to_content_id_mapping: {
        stateName1: {
          contentId1: {content_value: 'text1', data_format: 'html'},
        },
      },
      version: 1,
    });
    tick();

    const firstImageKey = component.getRteComponentKey('image', {
      alt: 'Imagen 1',
      caption: '',
    });
    const secondImageKey = component.getRteComponentKey('image', {
      alt: 'Imagen 2',
      caption: '',
    });
    const workedExampleKey = component.getRteComponentKey('workedexample', {
      question: '<p>Pregunta</p>',
      answer: '<p>Respuesta</p>',
    });
    component.rteComponentsNeedingConfirmation = [
      {componentId: 'image', key: firstImageKey},
      {componentId: 'image', key: secondImageKey},
      {componentId: 'workedexample', key: workedExampleKey},
    ];

    // Saving the second image, with an edited alt text, only confirms it.
    // eslint-disable-next-line dot-notation
    component['rteHelperService'].openCustomizationModal(
      false,
      'image',
      [],
      {...sampleCustomizationArgs, alt: 'Imagen 2', caption: ''},
      () => {}
    );
    capturedSubmit?.({alt: 'Imagen dos', caption: ''});
    expect(component.rteComponentsNeedingConfirmation).toEqual([
      {componentId: 'image', key: firstImageKey},
      {componentId: 'workedexample', key: workedExampleKey},
    ]);

    // Saving the second image again does not confirm the first one.
    // eslint-disable-next-line dot-notation
    component['rteHelperService'].openCustomizationModal(
      false,
      'image',
      [],
      {...sampleCustomizationArgs, alt: 'Imagen dos', caption: ''},
      () => {}
    );
    capturedSubmit?.({alt: 'Imagen dos', caption: ''});
    expect(component.rteComponentsNeedingConfirmation.length).toBe(2);

    // Components that the submitter adds themselves are not tracked.
    // eslint-disable-next-line dot-notation
    component['rteHelperService'].openCustomizationModal(
      true,
      'image',
      [],
      {...sampleCustomizationArgs, alt: '', caption: ''},
      () => {}
    );
    capturedSubmit?.({alt: 'Nueva', caption: ''});
    expect(component.rteComponentsNeedingConfirmation.length).toBe(2);

    // An image whose text no longer matches confirms the remaining image.
    // eslint-disable-next-line dot-notation
    component['rteHelperService'].openCustomizationModal(
      false,
      'image',
      [],
      {...sampleCustomizationArgs, alt: 'Imagen 1 ', caption: 'Otra'},
      () => {}
    );
    capturedSubmit?.({alt: 'Imagen 1', caption: 'Otra'});
    expect(component.rteComponentsNeedingConfirmation).toEqual([
      {componentId: 'workedexample', key: workedExampleKey},
    ]);

    // A component type with nothing left to confirm changes nothing.
    // eslint-disable-next-line dot-notation
    component['rteHelperService'].openCustomizationModal(
      false,
      'link',
      [],
      {...sampleCustomizationArgs, text: 'Enlace'},
      () => {}
    );
    capturedSubmit?.({text: 'Enlace'});
    expect(component.rteComponentsNeedingConfirmation.length).toBe(1);

    // eslint-disable-next-line dot-notation
    component['rteHelperService'].openCustomizationModal(
      false,
      'workedexample',
      [],
      {
        ...sampleCustomizationArgs,
        question: '<p>Pregunta</p>',
        answer: '<p>Respuesta</p>',
      },
      () => {}
    );
    capturedSubmit?.({question: '<p>Pregunta</p>', answer: '<p>Respuesta</p>'});
    expect(component.rteComponentsNeedingConfirmation).toEqual([]);
  }));

  it('should build RTE component keys from the translatable args only', () => {
    expect(
      component.getRteComponentKey('image', {
        alt: ' Imagen ',
        caption: 'Foto',
        filepath: 'img.svg',
      })
    ).toBe('image:["Imagen","Foto"]');
    expect(component.getRteComponentKey('image', {})).toBe('image:["",""]');
    expect(component.getRteComponentKey('video', {})).toBe('video:[]');
  });

  describe('translation editor selection', () => {
    it('should save the current editor range before opening a popup', () => {
      const clonedRange = document.createRange();
      const range = {
        cloneRange: jasmine
          .createSpy('cloneRange')
          .and.returnValue(clonedRange),
      };
      const selection = {
        rangeCount: 1,
        getRangeAt: jasmine.createSpy('getRangeAt').and.returnValue(range),
      };
      mockWindow.getSelection = jasmine
        .createSpy('getSelection')
        .and.returnValue(selection);

      component.saveTranslationEditorSelection();

      expect(selection.getRangeAt).toHaveBeenCalledWith(0);
      // eslint-disable-next-line dot-notation
      expect(component['translationEditorSelection']).toBe(clonedRange);
    });

    it('should clear the saved range when there is no current selection', () => {
      mockWindow.getSelection = jasmine
        .createSpy('getSelection')
        .and.returnValue({rangeCount: 0});

      component.saveTranslationEditorSelection();

      // eslint-disable-next-line dot-notation
      expect(component['translationEditorSelection']).toBeNull();
    });
  });

  it('should wrap text with ellipsis when text is too long', () => {
    expect(component.wrapTextWithEllipsis('Hello World', 6)).toBe('Hel...');
  });

  it('should return empty string for empty input', () => {
    expect(component.wrapTextWithEllipsis('', 10)).toBe('');
  });

  it('should return input unchanged for short strings', () => {
    expect(component.wrapTextWithEllipsis('Hi', 10)).toBe('Hi');
  });

  it('should return input unchanged when characterCount is less than 3', () => {
    expect(component.wrapTextWithEllipsis('Hello', 2)).toBe('Hello');
  });

  it('should return input unchanged when length equals characterCount', () => {
    expect(component.wrapTextWithEllipsis('Hello', 5)).toBe('Hello');
  });

  it('should invoke change detection when html is updated', () => {
    component.activeWrittenTranslation = 'old';
    spyOn(changeDetectorRef, 'detectChanges').and.callThrough();
    component.updateHtml('new');
    expect(component.activeWrittenTranslation).toEqual('new');
  });

  it('should not invoke change detection when html is not updated', () => {
    component.activeWrittenTranslation = 'old';
    spyOn(changeDetectorRef, 'detectChanges').and.callThrough();
    component.updateHtml('old');
    expect(component.activeWrittenTranslation).toEqual('old');
    expect(changeDetectorRef.detectChanges).toHaveBeenCalledTimes(0);
  });

  it('should invoke change detection when set of strings is updated', () => {
    component.activeWrittenTranslation = ['old value'];
    component.updateHtml(['new value']);

    expect(component.activeWrittenTranslation).toEqual(['new value']);
  });

  it('should return early when $event is neither string nor array', () => {
    component.activeWrittenTranslation = 'old';
    spyOn(changeDetectorRef, 'detectChanges').and.callThrough();
    component.updateHtml(null);
    expect(component.activeWrittenTranslation).toEqual('old');
    expect(changeDetectorRef.detectChanges).toHaveBeenCalledTimes(0);
  });

  it('should set validation errors and disable save when translation has missing custom tags', () => {
    spyOn(component, 'ngOnInit').and.stub();
    spyOn(component, 'computeTranslationEditorOverflowState').and.stub();
    spyOn(component, 'computePanelOverflowState').and.stub();
    component.activeDataFormat = 'html';
    component.loadingData = false;
    component.textToTranslate =
      '<p>Original text</p><oppia-noninteractive-skillreview>' +
      '</oppia-noninteractive-skillreview>';

    component.updateHtml('<p>Translated text</p>');
    fixture.detectChanges();
    // The ngOnInit is still called by Angular Ivy's lifecycle mechanism despite
    // the spy, so flush the HTTP request it creates.
    httpTestingController
      .expectOne('/gettranslatabletexthandler?exp_id=1&language_code=es')
      .flush({state_names_to_content_id_mapping: {}, version: 1});

    const saveButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.e2e-test-save-button'
    );

    expect(saveButton).toBeTruthy();

    expect(component.hasIncompleteTranslationError).toBe(true);
    expect(component.hasSubmitValidationErrors()).toBe(true);
    expect(saveButton.disabled).toBe(true);
  });

  it('should clear validation errors and enable save after translated custom tags are added', () => {
    spyOn(component, 'ngOnInit').and.stub();
    spyOn(component, 'computeTranslationEditorOverflowState').and.stub();
    spyOn(component, 'computePanelOverflowState').and.stub();
    component.activeDataFormat = 'html';
    component.loadingData = false;
    component.textToTranslate =
      '<p>Original text</p><oppia-noninteractive-skillreview>' +
      '</oppia-noninteractive-skillreview>';
    component.updateHtml('<p>Translated text</p>');
    fixture.detectChanges();
    // The ngOnInit is still called by Angular Ivy's lifecycle mechanism despite
    // the spy, so flush the HTTP request it creates.
    httpTestingController
      .expectOne('/gettranslatabletexthandler?exp_id=1&language_code=es')
      .flush({state_names_to_content_id_mapping: {}, version: 1});

    const saveButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.e2e-test-save-button'
    );

    expect(saveButton).toBeTruthy();
    expect(saveButton.disabled).toBe(true);

    component.updateHtml(
      '<p>Translated text</p><oppia-noninteractive-skillreview>' +
        '</oppia-noninteractive-skillreview>'
    );
    fixture.detectChanges();

    expect(component.hasIncompleteTranslationError).toBe(false);
    expect(component.hasSubmitValidationErrors()).toBe(false);
    expect(saveButton.disabled).toBe(false);
  });

  it('should return the ExoansionTabType enum', () => {
    let enumVariable = component.expansionTabType;
    expect(typeof enumVariable === typeof ExpansionTabType);
  });

  it('should expand the content area', () => {
    spyOn(component, 'toggleExpansionState').and.callThrough();
    // The content area is contracted by default.
    expect(component.isContentExpanded).toBe(false);

    // The content area should expand when the users clicks
    // on the 'View More' button.
    component.toggleExpansionState(ExpansionTabType.CONTENT);

    expect(component.isContentExpanded).toBe(true);
  });

  it('should contract the content area', () => {
    spyOn(component, 'toggleExpansionState').and.callThrough();
    component.isContentExpanded = true;

    // The content area should contract when the users clicks
    // on the 'View Less' button.
    component.toggleExpansionState(ExpansionTabType.CONTENT);

    expect(component.isContentExpanded).toBe(false);
  });

  it('should expand the translation area', () => {
    spyOn(component, 'toggleExpansionState').and.callThrough();
    // The translation area is contracted by default.
    expect(component.isTranslationExpanded).toBe(true);

    // The translation area should expand when the users clicks
    // on the 'View More' button.
    component.toggleExpansionState(ExpansionTabType.TRANSLATION);

    expect(component.isTranslationExpanded).toBe(false);
  });

  it('should contract the translation area', () => {
    spyOn(component, 'toggleExpansionState').and.callThrough();
    component.isTranslationExpanded = false;

    // The translation area should contract when the users clicks
    // on the 'View Less' button.
    component.toggleExpansionState(ExpansionTabType.TRANSLATION);

    expect(component.isTranslationExpanded).toBe(true);
  });

  it('should correctly determine whether the content data is overflowing', fakeAsync(() => {
    // Pre-check.
    // The default values for the overflow states are false.
    expect(component.isContentOverflowing).toBe(false);

    // Setup.
    component.contentPanel.elementRef.nativeElement.offsetHeight = 100;
    component.contentContainer.nativeElement.offsetHeight = 150;

    // Action.
    component.computePanelOverflowState();
    tick(501);

    // Expectations.
    expect(component.isContentOverflowing).toBe(false);
    // Change panel height to simulate changing of the modal data.
    component.contentPanel.elementRef.nativeElement.offsetHeight = 300;

    // Action.
    component.computePanelOverflowState();
    tick(501);

    // Expectations.
    expect(component.isContentOverflowing).toBe(true);
  }));

  it('should correctly determine whether the editor is overflowing', fakeAsync(() => {
    // Pre-check.
    // The default values for the overflow states are false.
    expect(component.isTranslationOverflowing).toBe(false);

    // Setup.
    spyOn(wds, 'getHeight').and.returnValue(100);
    component.translationContainer.nativeElement.offsetHeight = 25;

    // Action.
    component.computeTranslationEditorOverflowState();
    tick(501);

    // Expectations.
    expect(component.isTranslationOverflowing).toBe(false);
    // Change panel height to simulate changing of the modal data.
    component.translationContainer.nativeElement.offsetHeight = 300;

    // Action.
    component.computeTranslationEditorOverflowState();
    tick(501);

    // Expectations.
    expect(component.isTranslationOverflowing).toBe(true);
  }));

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should close', () => {
    spyOn(activeModal, 'close');
    component.close();
    expect(activeModal.close).toHaveBeenCalled();
  });

  it('should use an empty beforeUnloadHandler callback before initialization', () => {
    component.ngOnDestroy();
    const handler = mockWindow.removeEventListener.calls.argsFor(0)[1];
    const event = jasmine.createSpyObj<MockBeforeUnloadEvent>(
      'mockBeforeUnloadEvent',
      ['preventDefault'],
      {returnValue: ''}
    );

    expect(handler(event)).toBeUndefined();
  });

  it('should reset the image save destination when the modal is destroyed', () => {
    pageContextService.setImageSaveDestinationToLocalStorage();
    expect(pageContextService.getImageSaveDestination()).toBe(
      AppConstants.IMAGE_SAVE_DESTINATION_LOCAL_STORAGE
    );

    component.ngOnDestroy();

    expect(pageContextService.getImageSaveDestination()).toBe(
      AppConstants.IMAGE_SAVE_DESTINATION_SERVER
    );
  });

  describe('when initialized', () => {
    describe('with an rtl language', () => {
      beforeEach(fakeAsync(() => {
        translationLanguageService.setActiveLanguageCode('ar');
        spyOn(translateTextService, 'init').and.callFake(
          (expId: string, languageCode: string, successCallback: () => void) =>
            successCallback()
        );
        component.ngOnInit();
      }));

      it('should set the schema constant correctly', () => {
        expect(component.getHtmlSchema().ui_config.languageDirection).toBe(
          'rtl'
        );
      });
    });

    describe('with an ltr language', () => {
      beforeEach(fakeAsync(() => {
        translationLanguageService.setActiveLanguageCode('es');
        spyOn(translateTextService, 'init').and.callFake(
          (expId: string, languageCode: string, successCallback: () => void) =>
            successCallback()
        );
        component.ngOnInit();
      }));

      it('should set the schema constant correctly', () => {
        expect(component.getHtmlSchema().ui_config.languageDirection).toBe(
          'ltr'
        );
      });

      it('should throw error if contribution rights is null', fakeAsync(() => {
        getUserContributionRightsDataAsyncSpy.and.returnValue(
          Promise.resolve(null)
        );
        expect(() => {
          component.ngOnInit();
          tick();
        }).toThrowError();
      }));
    });

    it('should set context correctly', fakeAsync(() => {
      pageContextService.removeCustomEntityContext();
      pageContextService.resetImageSaveDestination();
      spyOn(translateTextService, 'init').and.callFake(
        (expId: string, languageCode: string, successCallback: () => void) =>
          successCallback()
      );
      component.ngOnInit();
      expect(pageContextService.getEntityType()).toBe(
        AppConstants.ENTITY_TYPE.EXPLORATION
      );
      expect(pageContextService.getEntityId()).toBe('1');
      expect(pageContextService.getImageSaveDestination()).toBe(
        AppConstants.IMAGE_SAVE_DESTINATION_LOCAL_STORAGE
      );
    }));

    it('should compute panel overflow after the view has initialized', () => {
      spyOn(component, 'computePanelOverflowState');

      component.ngAfterViewInit();

      expect(component.computePanelOverflowState).toHaveBeenCalled();
    });

    it('should compute editor overflow after the view has changed', () => {
      spyOn(component, 'computeTranslationEditorOverflowState');

      component.ngAfterContentChecked();

      expect(
        component.computeTranslationEditorOverflowState
      ).toHaveBeenCalled();
    });

    it('should initialize translateTextService', fakeAsync(() => {
      spyOn(translateTextService, 'init').and.callThrough();
      spyOn(translateTextService, 'getTextToTranslate').and.callThrough();
      spyOn(
        translateTextService,
        'getPreviousTextToTranslate'
      ).and.callThrough();
      component.ngOnInit();
      expect(component.loadingData).toBe(true);
      expect(translateTextService.init).toHaveBeenCalled();

      const sampleStateWiseContentMapping = {
        stateName1: {contentId1: getContentTranslatableItemWithText('text1')},
        stateName2: {contentId2: getContentTranslatableItemWithText('text2')},
      };

      const req = httpTestingController.expectOne(
        '/gettranslatabletexthandler?exp_id=1&language_code=es'
      );
      expect(req.request.method).toEqual('GET');
      req.flush({
        state_names_to_content_id_mapping: sampleStateWiseContentMapping,
        version: 1,
      });
      flushMicrotasks();
      expect(component.loadingData).toBe(false);
      expect(translateTextService.getTextToTranslate).toHaveBeenCalled();

      expect(component.textToTranslate).toBe('text1');
      expect(component.moreAvailable).toBe(true);
      component.skipActiveTranslation();
      component.returnToPreviousTranslation();
      expect(
        translateTextService.getPreviousTextToTranslate
      ).toHaveBeenCalled();
      expect(component.textToTranslate).toBe('text1');
      // The value of moreAvailable will be set to true when the operation
      // is viewing a previous translation. If the value is false, the
      // 'save and close' button is shown. This should happen only on the
      // last translation.
      expect(component.moreAvailable).toBe(true);
    }));

    it('should set the schema constant based on the active language', fakeAsync(() => {
      translationLanguageService.setActiveLanguageCode('ar');
      spyOn(translateTextService, 'init').and.callFake(
        (expId: string, languageCode: string, successCallback: () => void) =>
          successCallback()
      );
      component.ngOnInit();
      component.activeWrittenTranslation = 'مرحبا بالجميع';

      expect(component.getHtmlSchema().ui_config.language).toBe('ar');
      expect(component.getUnicodeSchema().ui_config?.languageDirection).toBe(
        'rtl'
      );
      expect(
        (component.getSetOfStringsSchema().items as UnicodeSchema).ui_config
          ?.languageDirection
      ).toBe('rtl');
      expect(component.activeWrittenTranslationAsString).toBe('مرحبا بالجميع');
    }));

    it('should get the unicode schema', () => {
      expect(component.getUnicodeSchema()).toEqual({type: 'unicode'});
    });

    it('should get the set of strings schema', () => {
      expect(component.getSetOfStringsSchema()).toEqual({
        type: 'list',
        items: {
          type: 'unicode',
        },
      });
    });

    it('should return activeWrittenTranslation as string when it is a string', () => {
      component.activeWrittenTranslation = 'test string';
      expect(component.activeWrittenTranslationAsString).toBe('test string');
    });

    it('should return first element when activeWrittenTranslation is an array', () => {
      component.activeWrittenTranslation = ['first', 'second'];
      expect(component.activeWrittenTranslationAsString).toBe('first');
    });

    it('should return empty string when activeWrittenTranslation is an empty array', () => {
      component.activeWrittenTranslation = [];
      expect(component.activeWrittenTranslationAsString).toBe('');
    });

    it('should return textToTranslate as string when it is a string', () => {
      component.textToTranslate = 'test text';
      expect(component.textToTranslateAsString).toBe('test text');
    });

    it('should return first element when textToTranslate is an array', () => {
      component.textToTranslate = ['first', 'second'];
      expect(component.textToTranslateAsString).toBe('first');
    });

    it('should return empty string when textToTranslate is an empty array', () => {
      component.textToTranslate = [];
      expect(component.textToTranslateAsString).toBe('');
    });

    it('should utilize the modify translations opportunity when available without exposing a stale queue index', fakeAsync(() => {
      const modifyOnlyFixture = TestBed.createComponent(
        TranslationModalComponent
      );
      const modifyOnlyComponent = modifyOnlyFixture.componentInstance;

      let translationContent = TranslatedContent.createFromBackendDict({
        content_value: 'Current translated content.',
        content_format: 'html',
        needs_update: false,
      });
      modifyOnlyComponent.modifyTranslationOpportunity = {
        id: 'expId',
        contentId: 'content_0',
        heading: 'Update Translation',
        subheading: 'Introduction',
        textToTranslate: 'Current content in English.',
        currentContentTranslation: translationContent,
      };
      spyOn(translateTextService, 'getActiveIndex').and.returnValue(3);
      spyOn(modifyOnlyComponent, 'computePanelOverflowState').and.stub();
      spyOn(
        modifyOnlyComponent,
        'computeTranslationEditorOverflowState'
      ).and.stub();
      modifyOnlyFixture.detectChanges();
      flushMicrotasks();
      modifyOnlyFixture.detectChanges();

      const source: HTMLElement = modifyOnlyFixture.nativeElement.querySelector(
        '.oppia-text-to-translate-container'
      );
      expect(source.getAttribute('data-translation-index')).toBeNull();
      expect(modifyOnlyComponent.subheading).toBe('Introduction');
      expect(modifyOnlyComponent.heading).toBe('Update Translation');
      expect(modifyOnlyComponent.textToTranslate).toBe(
        'Current content in English.'
      );
      expect(modifyOnlyComponent.activeContentType).toBe('content');
      expect(modifyOnlyComponent.activeWrittenTranslation).toBe(
        'Current translated content.'
      );
      expect(modifyOnlyComponent.activeDataFormat).toBe('html');
    }));
  });

  describe('when clicking on the translatable content', () => {
    const nonParagraphTarget: HTMLElement = document.createElement('div');
    const mathTarget: HTMLElement = document.createElement(
      'oppia-noninteractive-math'
    );
    let paragraphTarget: HTMLElement;
    let broadcastSpy: jasmine.Spy<(target: HTMLElement) => void>;
    let propagationSpy: jasmine.Spy<() => void>;
    beforeEach(fakeAsync(() => {
      paragraphTarget = document.createElement('p');
      spyOn(translateTextService, 'init').and.callFake(
        (expId: string, languageCode: string, successCallback: () => void) =>
          successCallback()
      );
      broadcastSpy = spyOn(
        ckEditorCopyContentService,
        'broadcastCopy'
      ).and.stub();

      component.ngOnInit();
      nonParagraphTarget.onclick = function (this, ev) {
        propagationSpy = spyOn(ev, 'stopPropagation').and.stub();
        component.onContentClick(ev);
      };
      paragraphTarget.onclick = function (this, ev) {
        propagationSpy = spyOn(ev, 'stopPropagation').and.stub();
        component.onContentClick(ev);
      };
    }));

    it('should not broadcast the clicked paragraph element', () => {
      paragraphTarget.click();
      expect(broadcastSpy).not.toHaveBeenCalledWith(paragraphTarget);
    });

    it('should broadcast the clicked non paragraph element', () => {
      nonParagraphTarget.click();
      expect(broadcastSpy).toHaveBeenCalledWith(nonParagraphTarget);
    });

    it('should broadcast the clicked math element', () => {
      paragraphTarget.append(mathTarget);
      paragraphTarget.click();
      expect(broadcastSpy).toHaveBeenCalledWith(paragraphTarget);
    });

    describe('when copy mode is active', () => {
      beforeEach(() => {
        ckEditorCopyContentService.toggleCopyMode();
      });

      it('should prevent default behavior', () => {
        nonParagraphTarget.click();
        expect(propagationSpy).toHaveBeenCalled();
      });
    });

    describe('when copy mode is inactive', () => {
      it('should not prevent default behavior', () => {
        nonParagraphTarget.click();
        expect(propagationSpy).not.toHaveBeenCalled();
      });
    });
  });

  describe('when skipping the active translation', () => {
    it('should render the next queue index when consecutive items have identical text', fakeAsync(() => {
      spyOn(component, 'computePanelOverflowState').and.stub();
      spyOn(component, 'computeTranslationEditorOverflowState').and.stub();
      fixture.detectChanges();

      const req = httpTestingController.expectOne(
        '/gettranslatabletexthandler?exp_id=1&language_code=es'
      );
      req.flush({
        state_names_to_content_id_mapping: {
          stateName1: {
            contentId1: getContentTranslatableItemWithText('Same text'),
          },
          stateName2: {
            contentId2: getContentTranslatableItemWithText('Same text'),
          },
        },
        version: 1,
      });
      flushMicrotasks();
      fixture.detectChanges();

      const getSourceIndex = (): string | null => {
        const source: HTMLElement = fixture.nativeElement.querySelector(
          '.oppia-text-to-translate-container'
        );
        return source.getAttribute('data-translation-index');
      };

      expect(component.textToTranslate).toBe('Same text');
      expect(translateTextService.activeContentId).toBe('contentId1');
      expect(getSourceIndex()).toBe('0');

      component.skipActiveTranslation();
      fixture.detectChanges();
      expect(component.textToTranslate).toBe('Same text');
      expect(translateTextService.activeContentId).toBe('contentId2');
      expect(getSourceIndex()).toBe('1');

      component.returnToPreviousTranslation();
      fixture.detectChanges();
      expect(translateTextService.activeContentId).toBe('contentId1');
      expect(getSourceIndex()).toBe('0');
    }));

    describe('when there is available text', () => {
      beforeEach(fakeAsync(() => {
        spyOn(translateTextService, 'init').and.callThrough();
        component.ngOnInit();

        const sampleStateWiseContentMapping = {
          stateName1: {contentId1: getContentTranslatableItemWithText('text1')},
          stateName2: {contentId2: getContentTranslatableItemWithText('text2')},
        };

        const req = httpTestingController.expectOne(
          '/gettranslatabletexthandler?exp_id=1&language_code=es'
        );
        expect(req.request.method).toEqual('GET');
        req.flush({
          state_names_to_content_id_mapping: sampleStateWiseContentMapping,
          version: 1,
        });
        flushMicrotasks();
        component.skipActiveTranslation();
      }));

      it('should retrieve remaining text and availability', () => {
        expect(component.textToTranslate).toBe('text2');
        expect(component.moreAvailable).toBe(false);
      });
    });
  });

  describe('when suggesting translated text', () => {
    let expectedPayload: Object;
    let imagesData: ImagesData[];
    beforeEach(fakeAsync(() => {
      expectedPayload = {
        suggestion_type: 'translate_content',
        target_type: 'exploration',
        description: 'Adds translation',
        target_id: '1',
        target_version_at_submission: 1,
        change_cmd: {
          cmd: 'add_written_translation',
          content_id: 'contentId1',
          state_name: 'stateName1',
          language_code: 'es',
          content_html: 'text1',
          translation_html: 'texto1',
          data_format: 'html',
        },
        files: {},
      };
      spyOn(translateTextService, 'init').and.callThrough();
      component.ngOnInit();
      tick();

      const sampleStateWiseContentMapping = {
        stateName1: {contentId1: getContentTranslatableItemWithText('text1')},
        stateName2: {
          contentId2: {
            content_format: 'unicode',
            content_value: 'input',
            content_type: 'interaction',
            interaction_id: 'TextInput',
            rule_type: null,
          },
          contentId3: {
            content_format: 'unicode',
            content_value: 'Continue',
            content_type: 'ca',
            interaction_id: 'Continue',
            rule_type: null,
          },
          contentId4: {
            content_format: 'set_of_normalized_string',
            content_value: ['answer1', 'answer2', 'answer3'],
            content_type: 'rule',
            interaction_id: 'TextInput',
            rule_type: 'Contains',
          },
        },
      };

      const req = httpTestingController.expectOne(
        '/gettranslatabletexthandler?exp_id=1&language_code=es'
      );
      expect(req.request.method).toEqual('GET');
      req.flush({
        state_names_to_content_id_mapping: sampleStateWiseContentMapping,
        version: 1,
      });
      flushMicrotasks();
      component.activeWrittenTranslation = 'texto1';
    }));

    it('should remove paragraph error', fakeAsync(() => {
      component.hadCopyParagraphError = true;

      component.suggestTranslatedText();
      tick();

      const req = httpTestingController.expectOne('/suggestionhandler/');
      expect(component.hadCopyParagraphError).toEqual(false);
      expect(req.request.method).toEqual('POST');
      expect(req.request.body.getAll('payload')[0]).toEqual(
        JSON.stringify(expectedPayload)
      );
      req.flush({});
      flushMicrotasks();
    }));

    it('should correctly submit a translation suggestion and continue when more are available', fakeAsync(() => {
      spyOn(component.activeModal, 'close');
      spyOn(component, 'resetEditor');
      component.moreAvailable = true;

      component.suggestTranslatedText();
      tick();

      const req = httpTestingController.expectOne('/suggestionhandler/');
      expect(req.request.method).toEqual('POST');
      expect(req.request.body.getAll('payload')[0]).toEqual(
        JSON.stringify(expectedPayload)
      );
      req.flush({});
      flushMicrotasks();

      expect(component.resetEditor).toHaveBeenCalled();
      expect(component.activeModal.close).not.toHaveBeenCalled();
    }));

    describe('when already uploading a translation', () => {
      it('should not submit the translation', fakeAsync(() => {
        spyOn(translateTextService, 'suggestTranslatedText').and.callThrough();
        spyOn(
          imageLocalStorageService,
          'getFilenameToBase64MappingAsync'
        ).and.returnValue(Promise.resolve({}));

        component.suggestTranslatedText();
        component.uploadingTranslation = true;
        component.suggestTranslatedText();
        tick();

        const req = httpTestingController.expectOne('/suggestionhandler/');
        expect(req.request.method).toEqual('POST');
        expect(req.request.body.getAll('payload')[0]).toEqual(
          JSON.stringify(expectedPayload)
        );
        req.flush({});
        flushMicrotasks();
        expect(
          translateTextService.suggestTranslatedText
        ).toHaveBeenCalledTimes(1);
      }));
    });

    describe('when skipping translations', () => {
      it('should update activeContentType', fakeAsync(() => {
        component.skipActiveTranslation();
        tick();
        expect(component.activeContentType).toBe('TextInput interaction');
        component.skipActiveTranslation();
        tick();
        expect(component.activeContentType).toBe('label');
        component.skipActiveTranslation();
        tick();
        expect(component.activeContentType).toBe('input rule');
      }));
    });

    describe('when suggesting the last available text', () => {
      beforeEach(fakeAsync(() => {
        expectedPayload = {
          suggestion_type: 'translate_content',
          target_type: 'exploration',
          description: 'Adds translation',
          target_id: '1',
          target_version_at_submission: 1,
          change_cmd: {
            cmd: 'add_written_translation',
            content_id: 'contentId4',
            state_name: 'stateName2',
            language_code: 'es',
            content_html: ['answer1', 'answer2', 'answer3'],
            translation_html: ['answero1', 'answero2', 'answero3'],
            data_format: 'set_of_normalized_string',
          },
          files: {},
        };

        mockModalRef.result = Promise.resolve();

        component.skipActiveTranslation();
        tick();
        component.skipActiveTranslation();
        tick();
        component.skipActiveTranslation();
        tick();

        component.activeWrittenTranslation = [
          'answero1',
          'answero2',
          'answero3',
        ];
        component.moreAvailable = false;
      }));

      it('should close the modal', fakeAsync(() => {
        spyOn(component.activeModal, 'close');
        spyOn(
          imageLocalStorageService,
          'getFilenameToBase64MappingAsync'
        ).and.returnValue(Promise.resolve({}));

        mockModalRef.result = Promise.resolve();

        component.suggestTranslatedText();
        tick();

        const req = httpTestingController.expectOne('/suggestionhandler/');
        expect(req.request.method).toEqual('POST');
        expect(req.request.body.getAll('payload')[0]).toEqual(
          JSON.stringify(expectedPayload)
        );
        req.flush({});
        flushMicrotasks();

        expect(component.activeModal.close).toHaveBeenCalled();
      }));
    });

    it('should flush stored image data', fakeAsync(() => {
      imagesData = [
        {
          filename: 'imageFilename1',
          imageBlob: new Blob(['imageBlob1']),
        },
        {
          filename: 'imageFilename2',
          imageBlob: new Blob(['imageBlob2']),
        },
      ];
      const imageToBase64Mapping = {
        imageFilename1: 'img1Base64',
        imageFilename2: 'img2Base64',
      };
      spyOn(imageLocalStorageService, 'getStoredImagesData').and.returnValue(
        imagesData
      );
      spyOn(
        imageLocalStorageService,
        'getFilenameToBase64MappingAsync'
      ).and.returnValue(Promise.resolve(imageToBase64Mapping));

      mockModalRef.result = Promise.resolve();

      component.suggestTranslatedText();
      tick();
      flushMicrotasks();

      const req = httpTestingController.expectOne('/suggestionhandler/');
      const files = JSON.parse(req.request.body.getAll('payload')[0]).files;
      expect(req.request.method).toEqual('POST');
      expect(files.imageFilename1).toContain('img1Base64');
      expect(files.imageFilename2).toContain('img2Base64');
      req.flush({});
      flushMicrotasks();
    }));

    it('should reset the image save destination', fakeAsync(() => {
      spyOn(
        imageLocalStorageService,
        'getFilenameToBase64MappingAsync'
      ).and.returnValue(Promise.resolve({}));
      component.suggestTranslatedText();
      tick();
      let req = httpTestingController.expectOne('/suggestionhandler/');
      expect(req.request.method).toEqual('POST');
      expect(req.request.body.getAll('payload')[0]).toEqual(
        JSON.stringify(expectedPayload)
      );
      req.flush(
        {
          error: 'Error',
        },
        {
          status: 500,
          statusText: 'Internal Server Error',
        }
      );
      flushMicrotasks();
      component.suggestTranslatedText();
      tick();
      req = httpTestingController.expectOne('/suggestionhandler/');
      req.flush({});
      expect(pageContextService.getImageSaveDestination()).toBe(
        AppConstants.IMAGE_SAVE_DESTINATION_SERVER
      );
    }));

    it('should not reset the image save destination', fakeAsync(() => {
      spyOn(translateTextService, 'suggestTranslatedText').and.stub();
      spyOn(
        imageLocalStorageService,
        'getFilenameToBase64MappingAsync'
      ).and.returnValue(Promise.resolve({}));
      expect(pageContextService.getImageSaveDestination()).toBe(
        AppConstants.IMAGE_SAVE_DESTINATION_LOCAL_STORAGE
      );

      mockModalRef.result = Promise.resolve();

      component.suggestTranslatedText();
      tick();
      expect(pageContextService.getImageSaveDestination()).toBe(
        AppConstants.IMAGE_SAVE_DESTINATION_LOCAL_STORAGE
      );
    }));

    it('should register a contributor dashboard submit suggestion event', fakeAsync(() => {
      spyOn(
        siteAnalyticsService,
        'registerContributorDashboardSubmitSuggestionEvent'
      );
      spyOn(translateTextService, 'suggestTranslatedText').and.stub();

      mockModalRef.result = Promise.resolve();

      component.suggestTranslatedText();
      tick();

      expect(
        siteAnalyticsService.registerContributorDashboardSubmitSuggestionEvent
      ).toHaveBeenCalledWith('Translation');
    }));

    describe('when currently loading data', () => {
      it('should not submit the translation', () => {
        component.loadingData = true;
        spyOn(translateTextService, 'suggestTranslatedText').and.callThrough();

        component.suggestTranslatedText();

        expect(
          translateTextService.suggestTranslatedText
        ).toHaveBeenCalledTimes(0);
      });
    });

    describe('when alt text is not changed in copied images', () => {
      it('should not submit the translation', () => {
        component.textToTranslate =
          '<oppia-noninteractive-image alt-with-' +
          'value="&amp;quot;Image description&amp;quot;" caption-with-value=' +
          '"&amp;quot;Image caption&amp;quot;" filepath-with-value="&amp;quot' +
          ';img_20210129_210552_zbv0mdty94_height_54_width_490.png&amp;quot;"' +
          '></oppia-noninteractive-image>';
        component.activeWrittenTranslation =
          '<oppia-noninteractive-' +
          'image alt-with-value="&amp;quot;Image description&amp;quot;' +
          '" caption-with-value="&amp;quot;New caption&amp;quot;"' +
          ' filepath-with-value="&amp;quot;img_20210129_210552_zbv0mdty' +
          '4_height_54_width_490.png&amp;quot;"></oppia-noninteractive-image>';
        spyOn(translateTextService, 'suggestTranslatedText').and.callThrough();

        component.suggestTranslatedText();

        expect(
          translateTextService.suggestTranslatedText
        ).toHaveBeenCalledTimes(0);
      });
    });

    describe('when caption is not changed in copied images', () => {
      it('should not submit the translation', () => {
        component.textToTranslate =
          '<oppia-noninteractive-image alt-with-' +
          'value="&amp;quot;Image description&amp;quot;" caption-with-value=' +
          '"&amp;quot;Image caption&amp;quot;" filepath-with-value="&amp;quot' +
          ';img_20210129_210552_zbv0mdty94_height_54_width_490.png&amp;quot;"' +
          '></oppia-noninteractive-image>';
        component.activeWrittenTranslation =
          '<oppia-noninteractive' +
          '-image alt-with-value="&amp;quot;New description&amp;quot;"' +
          ' caption-with-value="&amp;quot;Image caption&amp;quot;"' +
          ' filepath-with-value="&amp;quot:img_20210129_210552_zbv0mdty' +
          '4_height_54_width_490.png&amp;quot;"></oppia-noninteractive-image>';
        spyOn(translateTextService, 'suggestTranslatedText').and.callThrough();

        component.suggestTranslatedText();

        expect(
          translateTextService.suggestTranslatedText
        ).toHaveBeenCalledTimes(0);
      });
    });

    describe(
      'when translation elements are not matching with the elements ' +
        'of the text to translate',
      () => {
        it('should not submit the translation', () => {
          component.textToTranslate =
            '<p>First para</p><p>Second para</p><oppia-noninteractive-math>' +
            '</oppia-noninteractive-math><oppia-noninteractive-skillreview>' +
            '</oppia-noninteractive-skillreview>';
          component.activeWrittenTranslation =
            '<p>First para</p>' +
            '<p><oppia-noninteractive-math></oppia-noninteractive-math></p>';
          spyOn(
            translateTextService,
            'suggestTranslatedText'
          ).and.callThrough();

          component.suggestTranslatedText();

          expect(
            translateTextService.suggestTranslatedText
          ).toHaveBeenCalledTimes(0);
        });
      }
    );
  });

  it('should close modal and return the new translation when updating translated text', () => {
    spyOn(activeModal, 'close');
    spyOn(component, 'canTranslatedTextBeSubmitted').and.returnValue(true);
    component.activeWrittenTranslation = 'Test translation';
    component.updateTranslatedText();

    expect(activeModal.close).toHaveBeenCalledWith('Test translation');
  });

  it('should not close modal if new translated text cannot be submitted', () => {
    spyOn(activeModal, 'close');
    component.activeWrittenTranslation = 'Test translation';
    component.updateTranslatedText();

    expect(activeModal.close).not.toHaveBeenCalled();
  });

  describe('when handling unsaved changes', () => {
    beforeEach(() => {
      component.activeWrittenTranslation = 'Some unsaved text';
    });

    describe('when skipping translation', () => {
      it('should open confirmation modal and skip on confirm', fakeAsync(() => {
        spyOn(ngbModal, 'open').and.callThrough();
        spyOn(translateTextService, 'getTextToTranslate').and.returnValue({
          text: 'next text',
          more: true,
          status: 'pending',
          translation: '',
          dataFormat: 'html',
          contentType: 'content',
        });

        component.skipActiveTranslation();
        tick();

        expect(ngbModal.open).toHaveBeenCalledWith(
          ConfirmTranslationExitModalComponent,
          {backdrop: 'static'}
        );

        mockModalRef.result = Promise.resolve();
        tick();
        flushMicrotasks();

        expect(component.activeWrittenTranslation).toBe('');
        expect(translateTextService.getTextToTranslate).toHaveBeenCalled();
      }));

      it('should open confirmation modal and not skip on cancel', fakeAsync(() => {
        const originalText = 'Some unsaved text';
        component.activeWrittenTranslation = originalText;

        spyOn(ngbModal, 'open').and.returnValue(mockModalRef);
        const getTextSpy = spyOn(translateTextService, 'getTextToTranslate');

        mockModalRef.result = Promise.reject();
        component.skipActiveTranslation();
        tick();
        expect(ngbModal.open).toHaveBeenCalledWith(
          ConfirmTranslationExitModalComponent,
          {backdrop: 'static'}
        );

        tick();
        flushMicrotasks();

        expect(component.activeWrittenTranslation).toBe(originalText);
        expect(getTextSpy).not.toHaveBeenCalled();
      }));
    });

    describe('when closing modal', () => {
      it('should open confirmation modal and close on confirm', fakeAsync(() => {
        spyOn(ngbModal, 'open').and.callThrough();
        spyOn(component.activeModal, 'close');

        component.close();
        tick();

        expect(ngbModal.open).toHaveBeenCalledWith(
          ConfirmTranslationExitModalComponent,
          {backdrop: 'static'}
        );

        mockModalRef.result = Promise.resolve();
        tick();
        flushMicrotasks();

        expect(component.activeModal.close).toHaveBeenCalled();
      }));

      it('should open confirmation modal and not close on cancel', fakeAsync(() => {
        component.activeWrittenTranslation = 'Unsaved text';

        spyOn(ngbModal, 'open').and.returnValue(mockModalRef);
        const closeSpy = spyOn(component.activeModal, 'close');

        mockModalRef.result = Promise.reject();

        component.close();
        tick();

        expect(ngbModal.open).toHaveBeenCalledWith(
          ConfirmTranslationExitModalComponent,
          {backdrop: 'static'}
        );

        tick();
        flushMicrotasks();

        expect(closeSpy).not.toHaveBeenCalled();
      }));
    });

    describe('when handling unsaved changes when browser tab/window is closed', () => {
      interface MockWindow {
        addEventListener: jasmine.Spy;
        removeEventListener: jasmine.Spy;
      }

      let mockWindow: MockWindow;
      let mockEvent: jasmine.SpyObj<MockBeforeUnloadEvent>;
      let translationLanguageService: TranslationLanguageService;

      beforeEach(() => {
        mockPlatformFeatureService = new MockPlatformFeatureService();
        TestBed.resetTestingModule();
        mockWindow = {
          addEventListener: jasmine.createSpy('addEventListener'),
          removeEventListener: jasmine.createSpy('removeEventListener'),
        };

        mockEvent = jasmine.createSpyObj<MockBeforeUnloadEvent>(
          'mockBeforeUnloadEvent',
          ['preventDefault'],
          {returnValue: ''}
        );

        TestBed.configureTestingModule({
          imports: [HttpClientTestingModule],
          declarations: [
            TranslationModalComponent,
            WrapTextWithEllipsisPipe,
            ConfirmTranslationExitModalComponent,
            ConfirmFormulaAsTextModalComponent,
            TranslationModalUneditedConfirmationModalComponent,
            MockTranslatePipe,
          ],
          providers: [
            NgbActiveModal,
            TranslationLanguageService,
            {
              provide: ChangeDetectorRef,
              useValue: changeDetectorRef,
            },
            {
              provide: NgbModal,
              useValue: {
                open: () => mockModalRef,
              },
            },
            {
              provide: ConfirmTranslationExitModalComponent,
              useClass: MockConfirmTranslationExitModal,
            },
            {
              provide: WindowRef,
              useValue: {nativeWindow: mockWindow},
            },
            {
              provide: TranslateTextService,
              useValue: {
                init: (
                  expId: string,
                  languageCode: string,
                  successCallback: () => void
                ) => {
                  successCallback();
                },
                getTextToTranslate: () => ({
                  text: 'Sample text',
                  more: true,
                  status: 'active',
                  translation: '',
                  dataFormat: 'html',
                  contentType: 'content',
                }),
                getPreviousTextToTranslate: () => ({
                  text: 'Previous text',
                  more: true,
                  status: 'active',
                  translation: '',
                  dataFormat: 'html',
                  contentType: 'content',
                }),
              },
            },
            {
              provide: UserService,
              useValue: {
                getUserContributionRightsDataAsync: () =>
                  Promise.resolve({
                    can_submit_translation_for_language_codes: [],
                    can_review_translation_for_language_codes: ['ar'],
                  }),
                getUserInfoAsync: () =>
                  Promise.resolve({
                    username: 'test',
                    isLoggedIn: true,
                  }),
              },
            },
            {
              provide: PageContextService,
              useValue: {
                setImageSaveDestinationToLocalStorage: () => {},
                setCustomEntityContext: () => {},
                resetImageSaveDestination: () => {},
                getEntityType: () => 'exploration',
                getEntityId: () => '1',
                getImageSaveDestination: () => 'localStorage',
              },
            },
            {
              provide: PlatformFeatureService,
              useValue: mockPlatformFeatureService,
            },
          ],
          schemas: [NO_ERRORS_SCHEMA],
        });

        fixture = TestBed.createComponent(TranslationModalComponent);
        component = fixture.componentInstance;
        component.opportunity = opportunity;
        translationLanguageService = TestBed.inject(TranslationLanguageService);
        translationLanguageService.setActiveLanguageCode('es');
      });

      it('should have beforeUnloadHandler initialized as a function returning undefined', fakeAsync(() => {
        component.ngOnInit();
        tick();
        const handler = mockWindow.addEventListener.calls.argsFor(0)[1];
        expect(handler(mockEvent)).toBeUndefined();
      }));

      it('should initialize beforeUnloadHandler to return undefined by default', fakeAsync(() => {
        component.ngOnInit();
        tick();

        const handler = mockWindow.addEventListener.calls.argsFor(0)[1];

        component.activeWrittenTranslation = '';
        expect(handler(mockEvent)).toBeUndefined();
      }));

      it('should add beforeunload event listener on init', fakeAsync(() => {
        component.ngOnInit();
        tick();
        expect(mockWindow.addEventListener).toHaveBeenCalledWith(
          'beforeunload',
          jasmine.any(Function)
        );
      }));

      it('should remove beforeunload event listener on destroy', fakeAsync(() => {
        component.ngOnInit();
        tick();
        const handler = mockWindow.addEventListener.calls.argsFor(0)[1];
        component.ngOnDestroy();
        expect(mockWindow.removeEventListener).toHaveBeenCalledWith(
          'beforeunload',
          handler
        );
      }));

      it('should not show confirmation dialog when there are no unsaved changes', fakeAsync(() => {
        component.ngOnInit();
        tick();
        const handler = mockWindow.addEventListener.calls.argsFor(0)[1];
        component.activeWrittenTranslation = '';
        handler(mockEvent);
        expect(mockEvent.preventDefault).not.toHaveBeenCalled();
        expect(mockEvent.returnValue).toBe('');
      }));

      it('should show confirmation dialog when there are unsaved changes', fakeAsync(() => {
        component.ngOnInit();
        tick();
        const handler = mockWindow.addEventListener.calls.argsFor(0)[1];
        component.activeWrittenTranslation = 'Some unsaved text';
        handler(mockEvent);
        expect(mockEvent.preventDefault).toHaveBeenCalled();
        expect(mockEvent.returnValue).toBe('');
      }));
    });

    describe('when no unsaved changes', () => {
      beforeEach(() => {
        component.activeWrittenTranslation = '';
      });

      it('should skip without showing confirmation modal', fakeAsync(() => {
        spyOn(ngbModal, 'open');
        spyOn(translateTextService, 'getTextToTranslate').and.returnValue({
          text: 'next text',
          more: true,
          status: 'pending',
          translation: '',
          dataFormat: 'html',
          contentType: 'content',
        });

        component.skipActiveTranslation();
        tick();

        expect(ngbModal.open).not.toHaveBeenCalled();
        expect(translateTextService.getTextToTranslate).toHaveBeenCalled();
      }));

      it('should close without showing confirmation modal', fakeAsync(() => {
        spyOn(ngbModal, 'open');
        spyOn(component.activeModal, 'close');

        component.close();
        tick();

        expect(ngbModal.open).not.toHaveBeenCalled();
        expect(component.activeModal.close).toHaveBeenCalled();
      }));
    });

    describe('isFormulaAsText', () => {
      it('should return true when math formulas exist in RTL language', () => {
        spyOn(
          translationLanguageService,
          'getActiveLanguageDirection'
        ).and.returnValue('rtl');
        // MathFormulaDetectionService will be called here. We just need to mock it if we injected it, but it's easier to just check the result since we didn't mock it.
        expect(component.isFormulaAsText('3 + 6 = 9')).toBe(true);
      });

      it('should return false when language direction is not rtl, even if formula exists', () => {
        spyOn(
          translationLanguageService,
          'getActiveLanguageDirection'
        ).and.returnValue('ltr');
        expect(component.isFormulaAsText('3 + 6 = 9')).toBe(false);
      });
    });

    describe('when saving or submitting formula as text in RTL', () => {
      beforeEach(() => {
        component.loadingData = false;
        spyOn(
          translationLanguageService,
          'getActiveLanguageDirection'
        ).and.returnValue('rtl');
      });

      it('should open confirmation modal and proceed on confirm during suggestTranslatedText', fakeAsync(() => {
        component.activeWrittenTranslation = '2 + 2 = 4';
        spyOn(ngbModal, 'open').and.returnValue(mockModalRef);
        const suggestSpy = spyOn(translateTextService, 'suggestTranslatedText');

        mockModalRef.result = Promise.resolve();
        component.suggestTranslatedText();
        tick();

        expect(ngbModal.open).toHaveBeenCalledWith(
          ConfirmFormulaAsTextModalComponent,
          {backdrop: 'static'}
        );
        flushMicrotasks();
        expect(suggestSpy).toHaveBeenCalled();
      }));

      it('should open confirmation modal and not proceed on cancel during suggestTranslatedText', fakeAsync(() => {
        component.activeWrittenTranslation = '2 + 2 = 4';
        spyOn(ngbModal, 'open').and.returnValue(mockModalRef);
        const suggestSpy = spyOn(translateTextService, 'suggestTranslatedText');

        mockModalRef.result = Promise.reject();
        component.suggestTranslatedText();
        tick();

        expect(ngbModal.open).toHaveBeenCalledWith(
          ConfirmFormulaAsTextModalComponent,
          {backdrop: 'static'}
        );
        flushMicrotasks();
        expect(suggestSpy).not.toHaveBeenCalled();
      }));

      it('should open confirmation modal and close on confirm during updateTranslatedText', fakeAsync(() => {
        component.activeWrittenTranslation = '2 + 2 = 4';
        spyOn(ngbModal, 'open').and.returnValue(mockModalRef);
        spyOn(component.activeModal, 'close');

        mockModalRef.result = Promise.resolve();
        component.updateTranslatedText();
        tick();

        expect(ngbModal.open).toHaveBeenCalledWith(
          ConfirmFormulaAsTextModalComponent,
          {backdrop: 'static'}
        );
        flushMicrotasks();
        expect(component.activeModal.close).toHaveBeenCalledWith('2 + 2 = 4');
      }));

      it('should open confirmation modal and not close on cancel during updateTranslatedText', fakeAsync(() => {
        component.activeWrittenTranslation = '2 + 2 = 4';
        spyOn(ngbModal, 'open').and.returnValue(mockModalRef);
        spyOn(component.activeModal, 'close');

        mockModalRef.result = Promise.reject();
        component.updateTranslatedText();
        tick();

        expect(ngbModal.open).toHaveBeenCalledWith(
          ConfirmFormulaAsTextModalComponent,
          {backdrop: 'static'}
        );
        flushMicrotasks();
        expect(component.activeModal.close).not.toHaveBeenCalled();
      }));
    });

    describe('toggleMathWarning', () => {
      it('should toggle mathWarningIsMinimized', () => {
        expect(component.mathWarningIsMinimized).toBe(false);
        component.toggleMathWarning();
        expect(component.mathWarningIsMinimized).toBe(true);
        component.toggleMathWarning();
        expect(component.mathWarningIsMinimized).toBe(false);
      });
    });
  });

  describe('when validating exploration title length', () => {
    it('should set hasLengthValidationError if title length exceeds 36 characters', () => {
      translateTextService.activeContentId = 'exploration_title';
      component.textToTranslate = 'Original title';

      component.updateHtml(
        'This translation of the exploration title is way too long and should be rejected'
      );
      expect(component.hasLengthValidationError).toBe(true);
      expect(component.lengthValidationErrorMessage).toBe(
        'Translation exceeds the allowed character limit. The translation for the above content must be 36 characters or fewer.'
      );
      expect(component.hasSubmitValidationErrors()).toBe(true);
    });

    it('should not set hasLengthValidationError if title length is 36 characters or fewer', () => {
      translateTextService.activeContentId = 'exploration_title';
      component.textToTranslate = 'Original title';

      component.updateHtml('Short title');
      expect(component.hasLengthValidationError).toBe(false);
      expect(component.lengthValidationErrorMessage).toBe('');
      expect(component.hasSubmitValidationErrors()).toBe(false);
    });
  });

  describe('when validating topic metadata length', () => {
    it('should reject a topic name over the allowed length', () => {
      translateTextService.activeContentId = 'topic_name';
      component.textToTranslate = 'Original topic name';

      component.updateHtml(
        'A'.repeat(AppConstants.MAX_CHARS_IN_TOPIC_NAME + 1)
      );

      expect(component.hasLengthValidationError).toBe(true);
      expect(component.hasSubmitValidationErrors()).toBe(true);
    });

    it('should reject a topic description over the allowed length', () => {
      translateTextService.activeContentId = 'topic_description';
      component.textToTranslate = 'Original topic description';

      component.updateHtml(
        'A'.repeat(AppConstants.MAX_CHARS_IN_TOPIC_DESCRIPTION + 1)
      );

      expect(component.hasLengthValidationError).toBe(true);
      expect(component.hasSubmitValidationErrors()).toBe(true);
    });

    it('should accept a topic description within the allowed length', () => {
      translateTextService.activeContentId = 'topic_description';
      component.textToTranslate = 'Original topic description';

      component.updateHtml('Translated description');

      expect(component.hasLengthValidationError).toBe(false);
    });
  });

  describe('when checking for validation errors with auto-translated RTE components', () => {
    it('should return true if rteComponentsNeedingConfirmation is non-empty', () => {
      component.rteComponentsNeedingConfirmation = [
        {componentId: 'image', key: 'image:["Imagen",""]'},
      ];
      expect(component.hasSubmitValidationErrors()).toBe(true);
    });

    it('should return false once rteComponentsNeedingConfirmation is cleared', () => {
      component.rteComponentsNeedingConfirmation = [];
      component.hasImgTextError = false;
      component.hasIncompleteTranslationError = false;
      component.hasLengthValidationError = false;
      expect(component.hasSubmitValidationErrors()).toBe(false);
    });
  });

  describe('getRteComponentConfigId', () => {
    it('should allow worked examples when translating a skill', () => {
      component.opportunity = {
        ...opportunity,
        entityType: AppConstants.ENTITY_TYPE.SKILL,
      };

      expect(component.getRteComponentConfigId()).toBe(
        'SKILL_AND_STUDY_GUIDE_EDITOR_COMPONENTS'
      );
    });

    it('should use the lesson components for other entities', () => {
      component.opportunity = {
        ...opportunity,
        entityType: AppConstants.ENTITY_TYPE.EXPLORATION,
      };

      expect(component.getRteComponentConfigId()).toBe(
        'CURATED_LESSON_COMPONENTS'
      );
    });

    it('should use the lesson components when modifying a translation', () => {
      component.opportunity = {
        ...opportunity,
        entityType: AppConstants.ENTITY_TYPE.SKILL,
      };
      component.modifyTranslationOpportunity = {
        id: 'skillId',
        contentId: 'content_0',
        heading: 'Update Translation',
        subheading: 'Explanation',
        textToTranslate: 'Current content in English.',
        currentContentTranslation: TranslatedContent.createFromBackendDict({
          content_value: 'Current translated content.',
          content_format: 'html',
          needs_update: false,
        }),
      };

      expect(component.getRteComponentConfigId()).toBe(
        'CURATED_LESSON_COMPONENTS'
      );
    });
  });

  describe('when getting formatted content type', () => {
    it('should correctly format content type and content ID', () => {
      expect(component.getFormattedContentType()).toBe('');
      expect(
        component.getFormattedContentType('metadata', null, 'exploration_title')
      ).toBe('title');
      expect(
        component.getFormattedContentType(
          'metadata',
          null,
          'exploration_objective'
        )
      ).toBe('objective');
      expect(
        component.getFormattedContentType('metadata', null, 'exploration_tag_0')
      ).toBe('tag');
      expect(
        component.getFormattedContentType('metadata', null, 'topic_name')
      ).toBe('topic name');
      expect(
        component.getFormattedContentType('metadata', null, 'topic_description')
      ).toBe('topic description');
      expect(component.getFormattedContentType('metadata', null, 'other')).toBe(
        'metadata'
      );
      expect(
        component.getFormattedContentType('interaction', 'TextInput')
      ).toBe('TextInput interaction');
      expect(component.getFormattedContentType('ca')).toBe('label');
      expect(component.getFormattedContentType('rule')).toBe('input rule');
      expect(component.getFormattedContentType('content')).toBe('content');
      // A skill's content types are stored under the name of the field they
      // came from, and are spelled out for the contributor.
      expect(component.getFormattedContentType('skill_description')).toBe(
        'skill description'
      );
      expect(component.getFormattedContentType('skill_explanation')).toBe(
        'skill explanation'
      );
      expect(component.getFormattedContentType('misconception_feedback')).toBe(
        'misconception feedback'
      );
    });
  });

  describe('Auto-translate button permissions', () => {
    beforeEach(() => {
      spyOn(translateTextService, 'init').and.stub();
      spyOn(component, 'computeTranslationEditorOverflowState').and.stub();
      spyOn(component, 'computePanelOverflowState').and.stub();
      component.activeDataFormat = 'html';
      component.textToTranslate = '<p>Hello</p>';
      component.loadingData = false;
    });

    const expectAutoTranslateToBeHidden = (
      submittableLanguageCodes: string[],
      reviewableLanguageCodes: string[]
    ): void => {
      getUserContributionRightsDataAsyncSpy.and.returnValue(
        Promise.resolve({
          can_suggest_questions: false,
          can_submit_translation_for_language_codes: submittableLanguageCodes,
          can_review_translation_for_language_codes: reviewableLanguageCodes,
          can_review_voiceover_for_language_codes: [],
          can_review_questions: false,
        })
      );

      fixture.detectChanges();
      flushMicrotasks();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.e2e-test-auto-translate-button')
      ).toBeNull();
    };

    it('should hide Auto-translate without translation rights', fakeAsync(() => {
      expectAutoTranslateToBeHidden([], []);
    }));

    it('should hide Auto-translate with rights in another language', fakeAsync(() => {
      expectAutoTranslateToBeHidden(['hi'], []);
    }));

    it('should hide Auto-translate with reviewer rights only', fakeAsync(() => {
      expectAutoTranslateToBeHidden([], ['es']);
    }));

    it('should hide Auto-translate when loading available languages fails', fakeAsync(() => {
      (
        translateTextBackendApiService.getAutomaticTranslationLanguagesAsync as jasmine.Spy
      ).and.returnValue(Promise.reject(new Error('Failed to load languages.')));

      expectAutoTranslateToBeHidden(['es'], []);
    }));

    it('should hide Auto-translate when the active language is unavailable', fakeAsync(() => {
      (
        translateTextBackendApiService.getAutomaticTranslationLanguagesAsync as jasmine.Spy
      ).and.returnValue(Promise.resolve(['hi']));

      expectAutoTranslateToBeHidden(['es'], []);
    }));

    it('should show Auto-translate only after active-language rights load', fakeAsync(() => {
      getUserContributionRightsDataAsyncSpy.and.returnValue(
        Promise.resolve({
          can_suggest_questions: false,
          can_submit_translation_for_language_codes: ['es'],
          can_review_translation_for_language_codes: [],
          can_review_voiceover_for_language_codes: [],
          can_review_questions: false,
        })
      );
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector('.e2e-test-auto-translate-button')
      ).toBeNull();

      flushMicrotasks();
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector('.e2e-test-auto-translate-button')
      ).not.toBeNull();

      component.activeLanguageCode = 'hi';
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector('.e2e-test-auto-translate-button')
      ).toBeNull();

      component.activeLanguageCode = 'es';
      spyOnProperty(mockPlatformFeatureService, 'status').and.returnValue({
        EnableTranslationOppsWithNewOppModels: {isEnabled: false},
        EnableAutomaticTranslationSuggestions: {isEnabled: false},
      });
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector('.e2e-test-auto-translate-button')
      ).toBeNull();
    }));
  });

  describe('generateTranslation', () => {
    it('should generate translation successfully', fakeAsync(() => {
      component.activeDataFormat = 'html';
      component.textToTranslate = 'hello';
      component.activeLanguageCode = 'es';
      spyOn(
        translateTextBackendApiService,
        'getMachineTranslationAsync'
      ).and.returnValue(
        Promise.resolve({
          translated_text: '<p>hola</p>',
          translation_provider: 'Google',
        })
      );

      component.generateTranslation();

      expect(component.isGeneratingTranslation).toBeTrue();
      // Flush the main translation call and the subsequent
      // translateRteComponentFields call (no RTE elements, so it returns
      // immediately without extra API calls).
      flushMicrotasks();

      expect(
        translateTextBackendApiService.getMachineTranslationAsync
      ).toHaveBeenCalledWith('hello', 'en', 'es');
      expect(component.isGeneratingTranslation).toBe(false);
      expect(component.activeWrittenTranslation).toBe('<p>hola</p>');
      expect(component.autoGenerationProvider).toBe('Google');
    }));
  });

  describe('when replacing a translation that was already typed', () => {
    beforeEach(() => {
      component.activeDataFormat = 'html';
      component.textToTranslate = 'hello';
      component.activeLanguageCode = 'es';
      component.activeWrittenTranslation = '<p>My translation</p>';
      spyOn(
        translateTextBackendApiService,
        'getMachineTranslationAsync'
      ).and.returnValue(
        Promise.resolve({
          translated_text: '<p>Generated translation</p>',
          translation_provider: 'Google',
        })
      );
    });

    it('should replace the text when the contributor agrees', fakeAsync(() => {
      const openModalSpy = spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {},
        result: Promise.resolve('replace'),
      } as NgbModalRef);

      component.generateTranslation();
      flushMicrotasks();

      expect(openModalSpy).toHaveBeenCalledWith(
        AutoTranslationConfirmationModalComponent,
        {size: 'xl', centered: true}
      );
      expect(component.activeWrittenTranslation).toBe(
        '<p>Generated translation</p>'
      );
      expect(component.isTranslationAutoGenerated).toBeTrue();
      expect(component.autoGenerationProvider).toBe('Google');
    }));

    it('should keep the text and its confirmations when the contributor keeps it', fakeAsync(() => {
      const pendingComponents = [
        {componentId: 'image', key: 'image:["Imagen",""]'},
      ];
      component.rteComponentsNeedingConfirmation = pendingComponents;
      const editor = document.createElement('div');
      const editorText = document.createTextNode('My translation');
      editor.appendChild(editorText);
      const editorRange = document.createRange();
      editorRange.setStart(editorText, 3);
      const editorSelection = {
        removeAllRanges: jasmine.createSpy('removeAllRanges'),
        addRange: jasmine.createSpy('addRange'),
      };
      mockWindow.document = {querySelector: () => editor};
      mockWindow.getSelection = jasmine
        .createSpy('getSelection')
        .and.returnValue(editorSelection);
      spyOn(editor, 'focus');
      // eslint-disable-next-line dot-notation
      component['translationEditorSelection'] = editorRange;
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {},
        result: Promise.resolve('keep'),
      } as NgbModalRef);

      component.generateTranslation();
      flushMicrotasks();

      expect(component.activeWrittenTranslation).toBe('<p>My translation</p>');
      expect(component.isTranslationAutoGenerated).toBeFalse();
      expect(component.rteComponentsNeedingConfirmation).toBe(
        pendingComponents
      );
      expect(editor.focus).toHaveBeenCalled();
      expect(editorSelection.removeAllRanges).toHaveBeenCalled();
      expect(editorSelection.addRange).toHaveBeenCalledWith(editorRange);
    }));

    it('should keep the text when the modal is dismissed', fakeAsync(() => {
      mockWindow.document = {querySelector: () => null};
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {},
        result: Promise.reject(),
      } as NgbModalRef);

      component.generateTranslation();
      flushMicrotasks();

      expect(component.activeWrittenTranslation).toBe('<p>My translation</p>');
      // eslint-disable-next-line dot-notation
      expect(component['translationEditorSelection']).toBeNull();
    }));
  });

  describe('translateRteComponentFields', () => {
    it('should skip an RTE field whose value is not valid JSON', fakeAsync(() => {
      const html =
        '<oppia-noninteractive-image alt-with-value="not valid json"' +
        ' caption-with-value="&amp;quot;Cat photo&amp;quot;"' +
        ' filepath-with-value="&amp;quot;img.svg&amp;quot;">' +
        '</oppia-noninteractive-image>';
      spyOn(
        translateTextBackendApiService,
        'getMachineTranslationAsync'
      ).and.returnValue(
        Promise.resolve({
          translated_text: 'Foto de gato',
          translation_provider: 'Google',
        })
      );

      let result: string = '';
      // eslint-disable-next-line dot-notation
      component['translateRteComponentFields'](html, 'en', 'es').then(r => {
        result = r;
      });
      flushMicrotasks();

      // Only the caption is sent for translation, since the alt text could
      // not be decoded.
      expect(
        translateTextBackendApiService.getMachineTranslationAsync
      ).toHaveBeenCalledOnceWith('Cat photo', 'en', 'es');
      expect(result).toContain('Foto de gato');
      expect(result).toContain('alt-with-value="not valid json"');
    }));

    it(
      'should translate alt and caption of an image RTE component and add ' +
        'image to rteComponentsNeedingConfirmation',
      fakeAsync(() => {
        const encodedAlt = '&amp;quot;A cat on a mat&amp;quot;';
        const encodedCaption = '&amp;quot;Cat photo&amp;quot;';
        const html =
          '<p>Text</p>' +
          `<oppia-noninteractive-image alt-with-value="${encodedAlt}"` +
          ` caption-with-value="${encodedCaption}"` +
          ' filepath-with-value="&amp;quot;img.svg&amp;quot;">' +
          '</oppia-noninteractive-image>';

        spyOn(
          translateTextBackendApiService,
          'getMachineTranslationAsync'
        ).and.returnValues(
          Promise.resolve({
            translated_text: 'Un gato sobre una esterilla',
            translation_provider: 'Google',
          }),
          Promise.resolve({
            translated_text: 'Foto de gato',
            translation_provider: 'Google',
          })
        );

        let result: string = '';
        // eslint-disable-next-line dot-notation
        component['translateRteComponentFields'](html, 'en', 'es').then(r => {
          result = r;
        });
        flushMicrotasks();

        expect(
          translateTextBackendApiService.getMachineTranslationAsync
        ).toHaveBeenCalledWith('A cat on a mat', 'en', 'es');
        expect(
          translateTextBackendApiService.getMachineTranslationAsync
        ).toHaveBeenCalledWith('Cat photo', 'en', 'es');
        expect(result).toContain('Un gato sobre una esterilla');
        expect(result).toContain('Foto de gato');
        expect(component.rteComponentsNeedingConfirmation).toEqual([
          {
            componentId: 'image',
            key: 'image:["Un gato sobre una esterilla","Foto de gato"]',
          },
        ]);
      })
    );

    it(
      'should translate text-with-value for link and skillreview components ' +
        'and update rteComponentsNeedingConfirmation',
      fakeAsync(() => {
        const encodedLinkText = '&amp;quot;Click here&amp;quot;';
        const encodedSkillText = '&amp;quot;Learn more&amp;quot;';
        const html =
          `<oppia-noninteractive-link text-with-value="${encodedLinkText}"` +
          ' url-with-value="&amp;quot;https://example.com&amp;quot;">' +
          '</oppia-noninteractive-link>' +
          `<oppia-noninteractive-skillreview text-with-value="${encodedSkillText}"` +
          ' skill_id-with-value="&amp;quot;skill1&amp;quot;">' +
          '</oppia-noninteractive-skillreview>';

        spyOn(
          translateTextBackendApiService,
          'getMachineTranslationAsync'
        ).and.returnValues(
          Promise.resolve({
            translated_text: 'Haz clic aquí',
            translation_provider: 'Google',
          }),
          Promise.resolve({
            translated_text: 'Aprende más',
            translation_provider: 'Google',
          })
        );

        let result: string = '';
        // eslint-disable-next-line dot-notation
        component['translateRteComponentFields'](html, 'en', 'es').then(r => {
          result = r;
        });
        flushMicrotasks();

        expect(result).toContain('Haz clic aquí');
        expect(result).toContain('Aprende más');
        expect(
          component.rteComponentsNeedingConfirmation.map(c => c.componentId)
        ).toEqual(['link', 'skillreview']);
      })
    );

    it(
      'should return HTML unchanged and clear rteComponentsNeedingConfirmation ' +
        'when there are no translatable RTE fields',
      fakeAsync(() => {
        const html = '<p>Simple paragraph with no RTE components.</p>';
        component.rteComponentsNeedingConfirmation = [
          {componentId: 'image', key: 'image:["Imagen",""]'},
        ];

        spyOn(translateTextBackendApiService, 'getMachineTranslationAsync');

        let result: string = '';
        // eslint-disable-next-line dot-notation
        component['translateRteComponentFields'](html, 'en', 'es').then(r => {
          result = r;
        });
        flushMicrotasks();

        expect(result).toBe(html);
        expect(
          translateTextBackendApiService.getMachineTranslationAsync
        ).not.toHaveBeenCalled();
        // Components that were waiting for confirmation are cleared.
        expect(component.rteComponentsNeedingConfirmation).toEqual([]);
      })
    );

    it('should fall back to original text when translation API call fails for a field', fakeAsync(() => {
      const encodedAlt = '&amp;quot;A cat&amp;quot;';
      const html =
        `<oppia-noninteractive-image alt-with-value="${encodedAlt}"` +
        ' filepath-with-value="&amp;quot;img.svg&amp;quot;">' +
        '</oppia-noninteractive-image>';

      spyOn(
        translateTextBackendApiService,
        'getMachineTranslationAsync'
      ).and.returnValue(Promise.reject('network error'));

      let result: string = '';
      // eslint-disable-next-line dot-notation
      component['translateRteComponentFields'](html, 'en', 'es').then(r => {
        result = r;
      });
      flushMicrotasks();

      expect(result).toContain('A cat');
      // The original text is kept, so the image does not need to be
      // confirmed.
      expect(component.rteComponentsNeedingConfirmation).toEqual([]);
    }));

    it('should track two images and a worked example separately', fakeAsync(() => {
      const html =
        '<oppia-noninteractive-image alt-with-value="&amp;quot;Cat&amp;quot;"' +
        ' filepath-with-value="&amp;quot;cat.svg&amp;quot;">' +
        '</oppia-noninteractive-image>' +
        '<oppia-noninteractive-image alt-with-value="&amp;quot;Dog&amp;quot;"' +
        ' filepath-with-value="&amp;quot;dog.svg&amp;quot;">' +
        '</oppia-noninteractive-image>' +
        '<oppia-noninteractive-workedexample' +
        ' question-with-value="&amp;quot;Question&amp;quot;"' +
        ' answer-with-value="&amp;quot;&amp;quot;">' +
        '</oppia-noninteractive-workedexample>';
      spyOn(
        translateTextBackendApiService,
        'getMachineTranslationAsync'
      ).and.callFake((text: string) =>
        Promise.resolve({
          translated_text: 'es: ' + text,
          translation_provider: 'Google',
        })
      );

      // eslint-disable-next-line dot-notation
      component['translateRteComponentFields'](html, 'en', 'es');
      flushMicrotasks();

      expect(component.rteComponentsNeedingConfirmation).toEqual([
        {componentId: 'image', key: 'image:["es: Cat",""]'},
        {componentId: 'image', key: 'image:["es: Dog",""]'},
        {
          componentId: 'workedexample',
          key: 'workedexample:["es: Question",""]',
        },
      ]);
      expect(component.getUnconfirmedRteComponentLabels()).toEqual([
        'image (2)',
        'worked example',
      ]);
    }));
  });

  describe('getUnconfirmedRteComponentLabels', () => {
    it('should return human-readable labels for component IDs in the set', () => {
      component.rteComponentsNeedingConfirmation = [
        'image',
        'link',
        'skillreview',
        'workedexample',
        'collapsible',
      ].map(componentId => ({componentId, key: componentId + ':[]'}));
      const labels = component.getUnconfirmedRteComponentLabels();
      expect(labels).toContain('image');
      expect(labels).toContain('link');
      expect(labels).toContain('concept card');
      expect(labels).toContain('worked example');
      expect(labels).toContain('collapsible block');
    });

    it('should return empty array when no components need confirmation', () => {
      component.rteComponentsNeedingConfirmation = [];
      expect(component.getUnconfirmedRteComponentLabels()).toEqual([]);
    });

    it('should fall back to the raw ID for unknown component types', () => {
      component.rteComponentsNeedingConfirmation = [
        {componentId: 'video', key: 'video:[]'},
      ];
      expect(component.getUnconfirmedRteComponentLabels()).toEqual(['video']);
    });
  });

  describe('generateTranslation', () => {
    it('should handle error when generating translation', fakeAsync(() => {
      const alertsSpy = spyOn(alertsService, 'addWarning');
      component.activeDataFormat = 'html';
      component.textToTranslate = 'hello';
      component.activeLanguageCode = 'es';
      spyOn(
        translateTextBackendApiService,
        'getMachineTranslationAsync'
      ).and.returnValue(Promise.reject('error'));

      component.generateTranslation();

      expect(component.isGeneratingTranslation).toBe(true);
      flushMicrotasks();

      expect(
        translateTextBackendApiService.getMachineTranslationAsync
      ).toHaveBeenCalledWith('hello', 'en', 'es');
      expect(component.isGeneratingTranslation).toBe(false);
      expect(alertsSpy).toHaveBeenCalledWith('Failed to generate translation.');
    }));

    it('should handle specific error message from backend when generating translation', fakeAsync(() => {
      const alertsSpy = spyOn(alertsService, 'addWarning');
      component.activeDataFormat = 'html';
      component.textToTranslate = 'hello';
      component.activeLanguageCode = 'es';
      spyOn(
        translateTextBackendApiService,
        'getMachineTranslationAsync'
      ).and.returnValue(
        Promise.reject({
          error: {
            error:
              'You do not have permission to submit translations for this language.',
          },
        })
      );

      component.generateTranslation();

      expect(component.isGeneratingTranslation).toBe(true);
      flushMicrotasks();

      expect(
        translateTextBackendApiService.getMachineTranslationAsync
      ).toHaveBeenCalledWith('hello', 'en', 'es');
      expect(component.isGeneratingTranslation).toBe(false);
      expect(alertsSpy).toHaveBeenCalledWith(
        'You do not have permission to submit translations for this language.'
      );
    }));

    it('should not generate translation if already generating', () => {
      component.isGeneratingTranslation = true;
      spyOn(translateTextBackendApiService, 'getMachineTranslationAsync');

      component.generateTranslation();

      expect(
        translateTextBackendApiService.getMachineTranslationAsync
      ).not.toHaveBeenCalled();
    });

    it('should not generate translation if data format is not html', () => {
      component.activeDataFormat = 'unicode';
      spyOn(translateTextBackendApiService, 'getMachineTranslationAsync');

      component.generateTranslation();

      expect(
        translateTextBackendApiService.getMachineTranslationAsync
      ).not.toHaveBeenCalled();
      expect(component.isGeneratingTranslation).toBe(false);
      expect(component.hasIncompleteTranslationError).toBe(false);
    });
  });

  describe('when sending auto-generation metadata', () => {
    beforeEach(() => {
      component.loadingData = false;
      component.uploadingTranslation = false;
    });

    it('should send that an edited auto-translation was auto-generated', fakeAsync(() => {
      const suggestSpy = spyOn(
        translateTextService,
        'suggestTranslatedText'
      ).and.stub();
      component.isTranslationAutoGenerated = true;
      component.autoGenerationProvider = 'gcp';
      component.autoGeneratedTranslation = '<p>Automatic</p>';
      component.activeWrittenTranslation = '<p>Automatic, edited</p>';

      component.suggestTranslatedText();
      tick();

      expect(suggestSpy.calls.mostRecent().args[6]).toEqual({
        wasAutoGenerated: true,
        provider: 'gcp',
        wasEdited: true,
      });
    }));

    it('should send that a typed translation was not auto-generated', fakeAsync(() => {
      const suggestSpy = spyOn(
        translateTextService,
        'suggestTranslatedText'
      ).and.stub();
      component.isTranslationAutoGenerated = false;
      component.activeWrittenTranslation = '<p>Typed by hand</p>';

      component.suggestTranslatedText();
      tick();

      expect(suggestSpy.calls.mostRecent().args[6]).toEqual({
        wasAutoGenerated: false,
        provider: '',
        wasEdited: false,
      });
    }));

    it('should clear the auto-translation state when moving to other content', () => {
      component.isTranslationAutoGenerated = true;
      component.autoGeneratedTranslation = '<p>Automatic</p>';
      component.autoGenerationProvider = 'gcp';
      component.rteComponentsNeedingConfirmation = [
        {componentId: 'image', key: 'image:["Imagen",""]'},
      ];
      component.confirmedRteComponentKeys = new Set(['image:["Imagen",""]']);

      component.updateActiveState({
        translation: '',
        status: 'pending',
        text: '<p>Next content</p>',
        more: false,
        dataFormat: 'html',
        contentType: 'content',
      });

      expect(component.isTranslationAutoGenerated).toBeFalse();
      expect(component.autoGeneratedTranslation).toBe('');
      expect(component.autoGenerationProvider).toBe('');
      expect(component.rteComponentsNeedingConfirmation).toEqual([]);
      expect(component.confirmedRteComponentKeys.size).toBe(0);
    });
  });

  describe('when suggesting translated text with unedited auto-translation', () => {
    it('should open unedited confirmation modal if translation is auto-generated and unedited', fakeAsync(() => {
      spyOn(translateTextService, 'suggestTranslatedText').and.callFake(
        (
          _translationHtml: string | string[],
          _languageCode: string,
          _imagesData: ImagesData[],
          _dataFormat: string,
          successCallback: () => void,
          _errorCallback: (reason: string) => void
        ) => {
          successCallback();
        }
      );
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {},
        result: Promise.resolve(),
      } as NgbModalRef);

      component.isTranslationAutoGenerated = true;
      component.activeWrittenTranslation = 'unchanged translation';
      component.autoGeneratedTranslation = 'unchanged translation';
      component.loadingData = false;
      component.uploadingTranslation = false;

      component.suggestTranslatedText();
      tick();

      expect(ngbModal.open).toHaveBeenCalledWith(
        TranslationModalUneditedConfirmationModalComponent,
        {
          backdrop: 'static',
        }
      );
      expect(translateTextService.suggestTranslatedText).toHaveBeenCalled();
    }));

    it('should not suggest translated text if unedited confirmation modal is cancelled', fakeAsync(() => {
      spyOn(translateTextService, 'suggestTranslatedText');
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {},
        result: Promise.reject(),
      } as NgbModalRef);

      component.isTranslationAutoGenerated = true;
      component.activeWrittenTranslation = 'unchanged translation';
      component.autoGeneratedTranslation = 'unchanged translation';
      component.loadingData = false;
      component.uploadingTranslation = false;

      component.suggestTranslatedText();
      tick();

      expect(ngbModal.open).toHaveBeenCalledWith(
        TranslationModalUneditedConfirmationModalComponent,
        {
          backdrop: 'static',
        }
      );
      expect(translateTextService.suggestTranslatedText).not.toHaveBeenCalled();
    }));

    it('should update translated text and open unedited confirmation modal if modifyTranslationOpportunity is present', fakeAsync(() => {
      component.modifyTranslationOpportunity = {
        id: '1',
        contentId: 'content_0',
        heading: 'Heading',
        subheading: 'subheading',
        textToTranslate: 'Text',
        currentContentTranslation: TranslatedContent.createFromBackendDict({
          content_value: 'Current translated content.',
          content_format: 'html',
          needs_update: false,
        }),
      };
      // This throws "Type 'null' is not assignable to type
      // 'ExplorationOpportunitySummary'". We need to suppress this error
      // because we are testing the case where opportunity is null.
      // @ts-ignore
      component.opportunity = null;

      spyOn(activeModal, 'close');
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {},
        result: Promise.resolve(),
      } as NgbModalRef);

      component.isTranslationAutoGenerated = true;
      component.activeWrittenTranslation = 'unchanged translation';
      component.autoGeneratedTranslation = 'unchanged translation';
      component.loadingData = false;
      component.uploadingTranslation = false;

      component.updateTranslatedText();
      tick();

      expect(ngbModal.open).toHaveBeenCalledWith(
        TranslationModalUneditedConfirmationModalComponent,
        {
          backdrop: 'static',
        }
      );
      expect(activeModal.close).toHaveBeenCalledWith('unchanged translation');
    }));

    it(
      'should proceed directly with submission when translation is' +
        ' auto-generated but the user has edited it',
      fakeAsync(() => {
        spyOn(translateTextService, 'suggestTranslatedText').and.callFake(
          (
            _translationHtml: string | string[],
            _languageCode: string,
            _imagesData: ImagesData[],
            _dataFormat: string,
            successCallback: () => void,
            _errorCallback: (reason: string) => void
          ) => {
            successCallback();
          }
        );
        // The modal should not open when the translation was edited.
        spyOn(ngbModal, 'open');

        component.isTranslationAutoGenerated = true;
        // Differ from autoGeneratedTranslation so isTranslationEdited()
        // returns true, hitting the else branch at line 802.
        component.activeWrittenTranslation = '<p>edited translation</p>';
        component.autoGeneratedTranslation = '<p>original auto translation</p>';
        component.loadingData = false;
        component.uploadingTranslation = false;

        component.suggestTranslatedText();
        tick();

        expect(ngbModal.open).not.toHaveBeenCalledWith(
          TranslationModalUneditedConfirmationModalComponent,
          jasmine.any(Object)
        );
        expect(translateTextService.suggestTranslatedText).toHaveBeenCalled();
      })
    );

    it(
      'should close modal directly when updateTranslatedText is called' +
        ' with auto-generated translation that was edited',
      fakeAsync(() => {
        component.modifyTranslationOpportunity = {
          id: '1',
          contentId: 'content_0',
          heading: 'Heading',
          subheading: 'subheading',
          textToTranslate: 'Text',
          currentContentTranslation: TranslatedContent.createFromBackendDict({
            content_value: 'Current translated content.',
            content_format: 'html',
            needs_update: false,
          }),
        };
        // This throws "Type 'null' is not assignable to type
        // 'ExplorationOpportunitySummary'". We need to suppress this error
        // because we are testing the case where opportunity is null.
        // @ts-ignore
        component.opportunity = null;

        spyOn(activeModal, 'close');
        spyOn(ngbModal, 'open');

        component.isTranslationAutoGenerated = true;
        // Differ from autoGeneratedTranslation to hit the else branch at
        // line 890.
        component.activeWrittenTranslation = 'edited translation';
        component.autoGeneratedTranslation = 'original auto translation';
        component.loadingData = false;
        component.uploadingTranslation = false;

        component.updateTranslatedText();
        tick();

        expect(ngbModal.open).not.toHaveBeenCalledWith(
          TranslationModalUneditedConfirmationModalComponent,
          jasmine.any(Object)
        );
        expect(activeModal.close).toHaveBeenCalledWith('edited translation');
      })
    );
  });

  describe('isTranslationEdited', () => {
    it('should return false when translation was not auto-generated', () => {
      component.isTranslationAutoGenerated = false;
      expect(component.isTranslationEdited()).toBe(false);
    });

    it('should return true when translation format is not string (e.g. array)', () => {
      component.isTranslationAutoGenerated = true;
      component.activeWrittenTranslation = [
        'item1',
        'item2',
      ] as unknown as string;
      expect(component.isTranslationEdited()).toBe(true);
    });

    it(
      'should return false when translations differ only by CKEditor p-tag' +
        ' wrapping after normalization',
      () => {
        component.isTranslationAutoGenerated = true;
        // CKEditor wraps raw text in <p> tags — normalization should strip
        // them so the comparison treats both as equal, covering the
        // normalize() helper and the return false at line 631-632.
        component.activeWrittenTranslation = '<p>hello world</p>';
        component.autoGeneratedTranslation = 'hello world';
        expect(component.isTranslationEdited()).toBe(false);
      }
    );

    it('should return true when translation is genuinely different', () => {
      component.isTranslationAutoGenerated = true;
      component.activeWrittenTranslation = '<p>completely different</p>';
      component.autoGeneratedTranslation = '<p>original auto text</p>';
      // Covers the return true at line 635.
      expect(component.isTranslationEdited()).toBe(true);
    });
  });
});
