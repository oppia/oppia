// Copyright 2020 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for RteHelperModal.
 */

import {Component, Input, ViewChild, Optional, Inject} from '@angular/core';
import {NgForm} from '@angular/forms';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {
  MatBottomSheetRef,
  MAT_BOTTOM_SHEET_DATA,
} from '@angular/material/bottom-sheet';
import {AppConstants} from 'app.constants';
import cloneDeep from 'lodash/cloneDeep';
import {AlertsService} from 'services/alerts.service';
import {AssetsBackendApiService} from 'services/assets-backend-api.service';
import {PageContextService} from 'services/page-context.service';
import {ExternalRteSaveService} from 'services/external-rte-save.service';
import {ImageLocalStorageService} from 'services/image-local-storage.service';
import {ImageUploadHelperService} from 'services/image-upload-helper.service';
import {ServicesConstants} from 'services/services.constants';
import {FormBuilder, FormGroup, AbstractControl} from '@angular/forms';
import {Subscription} from 'rxjs';
import {HtmlLengthService} from 'services/html-length.service';
import {TranslationLanguageService} from 'pages/exploration-editor-page/translation-tab/services/translation-language.service';
import {ListSchema, UnicodeSchema} from 'services/schema-default-value.service';

const CALCULATION_TYPE_CHARACTER = 'character';

const typedCloneDeep = <T>(obj: T): T => cloneDeep(obj);

type ComponentSpecsType = typeof ServicesConstants.RTE_COMPONENT_SPECS;

// ConvertStringLiteralsToString recursively converts all string literals in a
// type to the string type.
// It uses conditional types to check if T is a string, an object, or
// something else.
type ConvertStringLiteralsToString<T> = T extends string
  ? string // If T is a string, return the string type.
  : T extends object
    ? // // If T is an object, map each key K of T to a new object with the same
      // key but a value of ConvertStringLiteralsToString<T[K]>.
      {[K in keyof T]: ConvertStringLiteralsToString<T[K]>}
    : T; // If T is not a string or an object, return T unchanged.

// CustomizationArgsSpecsType extracts the customization_arg_specs array from
// each component in ComponentSpecsType.
// It uses mapped types to iterate over each key K in ComponentSpecsType, and
// then indexes into the object using [number] to represent any index in the
// array. The spec elements are collected into a single array (instead of a
// union of per-component arrays) so that *ngFor over the specs infers the
// union of spec element types; iterating over a union of arrays would infer a
// single component's spec type and break the template type checks.
export type CustomizationArgsSpecsType = {
  [K in keyof ComponentSpecsType]: ComponentSpecsType[K]['customization_arg_specs'][number];
  // Finally, use [keyof ComponentSpecsType] to create a union of all the spec
  // element types.
}[keyof ComponentSpecsType][];
// CustomizationArgsForRteType maps the customization_arg_specs array to an
// object with keys as 'name' and values as the 'default_value'.
// It uses mapped types and Extract to achieve this.
export type CustomizationArgsForRteType = {
  [K in CustomizationArgsSpecsType[number]['name']]: ConvertStringLiteralsToString<
    // Extract is used to find the correct customization_arg_specs object that
    // has the 'name' property equal to K.
    Extract<CustomizationArgsSpecsType[number], {name: K}>['default_value']
  >;
};

// CustomizationArgsNameAndValueArray creates an array of objects with 'name'
// and 'value' properties for each component.
// The 'name' property comes from the customization_arg_specs, while the 'value'
// property is derived from the 'default_value'.
type CustomizationArgsNameAndValueArray = {
  [K in keyof ComponentSpecsType]: {
    // Extract the 'name' property from the customization_arg_specs array.
    name: ComponentSpecsType[K]['customization_arg_specs'][number]['name'];
    value: // Check if the 'name' property is equal to 'math_content' using a
    // conditional type.
    ComponentSpecsType[K]['customization_arg_specs'][number]['name'] extends 'math_content'
      ? ConvertStringLiteralsToString<
          ComponentSpecsType[K]['customization_arg_specs'][number]['default_value']
        > & {
          svgFile: string | null;
          mathExpressionSvgIsBeingProcessed: boolean;
        }
      : // If the 'name' property is not equal to 'math_content', create a type with
        // the 'default_value' converted to a string.
        ConvertStringLiteralsToString<
          ComponentSpecsType[K]['customization_arg_specs'][number]['default_value']
        >;
  }[];
  // Finally, use [keyof ComponentSpecsType] to create a union.
}[keyof ComponentSpecsType];

