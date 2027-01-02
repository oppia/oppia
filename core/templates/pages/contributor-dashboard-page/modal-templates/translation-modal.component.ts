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
 * @fileoverview Component for the translation modal.
 */

import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  ViewChild,
} from '@angular/core';
import {NgbActiveModal, NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {MathFormulaDetectionService} from 'services/math-formula-detection.service';
import {AlertsService} from 'services/alerts.service';
import {CkEditorCopyContentService} from 'components/ck-editor-helpers/ck-editor-copy-content.service';
import {PageContextService} from 'services/page-context.service';
import {ImageLocalStorageService} from 'services/image-local-storage.service';
import {SiteAnalyticsService} from 'services/site-analytics.service';
import {
  Status,
  TranslatableItem,
  TranslateTextService,
} from 'pages/contributor-dashboard-page/services/translate-text.service';
import {TranslationLanguageService} from 'pages/exploration-editor-page/translation-tab/services/translation-language.service';
import {UserService} from 'services/user.service';
import {TranslationValidationService} from 'services/translation-validation.service';
import {AppConstants} from 'app.constants';
import {HtmlEscaperService} from 'services/html-escaper.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {TranslateTextBackendApiService} from 'pages/contributor-dashboard-page/services/translate-text-backend-api.service';
import {
  ListSchema,
  SchemaDefaultValue,
  UnicodeSchema,
} from 'services/schema-default-value.service';
import {
  TRANSLATION_DATA_FORMAT_SET_OF_NORMALIZED_STRING,
  TRANSLATION_DATA_FORMAT_SET_OF_UNICODE_STRING,
} from 'domain/exploration/written-translation.model';
// This throws "TS2307". We need to
// suppress this error because rte-output-display is not strictly typed yet.
// @ts-ignore
import {RteOutputDisplayComponent} from 'rich_text_components/rte-output-display.component';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {TranslatedContent} from 'domain/exploration/translated-content.model';
import {ConfirmTranslationExitModalComponent} from 'components/translation-suggestion-page/confirm-translation-exit-modal/confirm-translation-exit-modal.component';
import {ConfirmFormulaAsTextModalComponent} from 'pages/contributor-dashboard-page/modal-templates/confirm-formula-as-text-modal.component';
import {TranslationModalUneditedConfirmationModalComponent} from 'pages/contributor-dashboard-page/modal-templates/translation-modal-unedited-confirmation-modal.component';
import {AutoTranslationConfirmationModalComponent} from 'pages/contributor-dashboard-page/modal-templates/auto-translation-confirmation-modal.component';
import {WindowRef} from 'services/contextual/window-ref.service';
import {InteractionSpecsKey} from 'pages/interaction-specs.constants';
import {
  RteComponentId,
  CustomizationArgsForRteType,
  CustomizationArgsSpecsType,
} from 'services/rte-helper-modal.component';
import {RteHelperService} from 'services/rte-helper.service';

import './translation-modal.component.css';

const INTERACTION_SPECS = require('interactions/interaction_specs.json');

const EXPLORATION_TITLE_CONTENT_ID = 'exploration_title';
const EXPLORATION_TITLE_CHAR_LIMIT = 36;
const CONTENT_TYPE_METADATA = 'metadata';
const EXPLORATION_OBJECTIVE_CONTENT_ID = 'exploration_objective';
const TOPIC_NAME_CONTENT_ID = 'topic_name';
const TOPIC_DESCRIPTION_CONTENT_ID = 'topic_description';
const EXPLORATION_TAG_CONTENT_ID_PREFIX = 'exploration_tag_';
const CONTENT_TYPE_SKILL_DESCRIPTION = 'skill_description';
const CONTENT_TYPE_SKILL_EXPLANATION = 'skill_explanation';
const CONTENT_TYPE_MISCONCEPTION_FEEDBACK = 'misconception_feedback';

class UiConfig {
  'hide_complex_extensions': boolean;
  'rte_component_config_id': string;
  'startupFocusEnabled'?: boolean;
  'language'?: string;
  'languageDirection'?: string;
}

enum ExpansionTabType {
  CONTENT,
  TRANSLATION,
}

// An RTE component whose text was translated automatically, and which the
// submitter still has to open and confirm.
export interface RteComponentNeedingConfirmation {
  componentId: string;
  // Identifies the component instance by its translated text, so that two
  // components of the same type (e.g. two images) are confirmed separately.
  key: string;
}

// The customization args of each RTE component that contain text to
// translate.
const RTE_COMPONENT_TRANSLATABLE_ARGS: Record<string, string[]> = {
  image: ['alt', 'caption'],
  link: ['text'],
  skillreview: ['text'],
  workedexample: ['question', 'answer'],
  collapsible: ['heading', 'content'],
};

const RTE_COMPONENT_LABELS: Record<string, string> = {
  image: 'image',
  link: 'link',
  skillreview: 'concept card',
  workedexample: 'worked example',
  collapsible: 'collapsible block',
};

export interface TranslationOpportunity {
  id: string;
  heading: string;
  subheading: string;
  progressPercentage: string;
  actionButtonTitle: string;
  inReviewCount: number;
  totalCount: number;
  translationsCount: number;
  reviewerOnlyContentCount: number;
  userIsReviewer?: boolean;
  entityType: string;
}
export interface ModifyTranslationOpportunity {
  id: string;
  contentId: string;
  heading: string;
  subheading: string;
  textToTranslate: string;
  currentContentTranslation: TranslatedContent;
  interactionId?: InteractionSpecsKey | null;
}
export interface HTMLSchema {
  type: string;
  ui_config: UiConfig;
}
export interface ImageDetails {
  filePaths: string[];
  alts: string[];
  descriptions: string[];
}

@Component({
  selector: 'oppia-translation-modal',
  templateUrl: './translation-modal.component.html',
  styleUrls: ['./translation-modal.component.css'],
})
export class TranslationModalComponent {
  // These properties below are initialized using Angular lifecycle hooks
  // where we need to do non-null assertion. For more information see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() opportunity!: TranslationOpportunity;
  @Input() modifyTranslationOpportunity!: ModifyTranslationOpportunity;
  activeDataFormat!: string;
  activeWrittenTranslation: string | string[] = '';
  mathWarningIsMinimized: boolean = false;
  activeContentType!: string;
  activeRuleDescription!: string;
  // eslint-disable-next-line @typescript-eslint/ban-types
  originalOpenCustomizationModal!: Function;
  uploadingTranslation: boolean = false;
  subheading!: string;
  heading!: string;
  loadingData: boolean = true;
  moreAvailable: boolean = false;
  hasDataFormatListContent: boolean = false;
  textToTranslate: string | string[] = '';
  autoGeneratedTranslation: string | string[] = '';
  activeStatus!: Status;
  activeLanguageCode!: string;
  isGeneratingTranslation: boolean = false;
  isTranslationAutoGenerated: boolean = false;
  // The ID of the provider that generated the automatic translation (e.g.
  // 'gcp'). It is sent with the suggestion so that reviewers know where the
  // translation came from.
  autoGenerationProvider: string = '';
  hasImageInAutoTranslation: boolean = false;
  rteComponentsNeedingConfirmation: RteComponentNeedingConfirmation[] = [];
  // The keys of the components that the submitter has already confirmed,
  // both before and after their edits, so that opening one of them again
  // does not confirm a different component.
  confirmedRteComponentKeys: Set<string> = new Set();
  // The cursor position in the translation editor when Auto-translate was
  // clicked, so that it can be restored if the submitter keeps their text.
  private translationEditorSelection: Range | null = null;
  private submittableLanguageCodes: string[] = [];
  private automaticTranslationLanguageCodes: string[] = [];

  HTML_SCHEMA!: {
    type: 'html';
    ui_config: UiConfig;
  };

  // Language description is null when active language code is invalid.
  languageDescription: string | null = null;
  UNICODE_SCHEMA: UnicodeSchema = {type: 'unicode'};
  SET_OF_STRINGS_SCHEMA: ListSchema = {
    type: 'list',
    items: {
      type: 'unicode',
    },
  };

  TRANSLATION_TIPS = AppConstants.TRANSLATION_TIPS;
  isActiveLanguageReviewer: boolean = false;
  hadCopyParagraphError: boolean = false;
  hasImgCopyError: boolean = false;
  hasImgTextError: boolean = false;
  hasIncompleteTranslationError: boolean = false;
  hasLengthValidationError: boolean = false;
  lengthValidationErrorMessage: string = '';
  editorIsShown: boolean = true;
  isContentExpanded: boolean = false;
  isTranslationExpanded: boolean = true;
  isContentOverflowing: boolean = false;
  isTranslationOverflowing: boolean = false;
  textWhenExpanded: string = 'View Less';
  textWhenContracted: string = 'View More';
  // The value of cutoff must be equal to 'max-height' - 1 set in the
  // class '.oppia-container-contracted' in 'translation-modal.component.html'.
  cutoff_height: number = 29;
  ALLOWED_CUSTOM_TAGS_IN_TRANSLATION_SUGGESTION = [
    'oppia-noninteractive-image',
    'oppia-noninteractive-link',
    'oppia-noninteractive-math',
    'oppia-noninteractive-skillreview',
  ];

  @ViewChild('contentPanel')
  contentPanel!: RteOutputDisplayComponent;

  @ViewChild('contentContainer')
  contentContainer!: ElementRef;

  @ViewChild('translationContainer')
  translationContainer!: ElementRef;

  private beforeUnloadHandler: (e: BeforeUnloadEvent) => string | undefined =
    () => undefined;

  constructor(
    public readonly activeModal: NgbActiveModal,
    private readonly alertsService: AlertsService,
    private readonly ckEditorCopyContentService: CkEditorCopyContentService,
    private readonly pageContextService: PageContextService,
    private readonly imageLocalStorageService: ImageLocalStorageService,
    private readonly ngbModal: NgbModal,
    private readonly siteAnalyticsService: SiteAnalyticsService,
    private readonly translateTextService: TranslateTextService,
    private readonly translationLanguageService: TranslationLanguageService,
    private mathFormulaDetectionService: MathFormulaDetectionService,
    private readonly userService: UserService,
    private readonly changeDetectorRef: ChangeDetectorRef,
    private readonly wds: WindowDimensionsService,
    private readonly translationValidationService: TranslationValidationService,
    private readonly windowRef: WindowRef,
    private readonly platformFeatureService: PlatformFeatureService,
    private readonly translateTextBackendApiService: TranslateTextBackendApiService,
    private readonly rteHelperService: RteHelperService,
    private readonly htmlEscaperService: HtmlEscaperService
  ) {}

  public get expansionTabType(): typeof ExpansionTabType {
    return ExpansionTabType;
  }

  wrapTextWithEllipsis(input: string, characterCount: number): string {
    if (!input) {
      return '';
    }
    if (input.length <= characterCount || characterCount < 3) {
      return input;
    }
    return input.substring(0, characterCount - 3).trim() + '...';
  }

  ngOnInit(): void {
    this.translateTextBackendApiService
      .getAutomaticTranslationLanguagesAsync()
      .then(languageCodes => {
        this.automaticTranslationLanguageCodes = languageCodes;
      })
      .catch(() => {
        this.automaticTranslationLanguageCodes = [];
      });
    this.activeLanguageCode =
      this.translationLanguageService.getActiveLanguageCode();
    this.subheading = this.opportunity
      ? this.opportunity.subheading
      : this.modifyTranslationOpportunity.subheading;
    this.heading = this.opportunity
      ? this.opportunity.heading
      : this.modifyTranslationOpportunity.heading;
    this.pageContextService.setImageSaveDestinationToLocalStorage();
    this.languageDescription =
      this.translationLanguageService.getActiveLanguageDescription();

    this.originalOpenCustomizationModal =
      this.rteHelperService.openCustomizationModal.bind(this.rteHelperService);
    this.rteHelperService.openCustomizationModal = (
      componentIsNewlyCreated: boolean,
      componentId: RteComponentId,
      customizationArgSpecs: CustomizationArgsSpecsType,
      attrsCustomizationArgsDict: CustomizationArgsForRteType,
      onSubmitCallback?: (arg0: unknown) => void,
      onDismissCallback?: (widgetShouldBeRemoved: boolean) => void
    ) => {
      // A component only counts as confirmed once the submitter saves its
      // customization modal, not when the modal is just opened. Components
      // that the submitter adds themselves do not need confirmation.
      const openedComponentKey = this.getRteComponentKey(
        componentId,
        attrsCustomizationArgsDict
      );
      const wrappedOnSubmit =
        onSubmitCallback && !componentIsNewlyCreated
          ? (arg: unknown) => {
              this.confirmRteComponent(
                componentId,
                openedComponentKey,
                this.getRteComponentKey(
                  componentId,
                  arg as Partial<CustomizationArgsForRteType>
                )
              );
              this.changeDetectorRef.detectChanges();
              onSubmitCallback(arg);
            }
          : onSubmitCallback;
      return this.originalOpenCustomizationModal(
        componentIsNewlyCreated,
        componentId,
        customizationArgSpecs,
        attrsCustomizationArgsDict,
        wrappedOnSubmit,
        onDismissCallback
      );
    };

    if (!this.modifyTranslationOpportunity) {
      // Contributor Dashboard translators may only upload SVG images. The
      // exploration editor's "Update Translation" flow keeps all formats.
      this.pageContextService.setRteImageFormatsOverride(
        AppConstants.ALLOWED_TRANSLATION_IMAGE_FORMATS
      );
      // We need to set the context here so that the rte fetches
      // images for the given ENTITY_TYPE and targetId.
      this.pageContextService.setCustomEntityContext(
        this.opportunity.entityType,
        this.opportunity.id
      );

      this.translateTextService.init(
        this.opportunity.id,
        this.translationLanguageService.getActiveLanguageCode(),
        () => {
          const translatableItem =
            this.translateTextService.getTextToTranslate();
          this.updateActiveState(translatableItem);
          ({more: this.moreAvailable} = translatableItem);
          this.hasDataFormatListContent =
            this.opportunity.reviewerOnlyContentCount > 0;
          this.loadingData = false;
        },
        this.opportunity.entityType
      );
    } else {
      // Initialize the translation modal with the "modify translation" opportunity
      // in case it was called from the exploration editor page for modifying
      // a particular translation.
      this.textToTranslate = this.modifyTranslationOpportunity.textToTranslate;
      const contentType =
        this.modifyTranslationOpportunity.contentId.split('_')[0];
      this.activeContentType = this.getFormattedContentType(
        contentType,
        this.modifyTranslationOpportunity.interactionId,
        this.modifyTranslationOpportunity.contentId
      );
      this.activeWrittenTranslation =
        this.modifyTranslationOpportunity.currentContentTranslation.translation;
      this.activeDataFormat =
        this.modifyTranslationOpportunity.currentContentTranslation.dataFormat;
      this.loadingData = false;
      this.updateTranslationErrors();
    }

    this.userService
      .getUserContributionRightsDataAsync()
      .then(userContributionRights => {
        if (!userContributionRights) {
          throw new Error('User contribution rights not found.');
        }
        this.submittableLanguageCodes =
          userContributionRights.can_submit_translation_for_language_codes;
        const reviewableLanguageCodes =
          userContributionRights.can_review_translation_for_language_codes;
        if (reviewableLanguageCodes.includes(this.activeLanguageCode)) {
          this.isActiveLanguageReviewer = true;
        }
      });
    this.HTML_SCHEMA = {
      type: 'html',
      ui_config: {
        // If this is made true, then the translation cannot be validated
        // properly since contributors will not be able to view and translate
        // complex extensions.
        hide_complex_extensions: false,
        rte_component_config_id: this.getRteComponentConfigId(),
        language: this.translationLanguageService.getActiveLanguageCode(),
        languageDirection:
          this.translationLanguageService.getActiveLanguageDirection(),
      },
    };

    const activeLanguageDirection =
      this.translationLanguageService.getActiveLanguageDirection();

    const unicodeSchema = this.UNICODE_SCHEMA;
    if (!unicodeSchema.ui_config) {
      unicodeSchema.ui_config = {};
    }
    unicodeSchema.ui_config.languageDirection = activeLanguageDirection;

    const setOfStringsSchemaItems = this.SET_OF_STRINGS_SCHEMA
      .items as UnicodeSchema;
    if (!setOfStringsSchemaItems.ui_config) {
      setOfStringsSchemaItems.ui_config = {};
    }
    setOfStringsSchemaItems.ui_config.languageDirection =
      activeLanguageDirection;

    this.beforeUnloadHandler = (e: BeforeUnloadEvent) => {
      if (
        this.activeWrittenTranslation &&
        this.activeWrittenTranslation.length > 0
      ) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };
    this.windowRef.nativeWindow.addEventListener(
      'beforeunload',
      this.beforeUnloadHandler
    );
  }

  ngAfterViewInit(): void {
    this.computePanelOverflowState();
  }

  isAutomaticTranslationSuggestionsEnabled(): boolean {
    return (
      this.platformFeatureService.status.EnableAutomaticTranslationSuggestions
        .isEnabled &&
      this.submittableLanguageCodes.includes(this.activeLanguageCode) &&
      this.automaticTranslationLanguageCodes.includes(this.activeLanguageCode)
    );
  }

  generateTranslation(): void {
    if (this.isGeneratingTranslation) {
      return;
    }
    this.isGeneratingTranslation = true;

    // We only support html data format currently.
    if (
      this.activeDataFormat !== 'html' ||
      typeof this.textToTranslate !== 'string'
    ) {
      this.isGeneratingTranslation = false;
      return;
    }

    // Default target language code is the active language code.
    // Source language code is typically English.
    const sourceLanguageCode = 'en';
    const targetLanguageCode = this.activeLanguageCode;

    // Call the backend service.
    this.translateTextBackendApiService
      .getMachineTranslationAsync(
        this.textToTranslate,
        sourceLanguageCode,
        targetLanguageCode
      )
      .then(async response => {
        // These are restored if the submitter keeps their own translation.
        const previousRteComponentsNeedingConfirmation =
          this.rteComponentsNeedingConfirmation;
        const previousConfirmedRteComponentKeys =
          this.confirmedRteComponentKeys;

        // Also translate the text inside RTE components, such as image alt
        // text and worked examples. The submitter has to confirm each of them.
        const translatedText = await this.translateRteComponentFields(
          response.translated_text,
          sourceLanguageCode,
          targetLanguageCode
        );
        this.isGeneratingTranslation = false;

        if (
          typeof this.activeWrittenTranslation === 'string' &&
          this.activeWrittenTranslation.trim().length > 0
        ) {
          this.openAutoTranslationConfirmationModal(
            this.activeWrittenTranslation,
            translatedText,
            response.translation_provider,
            previousRteComponentsNeedingConfirmation,
            previousConfirmedRteComponentKeys
          );
        } else {
          this.applyAutoGeneratedTranslation(
            translatedText,
            response.translation_provider
          );
        }
      })
      .catch(error => {
        this.isGeneratingTranslation = false;
        const errorMessage =
          error?.error?.error || 'Failed to generate translation.';
        this.alertsService.addWarning(errorMessage);
      });
  }

  private applyAutoGeneratedTranslation(
    translatedText: string,
    translationProvider: string
  ): void {
    this.autoGeneratedTranslation = translatedText;
    this.isTranslationAutoGenerated = true;
    this.autoGenerationProvider = translationProvider;
    this.hasImageInAutoTranslation = translatedText.includes(
      '<oppia-noninteractive-image'
    );
    this.translationEditorSelection = null;
    this.updateHtml(translatedText);
    this.resetEditor();
  }

  /**
   * Asks the submitter whether to replace the translation they have already
   * typed with the automatic translation.
   *
   * @param currentTranslation - The translation the submitter has typed.
   * @param autoGeneratedTranslation - The automatic translation.
   * @param translationProvider - The ID of the provider that generated the
   *   automatic translation.
   * @param previousRteComponentsNeedingConfirmation - The components that
   *   needed confirmation before Auto-translate was clicked.
   * @param previousConfirmedRteComponentKeys - The components that were
   *   confirmed before Auto-translate was clicked.
   */
  private openAutoTranslationConfirmationModal(
    currentTranslation: string,
    autoGeneratedTranslation: string,
    translationProvider: string,
    previousRteComponentsNeedingConfirmation: RteComponentNeedingConfirmation[],
    previousConfirmedRteComponentKeys: Set<string>
  ): void {
    const keepCurrentTranslation = (): void => {
      this.rteComponentsNeedingConfirmation =
        previousRteComponentsNeedingConfirmation;
      this.confirmedRteComponentKeys = previousConfirmedRteComponentKeys;
      this.restoreTranslationEditorFocus();
    };
    const modalRef = this.ngbModal.open(
      AutoTranslationConfirmationModalComponent,
      {size: 'xl', centered: true}
    );
    modalRef.componentInstance.currentTranslation = currentTranslation;
    modalRef.componentInstance.autoGeneratedTranslation =
      autoGeneratedTranslation;
    modalRef.result.then((result: string) => {
      if (result === 'replace') {
        this.applyAutoGeneratedTranslation(
          autoGeneratedTranslation,
          translationProvider
        );
      } else {
        keepCurrentTranslation();
      }
    }, keepCurrentTranslation);
  }

  saveTranslationEditorSelection(): void {
    const selection = this.windowRef.nativeWindow.getSelection();
    this.translationEditorSelection =
      selection && selection.rangeCount > 0
        ? selection.getRangeAt(0).cloneRange()
        : null;
  }

  private restoreTranslationEditorFocus(): void {
    const editor = this.windowRef.nativeWindow.document.querySelector(
      '.e2e-test-state-translation-editor .oppia-rte-resizer'
    ) as HTMLElement | null;
    if (!editor) {
      this.translationEditorSelection = null;
      return;
    }

    editor.focus();
    const selection = this.windowRef.nativeWindow.getSelection();
    if (
      selection &&
      this.translationEditorSelection &&
      editor.contains(this.translationEditorSelection.commonAncestorContainer)
    ) {
      selection.removeAllRanges();
      selection.addRange(this.translationEditorSelection);
    }
    this.translationEditorSelection = null;
  }

  /**
   * Returns the set of RTE components the translation editor should allow.
   *
   * The editor removes any component that is not in its set when HTML is
   * loaded into it. Skill content can contain worked examples, so skills use
   * the same set as the skill editor. Otherwise a worked example in the
   * source text (or in an auto-generated translation) would be silently
   * dropped from the translation.
   *
   * @returns The id of the RTE component config.
   */
  getRteComponentConfigId(): string {
    if (
      !this.modifyTranslationOpportunity &&
      this.opportunity.entityType === AppConstants.ENTITY_TYPE.SKILL
    ) {
      return 'SKILL_AND_STUDY_GUIDE_EDITOR_COMPONENTS';
    }
    return 'CURATED_LESSON_COMPONENTS';
  }

  /**
   * Returns a key that identifies an RTE component instance by its type and
   * the text of its translatable customization args.
   *
   * @param componentId - The type of the RTE component, e.g. 'image'.
   * @param customizationArgs - The customization args of the component.
   * @returns The key of the component.
   */
  getRteComponentKey(
    componentId: string,
    customizationArgs: Partial<CustomizationArgsForRteType>
  ): string {
    const argValues = (RTE_COMPONENT_TRANSLATABLE_ARGS[componentId] || []).map(
      argName => {
        const value = (
          customizationArgs as Record<
            string,
            string | number | boolean | object | undefined
          >
        )[argName];
        return typeof value === 'string' ? value.trim() : '';
      }
    );
    return componentId + ':' + JSON.stringify(argValues);
  }

  /**
   * Marks the RTE component that was opened as confirmed.
   *
   * @param componentId - The type of the RTE component.
   * @param openedKey - The key of the component when its modal was opened.
   * @param savedKey - The key of the component after the modal was saved.
   */
  confirmRteComponent(
    componentId: string,
    openedKey: string,
    savedKey: string
  ): void {
    if (!this.confirmedRteComponentKeys.has(openedKey)) {
      let index = this.rteComponentsNeedingConfirmation.findIndex(
        component => component.key === openedKey
      );
      // If the text of the component no longer matches (e.g. because the
      // editor changed its formatting), confirm another component of the
      // same type, so that the submitter is never blocked.
      if (index === -1) {
        index = this.rteComponentsNeedingConfirmation.findIndex(
          component => component.componentId === componentId
        );
      }
      if (index !== -1) {
        this.rteComponentsNeedingConfirmation =
          this.rteComponentsNeedingConfirmation.filter((_, i) => i !== index);
      }
    }
    this.confirmedRteComponentKeys.add(openedKey);
    this.confirmedRteComponentKeys.add(savedKey);
  }

  /**
   * Translates the text stored in the customization args of the RTE
   * components in the given HTML (for example, image alt text and worked
   * example questions), and records each component whose text changed, so
   * that the submitter has to confirm it.
   *
   * @param html - The HTML whose RTE components should be translated.
   * @param sourceLang - The language code of the original text.
   * @param targetLang - The language code to translate into.
   * @returns The HTML with the translated RTE component text.
   */
  async translateRteComponentFields(
    html: string,
    sourceLang: string,
    targetLang: string
  ): Promise<string> {
    // RTE attribute values are escaped JSON strings. They are decoded in the
    // same way as in the rich text editor, so that HTML inside a field (e.g.
    // the answer of a worked example) is kept.
    const decodeRteAttr = (encoded: string): string => {
      try {
        const decodedValue = this.htmlEscaperService.escapedJsonToObj(encoded);
        return typeof decodedValue === 'string' ? decodedValue : '';
      } catch {
        return '';
      }
    };

    interface TranslationTask {
      argName: string;
      raw: string;
    }
    interface RteComponentToTranslate {
      el: Element;
      componentId: string;
      argValues: Record<string, string>;
      tasks: TranslationTask[];
    }

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const components: RteComponentToTranslate[] = [];
    for (const [componentId, argNames] of Object.entries(
      RTE_COMPONENT_TRANSLATABLE_ARGS
    )) {
      const elements = Array.from(
        doc.querySelectorAll(`oppia-noninteractive-${componentId}`)
      );
      for (const el of elements) {
        const component: RteComponentToTranslate = {
          el,
          componentId,
          argValues: {},
          tasks: [],
        };
        for (const argName of argNames) {
          const encoded = el.getAttribute(`${argName}-with-value`);
          const raw = encoded ? decodeRteAttr(encoded) : '';
          component.argValues[argName] = raw;
          if (raw.trim() !== '') {
            component.tasks.push({argName, raw});
          }
        }
        if (component.tasks.length > 0) {
          components.push(component);
        }
      }
    }

    this.rteComponentsNeedingConfirmation = [];
    this.confirmedRteComponentKeys = new Set();
    if (components.length === 0) {
      return html;
    }

    await Promise.all(
      components.map(async component => {
        const translations = await Promise.all(
          component.tasks.map(task =>
            this.translateTextBackendApiService
              .getMachineTranslationAsync(task.raw, sourceLang, targetLang)
              .then(response => response.translated_text)
              // If a translation fails, the original text is kept.
              .catch(() => task.raw)
          )
        );
        let isTranslated = false;
        component.tasks.forEach((task, index) => {
          if (translations[index] !== task.raw) {
            component.el.setAttribute(
              `${task.argName}-with-value`,
              this.htmlEscaperService.objToEscapedJson(translations[index])
            );
            component.argValues[task.argName] = translations[index];
            isTranslated = true;
          }
        });
        if (isTranslated) {
          this.rteComponentsNeedingConfirmation.push({
            componentId: component.componentId,
            key: this.getRteComponentKey(
              component.componentId,
              component.argValues as Partial<CustomizationArgsForRteType>
            ),
          });
        }
      })
    );

    // Reading innerHTML is safe here: it only serializes the detached
    // document parsed above back to a string and never writes to the page.
    // eslint-disable-next-line oppia/no-inner-html
    return doc.body.innerHTML;
  }

  /**
   * Returns the names of the RTE components that the submitter still has to
   * confirm, with a count when there is more than one of a type.
   *
   * @returns The names of the unconfirmed components.
   */
  getUnconfirmedRteComponentLabels(): string[] {
    const componentCounts = new Map<string, number>();
    for (const component of this.rteComponentsNeedingConfirmation) {
      componentCounts.set(
        component.componentId,
        (componentCounts.get(component.componentId) || 0) + 1
      );
    }
    return Array.from(componentCounts.entries()).map(([componentId, count]) => {
      const label = RTE_COMPONENT_LABELS[componentId] || componentId;
      return count > 1 ? `${label} (${count})` : label;
    });
  }

  ngAfterContentChecked(): void {
    this.computeTranslationEditorOverflowState();
  }

  computeTranslationEditorOverflowState(): void {
    const windowHeight = this.wds.getHeight();
    const heightLimit = (windowHeight * this.cutoff_height) / 100;

    this.isTranslationOverflowing =
      this.translationContainer?.nativeElement.offsetHeight >= heightLimit;
  }

  computePanelOverflowState(): void {
    // The delay of 500ms is required to allow the content to load
    // before the overflow status is calculated. Values less than
    // 500ms also work but they sometimes lead to unexpected results.
    setTimeout(() => {
      this.isContentOverflowing =
        this.contentPanel?.elementRef.nativeElement.offsetHeight >
        this.contentContainer?.nativeElement.offsetHeight;
    }, 500);
  }

  // TODO(#13221): Remove this method completely after the change detection
  // issues in schema-based-editor have been resolved. The current workaround
  // used is to destroy and re-render the component in the view.
  resetEditor(): void {
    this.editorIsShown = false;
    this.changeDetectorRef.detectChanges();
    this.editorIsShown = true;
  }

  private checkForUnsavedChanges(action: () => void): void {
    if (
      this.activeWrittenTranslation &&
      this.activeWrittenTranslation.length > 0
    ) {
      const modalRef = this.ngbModal.open(
        ConfirmTranslationExitModalComponent,
        {
          backdrop: 'static',
        }
      );

      modalRef.result.then(
        () => {
          // If user confirms, execute the passed action.
          action();
        },
        () => {
          // If user cancels or closes, no action is needed.
        }
      );
    } else {
      // No unsaved changes, directly execute the action.
      action();
    }
  }

  close(): void {
    this.checkForUnsavedChanges(() => {
      this.activeModal.close();
      // Reset copyMode to the default value and avoid console errors.
      this.ckEditorCopyContentService.copyModeActive = false;
    });
  }

  getHtmlSchema(): HTMLSchema {
    return this.HTML_SCHEMA;
  }

  getUnicodeSchema(): UnicodeSchema {
    return this.UNICODE_SCHEMA;
  }

  getSetOfStringsSchema(): ListSchema {
    return this.SET_OF_STRINGS_SCHEMA;
  }

  get activeWrittenTranslationAsString(): string {
    return typeof this.activeWrittenTranslation === 'string'
      ? this.activeWrittenTranslation
      : this.activeWrittenTranslation[0] || '';
  }

  get textToTranslateAsString(): string {
    return typeof this.textToTranslate === 'string'
      ? this.textToTranslate
      : this.textToTranslate[0] || '';
  }

  updateActiveState(translatableItem: TranslatableItem): void {
    ({
      text: this.textToTranslate = '',
      more: this.moreAvailable,
      status: this.activeStatus,
      translation: this.activeWrittenTranslation,
    } = translatableItem);
    this.activeDataFormat = translatableItem.dataFormat || '';
    const {contentType, ruleType, interactionId} = translatableItem;
    this.activeContentType = this.getFormattedContentType(
      contentType,
      interactionId as InteractionSpecsKey,
      this.translateTextService.activeContentId
    );
    this.activeRuleDescription = this.getRuleDescription(
      ruleType,
      interactionId as InteractionSpecsKey
    );
    // The automatic translation belongs to the previous content, so it is
    // cleared. Otherwise a translation typed by hand for this content would
    // be submitted as an automatic one.
    this.isTranslationAutoGenerated = false;
    this.autoGeneratedTranslation = '';
    this.autoGenerationProvider = '';
    this.rteComponentsNeedingConfirmation = [];
    this.confirmedRteComponentKeys = new Set();
    this.updateTranslationErrors();
  }

  toggleExpansionState(tab: ExpansionTabType): void {
    if (tab === ExpansionTabType.CONTENT) {
      this.isContentExpanded = !this.isContentExpanded;
    } else if (tab === ExpansionTabType.TRANSLATION) {
      this.isTranslationExpanded = !this.isTranslationExpanded;
    }
  }

  onContentClick(event: MouseEvent): boolean | void {
    if (this.triedToCopyParagraph(event)) {
      return (this.hadCopyParagraphError = true);
    }
    this.hadCopyParagraphError = false;
    if (this.isCopyModeActive()) {
      event.stopPropagation();
    }
    this.ckEditorCopyContentService.broadcastCopy(event.target as HTMLElement);
  }

  triedToCopyParagraph($event: MouseEvent): boolean {
    // Mathematical equations are also wrapped by <p> elements.
    // Hence, math elements should be allowed to be copied.
    // See issue #11683.
    const target = $event.target as HTMLElement;
    const paragraphChildrenElements: Element[] =
      target.localName === 'p' ? Array.from(target.children) : [];
    const mathElementsIncluded = paragraphChildrenElements.some(
      child => child.localName === 'oppia-noninteractive-math'
    );
    return target.localName === 'p' && !mathElementsIncluded;
  }

  isFormulaAsText(htmlString: string | string[]): boolean {
    if (
      this.translationLanguageService.getActiveLanguageDirection() !== 'rtl'
    ) {
      return false;
    }
    return this.mathFormulaDetectionService.isFormulaAsText(htmlString);
  }

  toggleMathWarning(): void {
    this.mathWarningIsMinimized = !this.mathWarningIsMinimized;
  }

  isCopyModeActive(): boolean {
    return this.ckEditorCopyContentService.copyModeActive;
  }

  updateHtml($event: SchemaDefaultValue): void {
    if ($event !== this.activeWrittenTranslation) {
      if (typeof $event === 'string') {
        this.activeWrittenTranslation = $event;
      } else if (Array.isArray($event)) {
        this.activeWrittenTranslation = $event.filter(
          (item): item is string => typeof item === 'string'
        );
      } else {
        return;
      }
      this.changeDetectorRef.detectChanges();
      this.updateTranslationErrors();
    }
  }

  hasPreviousTranslations(): boolean {
    return this.translateTextService.getActiveIndex() > 0;
  }

  skipActiveTranslation(): void {
    this.checkForUnsavedChanges(() => {
      this.clearTranslation();
      const translatableItem = this.translateTextService.getTextToTranslate();
      this.updateActiveState(translatableItem);
      ({more: this.moreAvailable} = translatableItem);
      this.resetEditor();
    });
  }

  isSubmitted(): boolean {
    return this.activeStatus === 'submitted';
  }

  isTranslationEdited(): boolean {
    if (!this.isTranslationAutoGenerated) {
      return false;
    }

    // Auto-translation is only supported for the html format (string values).
    // For set-of-strings formats the values are arrays; we cannot meaningfully
    // compare them with HTML normalisation, so we treat them as edited.
    if (
      typeof this.activeWrittenTranslation !== 'string' ||
      typeof this.autoGeneratedTranslation !== 'string'
    ) {
      return true;
    }

    const html1: string = this.activeWrittenTranslation;
    const html2: string = this.autoGeneratedTranslation;

    if (html1 === html2) {
      return false;
    }

    const normalize = (html: string): string => {
      // Remove zero-width spaces and trim.
      let str = html.replace(/\u200B/g, '').trim();

      // CKEditor often wraps raw text in <p> tags — strip them for comparison.
      if (str.startsWith('<p>') && str.endsWith('</p>')) {
        str = str.substring(3, str.length - 4).trim();
      }

      // Use DOMParser to decode HTML entities and extract plain text.
      const parsed = new DOMParser().parseFromString(str, 'text/html');
      const text = parsed.body.textContent ?? '';

      // Normalise all whitespace sequences to a single space.
      return text.replace(/\s+/g, ' ').trim();
    };

    if (normalize(html1) === normalize(html2)) {
      return false;
    }

    return true;
  }

  returnToPreviousTranslation(): void {
    this.checkForUnsavedChanges(() => {
      this.clearTranslation();
      const translatableItem =
        this.translateTextService.getPreviousTextToTranslate();
      this.updateActiveState(translatableItem);
      this.moreAvailable = true;
      this.resetEditor();
    });
  }

  isSetOfStringDataFormat(): boolean {
    return (
      this.activeDataFormat ===
        TRANSLATION_DATA_FORMAT_SET_OF_NORMALIZED_STRING ||
      this.activeDataFormat === TRANSLATION_DATA_FORMAT_SET_OF_UNICODE_STRING
    );
  }

  getFormattedContentType(
    contentType?: string,
    interactionId?: InteractionSpecsKey | null,
    contentId?: string | null
  ): string {
    if (!contentType) {
      return '';
    }
    if (contentType === CONTENT_TYPE_METADATA && contentId) {
      if (contentId === EXPLORATION_TITLE_CONTENT_ID) {
        return 'title';
      }
      if (contentId === EXPLORATION_OBJECTIVE_CONTENT_ID) {
        return 'objective';
      }
      if (contentId === TOPIC_NAME_CONTENT_ID) {
        return 'topic name';
      }
      if (contentId === TOPIC_DESCRIPTION_CONTENT_ID) {
        return 'topic description';
      }
      if (contentId.startsWith(EXPLORATION_TAG_CONTENT_ID_PREFIX)) {
        return 'tag';
      }
    }
    switch (contentType) {
      case 'interaction':
        return interactionId + ' interaction';
      case 'ca':
        // Customization_arg. This is typically a button label, input
        // placeholder text, or a multiple choice option.
        return 'label';
      case 'rule':
        return 'input rule';
      // A skill's content types are named after the field they come from, so
      // they are spelled out here rather than shown to the contributor as
      // their raw identifiers.
      case CONTENT_TYPE_SKILL_DESCRIPTION:
        return 'skill description';
      case CONTENT_TYPE_SKILL_EXPLANATION:
        return 'skill explanation';
      case CONTENT_TYPE_MISCONCEPTION_FEEDBACK:
        return 'misconception feedback';
    }
    return contentType;
  }

  getRuleDescription(
    ruleType?: string | null,
    interactionId?: InteractionSpecsKey | null
  ): string {
    if (!ruleType || !interactionId) {
      return '';
    }
    // To match, e.g. "{{x|TranslatableSetOfNormalizedString}},".
    const descriptionPattern = /\{\{\s*(\w+)\s*(\|\s*\w+\s*)?\}\}/;
    const ruleDescription =
      INTERACTION_SPECS[interactionId].rule_descriptions[ruleType];
    return (
      'Answer ' +
      ruleDescription.replace(descriptionPattern, 'the following choices:')
    );
  }

  canTranslatedTextBeSubmitted(): boolean {
    if (!this.isSetOfStringDataFormat()) {
      this.updateTranslationErrors();

      if (
        this.hasSubmitValidationErrors() ||
        this.uploadingTranslation ||
        this.loadingData
      ) {
        return false;
      }

      if (this.hadCopyParagraphError) {
        this.hadCopyParagraphError = false;
      }
    }
    return true;
  }

  hasSubmitValidationErrors(): boolean {
    // The submitter has to confirm every RTE component whose text was
    // translated automatically before submitting.
    if (this.rteComponentsNeedingConfirmation.length > 0) {
      return true;
    }
    return (
      this.hasImgTextError ||
      this.hasIncompleteTranslationError ||
      this.hasLengthValidationError
    );
  }

  suggestTranslatedText(): void {
    if (!this.canTranslatedTextBeSubmitted()) {
      return;
    }

    const proceedWithSubmit = () => {
      if (!this.uploadingTranslation && !this.loadingData) {
        this.siteAnalyticsService.registerContributorDashboardSubmitSuggestionEvent(
          'Translation'
        );
        this.uploadingTranslation = true;
        const imagesData = this.imageLocalStorageService.getStoredImagesData();
        this.imageLocalStorageService.flushStoredImagesData();
        this.translateTextService.suggestTranslatedText(
          this.activeWrittenTranslation,
          this.translationLanguageService.getActiveLanguageCode(),
          imagesData,
          this.activeDataFormat,
          () => {
            this.alertsService.addSuccessMessage(
              'Submitted translation for review.'
            );
            this.clearTranslation();
            this.uploadingTranslation = false;

            if (this.moreAvailable) {
              this.skipActiveTranslation();
              this.resetEditor();
            } else {
              this.closeWithoutUnsavedCheck();
            }
          },
          (errorReason: string) => {
            this.uploadingTranslation = false;
            this.pageContextService.resetImageSaveDestination();
            this.alertsService.clearWarnings();
            this.alertsService.addWarning(errorReason);
            this.closeWithoutUnsavedCheck();
          },
          {
            wasAutoGenerated: this.isTranslationAutoGenerated,
            provider: this.autoGenerationProvider,
            wasEdited: this.isTranslationEdited(),
          }
        );
      }
    };

    const confirmUneditedThenProceed = () => {
      if (this.isTranslationAutoGenerated && !this.isTranslationEdited()) {
        const modalRef = this.ngbModal.open(
          TranslationModalUneditedConfirmationModalComponent,
          {
            backdrop: 'static',
          }
        );
        modalRef.result.then(
          () => proceedWithSubmit(),
          () => {}
        );
      } else {
        proceedWithSubmit();
      }
    };

    if (this.isFormulaAsText(this.activeWrittenTranslation)) {
      const modalRef = this.ngbModal.open(ConfirmFormulaAsTextModalComponent, {
        backdrop: 'static',
      });
      modalRef.result.then(
        () => confirmUneditedThenProceed(),
        () => {}
      );
    } else {
      confirmUneditedThenProceed();
    }
  }

  private clearTranslation(): void {
    this.activeWrittenTranslation = '';
    this.updateTranslationErrors();
  }

  private updateTranslationErrors(): void {
    if (
      this.isSetOfStringDataFormat() ||
      typeof this.textToTranslate !== 'string' ||
      typeof this.activeWrittenTranslation !== 'string' ||
      this.activeWrittenTranslation.length === 0
    ) {
      this.hasImgTextError = false;
      this.hasIncompleteTranslationError = false;
      this.hasLengthValidationError = false;
      return;
    }

    const translationError =
      this.translationValidationService.validateTranslationFromHtmlStrings(
        this.textToTranslate,
        this.activeWrittenTranslation
      );

    this.hasImgTextError =
      translationError.hasDuplicateAltTexts ||
      translationError.hasDuplicateDescriptions;
    this.hasIncompleteTranslationError =
      translationError.hasUntranslatedElements;

    this.hasLengthValidationError = false;
    this.lengthValidationErrorMessage = '';
    const activeContentId = this.translateTextService.activeContentId;
    const metadataLengthLimits: {[contentId: string]: number} = {
      [EXPLORATION_TITLE_CONTENT_ID]: EXPLORATION_TITLE_CHAR_LIMIT,
      [TOPIC_NAME_CONTENT_ID]: AppConstants.MAX_CHARS_IN_TOPIC_NAME,
      [TOPIC_DESCRIPTION_CONTENT_ID]:
        AppConstants.MAX_CHARS_IN_TOPIC_DESCRIPTION,
    };
    const limit = activeContentId
      ? metadataLengthLimits[activeContentId]
      : null;
    if (limit && this.activeWrittenTranslationAsString.length > limit) {
      this.hasLengthValidationError = true;
      this.lengthValidationErrorMessage =
        'Translation exceeds the allowed character limit. The translation ' +
        `for the above content must be ${limit} characters or fewer.`;
    }
  }

  private closeWithoutUnsavedCheck(): void {
    this.activeModal.close();
    this.ckEditorCopyContentService.copyModeActive = false;
  }

  updateTranslatedText(): void {
    if (!this.canTranslatedTextBeSubmitted()) {
      return;
    }

    const confirmUneditedThenProceed = () => {
      if (
        this.isTranslationAutoGenerated &&
        this.activeWrittenTranslation === this.autoGeneratedTranslation
      ) {
        const modalRef = this.ngbModal.open(
          TranslationModalUneditedConfirmationModalComponent,
          {
            backdrop: 'static',
          }
        );
        modalRef.result.then(
          () => {
            this.activeModal.close(this.activeWrittenTranslation);
          },
          () => {}
        );
      } else {
        this.activeModal.close(this.activeWrittenTranslation);
      }
    };

    if (this.isFormulaAsText(this.activeWrittenTranslation)) {
      const modalRef = this.ngbModal.open(ConfirmFormulaAsTextModalComponent, {
        backdrop: 'static',
      });
      modalRef.result.then(
        () => confirmUneditedThenProceed(),
        () => {}
      );
    } else {
      confirmUneditedThenProceed();
    }
  }

  ngOnDestroy(): void {
    // Restore the globally mocked openCustomizationModal function to avoid leaking it to other tests or sessions.
    if (this.originalOpenCustomizationModal) {
      this.rteHelperService.openCustomizationModal = this
        .originalOpenCustomizationModal as (
        componentIsNewlyCreated: boolean,
        componentId: RteComponentId,
        customizationArgSpecs: CustomizationArgsSpecsType,
        attrsCustomizationArgsDict: CustomizationArgsForRteType,
        onSubmitCallback?: (arg0: unknown) => void,
        onDismissCallback?: (widgetShouldBeRemoved: boolean) => void
      ) => void;
    }
    this.pageContextService.resetImageSaveDestination();
    this.pageContextService.resetRteImageFormatsOverride();
    this.windowRef.nativeWindow.removeEventListener(
      'beforeunload',
      this.beforeUnloadHandler
    );
  }
}