// RteComponentId extracts the frontend_id string from
// the component in ComponentSpecsType.
export type RteComponentId = {
  [K in keyof ComponentSpecsType]: ComponentSpecsType[K]['frontend_id'];
}[keyof ComponentSpecsType];

interface RteHelperModalData {
  componentId: RteComponentId;
  customizationArgSpecs: CustomizationArgsSpecsType;
  attrsCustomizationArgsDict: CustomizationArgsForRteType;
  componentIsNewlyCreated: boolean;
}

@Component({
  selector: 'oppia-rte-helper-modal',
  templateUrl: './rte-helper-modal.component.html',
  styleUrls: ['./rte-helper-modal.component.css'],
})
export class RteHelperModalComponent {
  @Input() componentId!: RteComponentId;
  @Input() customizationArgSpecs!: CustomizationArgsSpecsType;
  @Input() attrsCustomizationArgsDict!: CustomizationArgsForRteType;
  @Input() componentIsNewlyCreated!: boolean;
  @Input() isCopied: boolean = false;
  modalIsLoading: boolean = true;
  isSaving: boolean = false;
  errorMessage!: string;
  tmpCustomizationArgs: CustomizationArgsNameAndValueArray = [];
  @ViewChild('schemaForm') schemaForm!: NgForm;
  public customizationArgsForm!: FormGroup;
  customizationArgsFormSubscription!: Subscription;
  COMPONENT_ID_COLLAPSIBLE = 'collapsible';
  COMPONENT_ID_COLLAPSIBLE_HEADING = 'collapsible_heading';
  COMPONENT_ID_COLLAPSIBLE_CONTENT = 'collapsible_content';
  COMPONENT_ID_WORKEDEXAMPLE = 'workedexample';
  COMPONENT_ID_IMAGE = 'image';
  COMPONENT_ID_LINK = 'link';
  COMPONENT_ID_MATH = 'math';
  COMPONENT_ID_SKILLREVIEW = 'skillreview';
  COMPONENT_ID_TABS = 'tabs';
  COMPONENT_ID_TABS_HEADING = 'tabs_heading';
  COMPONENT_ID_TABS_CONTENT = 'tabs_content';
  COMPONENT_ID_VIDEO = 'video';
  // Character limit for various RTE components.
  CHARACTER_LIMITS = {
    collapsible_heading: 200,
    collapsible_content: 500,
    link: 200,
    tabs_heading: 200,
    tabs_content: 500,
    workedexample: 1500,
    default: 500,
  };

  constructor(
    private externalRteSaveService: ExternalRteSaveService,
    private alertsService: AlertsService,
    private fb: FormBuilder,
    private assetsBackendApiService: AssetsBackendApiService,
    private pageContextService: PageContextService,
    private imageLocalStorageService: ImageLocalStorageService,
    private imageUploadHelperService: ImageUploadHelperService,
    private htmlLengthService: HtmlLengthService,
    private translationLanguageService: TranslationLanguageService,
    @Optional() private ngbActiveModal: NgbActiveModal,
    @Optional()
    private rteHelperBottomSheetRef?: MatBottomSheetRef<RteHelperModalComponent>,
    @Optional()
    @Inject(MAT_BOTTOM_SHEET_DATA)
    private data?: RteHelperModalData
  ) {}

  ngOnInit(): void {
    if (this.data) {
      this.componentId = this.data.componentId;
      this.customizationArgSpecs = this.data.customizationArgSpecs;
      this.attrsCustomizationArgsDict = this.data.attrsCustomizationArgsDict;
      this.componentIsNewlyCreated = this.data.componentIsNewlyCreated;
    }
    if (this.rteHelperBottomSheetRef) {
      this.rteHelperBottomSheetRef.keydownEvents().subscribe(event => {
        if (event.key === 'Escape') {
          this.rteHelperBottomSheetRef?.dismiss();
        }
      });
    }
    const activeLanguageCode =
      this.translationLanguageService.getActiveLanguageCode();
    const activeLanguageDirection = activeLanguageCode
      ? this.translationLanguageService.getActiveLanguageDirection()
      : 'auto';

    this.customizationArgSpecs.forEach(
      (spec: CustomizationArgsSpecsType[number]) => {
        if (spec.schema) {
          const schema = (
            (spec.schema.type as string) === 'list'
              ? (spec.schema as unknown as ListSchema).items
              : spec.schema
          ) as UnicodeSchema;
          if (!schema.ui_config) {
            schema.ui_config = {};
          }
          schema.ui_config.languageDirection = activeLanguageDirection;
        }
      }
    );
    for (let i = 0; i < this.customizationArgSpecs.length; i++) {
      const caName = this.customizationArgSpecs[i].name;
      if (caName === 'math_content') {
        // Typescript is not able to infer the correct type of mathValueDict.
        // Hence we manually typecast it to the correct type. When we use
        // typeof caName, it returns a string literal type which is
        // 'math_content'. This helps it narrow down the type of dict to the
        // one corresponding to math content. (i.e. properties like svgFile, etc
        // )
        // TODO(#18219): Remove the typecast once Typescript is able to infer
        // the correct type.
        const mathValueDict = {
          name: caName,
          value: this.attrsCustomizationArgsDict.hasOwnProperty(caName)
            ? typedCloneDeep(this.attrsCustomizationArgsDict[caName])
            : this.customizationArgSpecs[i].default_value,
        } as Extract<
          CustomizationArgsNameAndValueArray[number],
          {name: typeof caName}
        >;
        // If the component being created or edited is math rich text component,
        // we need to pass this extra attribute svgFile to the math RTE editor.
        // The math RTE editor will auto-generate the svgFile based on the
        // rawLatex value and then this file can be saved to the backend when
        // the user clicks on the save button.
        mathValueDict.value.svgFile = null;
        mathValueDict.value.mathExpressionSvgIsBeingProcessed = false;
        (
          this.tmpCustomizationArgs as Extract<
            CustomizationArgsNameAndValueArray[number],
            {name: typeof caName}
          >[]
        ).push(mathValueDict);
      } else {
        // Typescript ends up inferring the union type to be never instead of
        // the correct type. Hence we manually typecast it to the correct type.
        // TODO(#18219): Remove the typecast once Typescript is able to infer
        // the correct type.
        const tmpCustomizationArg = {
          name: caName,
          value: this.attrsCustomizationArgsDict.hasOwnProperty(caName)
            ? typedCloneDeep(this.attrsCustomizationArgsDict[caName])
            : this.customizationArgSpecs[i].default_value,
        } as Extract<
          CustomizationArgsNameAndValueArray[number],
          {name: typeof caName}
        >;
        (
          this.tmpCustomizationArgs as Extract<
            CustomizationArgsNameAndValueArray[number],
            {name: typeof caName}
          >[]
        ).push(tmpCustomizationArg);
      }
    }

    const formGroupControls: {
      [key: string]: AbstractControl;
    } = {};
    this.customizationArgSpecs.forEach((_: unknown, index: number) => {
      formGroupControls[index] = this.fb.control(
        this.tmpCustomizationArgs[index].value
      );
    });

    this.customizationArgsForm = this.fb.group(formGroupControls);

    this.customizationArgsFormSubscription =
      this.customizationArgsForm.valueChanges.subscribe(value => {
        this.onCustomizationArgsFormChange(value);
      });

    setTimeout(() => {
      this.modalIsLoading = false;
    });
  }

  cancel(): void {
    this.isSaving = false;
    const dismissValue = this.componentIsNewlyCreated ? true : false;
    if (this.rteHelperBottomSheetRef) {
      this.rteHelperBottomSheetRef.dismiss(dismissValue);
    } else {
      this.ngbActiveModal.dismiss(dismissValue);
    }
    this.customizationArgsFormSubscription.unsubscribe();
  }

  delete(): void {
    this.isSaving = false;
    if (this.rteHelperBottomSheetRef) {
      this.rteHelperBottomSheetRef.dismiss(true);
    } else {
      this.ngbActiveModal.dismiss(true);
    }
    this.customizationArgsFormSubscription.unsubscribe();
  }

  private dismissWithCancel(): void {
    this.isSaving = false;
    if (this.rteHelperBottomSheetRef) {
      this.rteHelperBottomSheetRef.dismiss('cancel');
    } else {
      this.ngbActiveModal.dismiss('cancel');
    }
  }

  onCustomizationArgsFormChange(value: {
    [key: number]: CustomizationArgsNameAndValueArray[number]['value'];
  }): void {
    this.clearRteErrorMessage();
    if (this.componentId === this.COMPONENT_ID_MATH) {
      let rawLatex: string = (value[0] as {raw_latex: string}).raw_latex;
      let mathExpressionSvgIsBeingProcessed: boolean = (
        value[0] as {
          mathExpressionSvgIsBeingProcessed: boolean;
        }
      ).mathExpressionSvgIsBeingProcessed;
      if (mathExpressionSvgIsBeingProcessed || rawLatex === '') {
        this.updateRteErrorMessage(
          'Waiting for math expression SVG to be processed...'
        );
        return;
      }
    } else if (this.componentId === this.COMPONENT_ID_VIDEO) {
      let start: number = value[1] as number;
      let end: number = value[2] as number;
      if (value[0] === '') {
        this.updateRteErrorMessage(
          'Please ensure that the Youtube URL or id is valid.'
        );
        return;
      }
      if (start !== 0 && start >= end) {
        this.updateRteErrorMessage(
          'Please ensure that the start time of the video is earlier than ' +
            'the end time.'
        );
        return;
      }
    } else if (this.componentId === this.COMPONENT_ID_TABS) {
      // Value[0] corresponds to all tab contents and titles.
      const tabsArray = value[0] as readonly {title: string; content: string}[];
      for (let tabIndex = 0; tabIndex < tabsArray.length; tabIndex++) {
        if (tabsArray[tabIndex].title === '') {
          this.updateRteErrorMessage(
            'Please ensure that the title of tab ' +
              (tabIndex + 1) +
              ' is filled.'
          );
          break;
        } else if (tabsArray[tabIndex].content === '') {
          this.updateRteErrorMessage(
            'Please ensure that the content of tab ' +
              (tabIndex + 1) +
              ' is filled.'
          );
          break;
        } else {
          // Check content length.
          if (
            this.isContentLengthExceeded(
              tabsArray[tabIndex].content,
              this.COMPONENT_ID_TABS_CONTENT
            )
          ) {
            this.updateRteErrorMessage(
              `The content of tab ${tabIndex + 1} is too long. Please use at most ${this.getCharacterLimit(this.COMPONENT_ID_TABS_CONTENT)} characters.`
            );
            break;
          }

          // Check title length.
          if (
            this.isContentLengthExceeded(
              tabsArray[tabIndex].title,
              this.COMPONENT_ID_TABS_HEADING
            )
          ) {
            this.updateRteErrorMessage(
              `The title of tab ${tabIndex + 1} is too long. Please use at most ${this.getCharacterLimit(this.COMPONENT_ID_TABS_HEADING)} characters.`
            );
            break;
          }

          this.updateRteErrorMessage('');
        }
      }
    } else if (this.componentId === this.COMPONENT_ID_LINK) {
      let url: string = value[0] as string;
      let text: string = value[1] as string;

      // Check URL and text lengths.
      if (this.isContentLengthExceeded(url, this.COMPONENT_ID_LINK)) {
        this.updateRteErrorMessage(
          `The URL is too long. Please use at most ${this.getCharacterLimit(this.COMPONENT_ID_LINK)} characters.`
        );
        return;
      }

      if (this.isContentLengthExceeded(text, this.COMPONENT_ID_LINK)) {
        this.updateRteErrorMessage(
          `The link text is too long. Please use at most ${this.getCharacterLimit(this.COMPONENT_ID_LINK)} characters.`
        );
        return;
      }

      if (!text.trim()) {
        value[1] = url;
        text = url;
      } else {
        // First check if the `text` looks like a URL.
        const suffixes = ['.com', '.org', '.edu', '.gov'];
        let textLooksLikeUrl = suffixes.some(suffix => text.endsWith(suffix));
        if (!textLooksLikeUrl) {
          this.clearRteErrorMessage();
        } else {
          // If the text looks like a URL, strip the leading 'http://' or
          // 'https://' or 'www.'.
          const prefixes = ['https://', 'http://', 'www.'];
          for (const prefix of prefixes) {
            if (url.startsWith(prefix)) {
              url = url.substring(prefix.length);
            }
            if (text.startsWith(prefix)) {
              text = text.substring(prefix.length);
            }
          }
          // After the cleanup, if the strings are not equal, then we do not
          // allow the lesson creator to save it.
          if (url !== text) {
            this.updateRteErrorMessage(
              'It seems like clicking on this link will lead the user to a ' +
                'different URL than the text specifies. Please change the text.'
            );
            return;
          }
        }
      }
    } else if (this.componentId === this.COMPONENT_ID_COLLAPSIBLE) {
      // Check heading and content lengths for collapsible components.
      if (
        value[0] &&
        this.isContentLengthExceeded(
          value[0] as string,
          this.COMPONENT_ID_COLLAPSIBLE_HEADING
        )
      ) {
        this.updateRteErrorMessage(
          `The heading is too long. Please use at most ${this.getCharacterLimit(this.COMPONENT_ID_COLLAPSIBLE_HEADING)} characters.`
        );
        return;
      }

      if (
        value[1] &&
        this.isContentLengthExceeded(
          value[1] as string,
          this.COMPONENT_ID_COLLAPSIBLE_CONTENT
        )
      ) {
        this.updateRteErrorMessage(
          `The content is too long. Please use at most ${this.getCharacterLimit(this.COMPONENT_ID_COLLAPSIBLE_CONTENT)} characters.`
        );
        return;
      }
    } else if (this.componentId === this.COMPONENT_ID_WORKEDEXAMPLE) {
      if (
        value[0] &&
        this.isContentLengthExceeded(
          value[0] as string,
          this.COMPONENT_ID_WORKEDEXAMPLE
        )
      ) {
        this.updateRteErrorMessage(
          `The question is too long. Please use at most ${this.getCharacterLimit(this.COMPONENT_ID_WORKEDEXAMPLE)} characters.`
        );
        return;
      } else if (value[0] === '') {
        this.updateRteErrorMessage(
          'Please ensure the worked example has a question.'
        );
      }

      if (
        value[1] &&
        this.isContentLengthExceeded(
          value[1] as string,
          this.COMPONENT_ID_WORKEDEXAMPLE
        )
      ) {
        this.updateRteErrorMessage(
          `The answer is too long. Please use at most ${this.getCharacterLimit(this.COMPONENT_ID_WORKEDEXAMPLE)} characters.`
        );
        return;
      } else if (value[1] === '') {
        this.updateRteErrorMessage(
          'Please ensure the worked example has an answer.'
        );
      }
    }
  }

  /**
   * Checks if the HTML content length exceeds the character limit for the specified component.
   * @param content The HTML content to check
   * @param componentId The ID of the component
   * @returns True if the content length exceeds the limit, false otherwise
   */
  isContentLengthExceeded(content: string, componentId: string): boolean {
    if (!content) {
      return false;
    }

    return Boolean(
      this.htmlLengthService.computeHtmlLength(
        content,
        CALCULATION_TYPE_CHARACTER
      ) > this.getCharacterLimit(componentId)
    );
  }

  /**
   * Returns the character limit for the specified component type.
   * @param componentId The ID of the component
   * @returns The character limit for the component
   */
  getCharacterLimit(componentId: string): number {
    return (
      (this.CHARACTER_LIMITS as Record<string, number>)[componentId] ||
      this.CHARACTER_LIMITS.default
    );
  }

  isErrorMessageNonempty(): boolean {
    if (this.errorMessage && this.errorMessage !== '') {
      return true;
    }
    return false;
  }

  updateRteErrorMessage(errorMessage: string): void {
    this.errorMessage = errorMessage;
  }

  clearRteErrorMessage(): void {
    this.errorMessage = '';
  }

  async save(): Promise<void> {
    if (this.isSaving) {
      return;
    }
    this.isSaving = true;
    try {
      for (let index in this.customizationArgsForm.value) {
        this.tmpCustomizationArgs[Number(index)].value =
          this.customizationArgsForm.value[index];
      }
      this.externalRteSaveService.onExternalRteSave.emit();

      const customizationArgsDict: {
        [Prop in keyof CustomizationArgsForRteType]?: CustomizationArgsForRteType[Prop];
      } = {};
      // For the case of the math rich text components, we need to handle the
      // saving of the generated SVG file here because the process of saving
      // the SVG is asynchronous and the saving of SVG to the backend is to
      // be done only after the user clicks on the save button.
      // The saving of SVGs to the backend cannot be done in the math RTE editor
      // because the control is passed to this function as soon as the user
      // clicks on the save button.
      if (this.componentId === this.COMPONENT_ID_MATH) {
        // The tmpCustomizationArgs is guaranteed to have only one element for
        // the case of math rich text component.
        // We know that this is a math rich text component. Hence we can make the
        // the type more specific.
        const tmpCustomizationArgs = this.tmpCustomizationArgs as Extract<
          CustomizationArgsNameAndValueArray[number],
          {name: 'math_content'}
        >[];
        const svgFile = tmpCustomizationArgs[0].value.svgFile;
        const svgFileName = tmpCustomizationArgs[0].value.svg_filename;
        const rawLatex = tmpCustomizationArgs[0].value.raw_latex;
        if (rawLatex === '' || svgFileName === '') {
          this.alertsService.addWarning(
            'The rawLatex or svgFileName for a Math expression should not ' +
              'be empty.'
          );
          this.dismissWithCancel();
          return;
        }

        const existingMathContent = this.attrsCustomizationArgsDict
          ?.math_content as
          | {raw_latex?: string; svg_filename?: string}
          | undefined;
        // If the math expression is unchanged and an svg_filename already exists,
        // there is no need to re-upload the same SVG file to the backend.
        if (
          !this.isCopied &&
          existingMathContent &&
          existingMathContent.svg_filename &&
          existingMathContent.raw_latex === rawLatex
        ) {
          const mathContentDict = {
            raw_latex: rawLatex,
            svg_filename: existingMathContent.svg_filename,
          };
          const caName = tmpCustomizationArgs[0].name;
          customizationArgsDict[caName] = mathContentDict;
          if (this.rteHelperBottomSheetRef) {
            this.rteHelperBottomSheetRef.dismiss(customizationArgsDict);
          } else {
            this.ngbActiveModal.close(customizationArgsDict);
          }
          return;
        }

        if (!svgFile) {
          this.alertsService.addWarning('SVG file is missing.');
          this.dismissWithCancel();
          return;
        }
        const resampledFile =
          this.imageUploadHelperService.convertImageDataToImageFile(svgFile);

        if (!resampledFile) {
          this.alertsService.addWarning('Failed to process SVG file.');
          this.dismissWithCancel();
          return;
        }

        let maxAllowedFileSize;
        if (
          this.pageContextService.getEntityType() ===
          AppConstants.ENTITY_TYPE.BLOG_POST
        ) {
          const ONE_MB_IN_BYTES = 1 * 1024 * 1024;
          maxAllowedFileSize = ONE_MB_IN_BYTES;
        } else {
          const HUNDRED_KB_IN_BYTES = 100 * 1024;
          maxAllowedFileSize = HUNDRED_KB_IN_BYTES;
        }
        if (resampledFile.size > maxAllowedFileSize) {
          this.alertsService.addInfoMessage(
            `The SVG file generated exceeds ${maxAllowedFileSize / 1024}` +
              ' KB. Please split the expression into smaller ones.' +
              "   Example: x^2 + y^2 + z^2 can be split as 'x^2 + y^2' " +
              "and '+ z^2'",
            5000
          );
          this.dismissWithCancel();
          return;
        }
        if (
          this.pageContextService.getImageSaveDestination() ===
          AppConstants.IMAGE_SAVE_DESTINATION_LOCAL_STORAGE
        ) {
          if (svgFileName && svgFile) {
            this.imageLocalStorageService.saveImage(svgFileName, svgFile);
          }
          const mathContentDict = {
            raw_latex: rawLatex,
            svg_filename: svgFileName,
          };
          const caName = tmpCustomizationArgs[0].name;
          customizationArgsDict[caName] = mathContentDict;
          if (this.rteHelperBottomSheetRef) {
            this.rteHelperBottomSheetRef.dismiss(customizationArgsDict);
          } else {
            this.ngbActiveModal.close(customizationArgsDict);
          }
          return;
        }
        const entityType = this.pageContextService.getEntityType();
        const entityId = this.pageContextService.getEntityId();
        if (!entityType || !entityId) {
          this.alertsService.addWarning(
            'Error: Could not retrieve entity type or entity ID.'
          );
          this.dismissWithCancel();
          return;
        }
        await this.assetsBackendApiService
          .saveMathExpressionImage(
            resampledFile,
            svgFileName,
            entityType,
            entityId
          )
          .then(
            response => {
              const mathContentDict = {
                raw_latex: rawLatex,
                svg_filename: response.filename,
              };
              const caName = tmpCustomizationArgs[0].name;
              customizationArgsDict[caName] = mathContentDict;
              if (this.rteHelperBottomSheetRef) {
                this.rteHelperBottomSheetRef.dismiss(customizationArgsDict);
              } else {
                this.ngbActiveModal.close(customizationArgsDict);
              }
            },
            errorResponse => {
              this.alertsService.addWarning(
                errorResponse.error || 'Error communicating with server.'
              );
              this.dismissWithCancel();
            }
          );
      } else {
        for (let i = 0; i < this.tmpCustomizationArgs.length; i++) {
          const caName = this.tmpCustomizationArgs[i].name;
          if (this.componentId === this.COMPONENT_ID_VIDEO) {
            if (caName === 'video_id') {
              this.tmpCustomizationArgs[i].value =
                this.extractVideoIdFromVideoUrl(
                  this.tmpCustomizationArgs[i].value.toString()
                );
            }
          }
          (
            customizationArgsDict as {
              [Prop in CustomizationArgsNameAndValueArray[number]['name']]: CustomizationArgsNameAndValueArray[number]['value'];
            }
          )[caName] = this.tmpCustomizationArgs[i].value;
        }
        if (this.rteHelperBottomSheetRef) {
          this.rteHelperBottomSheetRef.dismiss(customizationArgsDict);
        } else {
          this.ngbActiveModal.close(customizationArgsDict);
        }
        this.customizationArgsFormSubscription.unsubscribe();
      }
    } finally {
      this.isSaving = false;
    }
  }

  extractVideoIdFromVideoUrl(url: string): string {
    const videoUrl = url.split(/(vi\/|v=|\/v\/|youtu\.be\/|\/embed\/)/);
    return videoUrl[2] !== undefined
      ? videoUrl[2].split(/[^0-9a-z_\-]/i)[0]
      : videoUrl[0];
  }
}
