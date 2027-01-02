// Copyright 2018 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Directive for CK Editor.
 * NOTE: The way we show rich text components in CKEditor is by using Web
 * components. We don't create an angular view inside ckeditor. In our case,
 * the web components can't have the same selector as the angular component even
 * though they are literally the same component and use the same class. This is
 * because using the same selector is causing issues in the angular view as
 * angular creates a component instance and adds it to the view. When adding to
 * the view, it will also create a node with the selector we have specified.
 * Usually, this has no effect as there is no element in the web-browser
 * registered by the selector. But in our case, we did it to show rte components
 * in the ck-editor view.
 *
 * In order to overcome this situation, ck-editor uses the same component but we
 * register it with a different selector. The selector prefix is now
 * oppia-noninteractive-ckeditor-* instead of oppia-noninteractive we have for
 * the angular counterpart. This just an internal representation and the value
 * emitted to the parent component doesn't have oppia-noninteractive-ckeditor-*
 * tags, They have the normal oppia-noninteractive tags in them. Similarly, for
 * the value that's passed in, we don't expect oppia-noninteractive-ckeditor-*
 * tags. We expect the normal angular version of our tags and that is converted
 * on the fly.
 */

import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  OnInit,
  ViewChild,
  Renderer2,
} from '@angular/core';
import {AppConstants} from 'app.constants';
import {OppiaAngularRootComponent} from 'components/oppia-angular-root.component';
import {ExternalRteSaveService} from 'services/external-rte-save.service';
import {PageContextService} from 'services/page-context.service';
import {CkEditorCopyContentService} from './ck-editor-copy-content.service';
import {InternetConnectivityService} from 'services/internet-connectivity.service';
import {Subscription} from 'rxjs';
import {
  RteHelperService,
  RteComponentSpecs,
} from './ck-editor-4-widgets.initializer';
import {CkEditorLoaderService} from './ck-editor-4-loader.service';

interface UiConfig {
  (): UiConfig;
  rte_component_config_id: string;
  hide_complex_extensions: boolean;
  startupFocusEnabled?: boolean;
  language?: string;
  languageDirection?: string;
}

interface ExtendedCKEditorConfig extends CKEDITOR.config {
  rte_component_config_id?: string;
}
export interface RteConfig extends CKEDITOR.config {
  format_heading?: CKEDITOR.config.styleObject;
  format_normal?: CKEDITOR.config.styleObject;
  rte_component_config_id?: string;
}

@Component({
  selector: 'ck-editor-4-rte',
  templateUrl: './ck-editor-4-rte.component.html',
  styleUrls: ['./ck-editor-4-rte.component.css'],
})
export class CkEditor4RteComponent
  implements AfterViewInit, OnChanges, OnDestroy, OnInit
{
  @Input() uiConfig!: UiConfig;
  @Input() value: string = '';
  @Output() valueChange: EventEmitter<string> = new EventEmitter();
  rteHelperService: RteHelperService;
  ck!: CKEDITOR.editor;
  currentValue: string = '';
  connectedToInternet = true;
  headersEnabled = false;
  windowIsNarrow = false;
  componentsThatRequireInternet: string[] = [];
  subscriptions: Subscription;
  // A RegExp for matching rich text components.
  componentRe = /(<(oppia-noninteractive-(.+?))\b[^>]*>)[\s\S]*?<\/\2>/g;

  configError: string | null = null;
  pasteError: string | null = null;
  pendingPasteData: string | null = null;
  pendingPasteValidContent: string | null = null;
  showPasteConfirmation: boolean = false;

  @ViewChild('oppiaRTE') oppiaRTE!: ElementRef;

  // Set when the component is destroyed, so that CKEditor is not set up
  // on a component that was removed while CKEditor was still loading.
  private isDestroyed = false;

  constructor(
    private ckEditorCopyContentService: CkEditorCopyContentService,
    private ckEditorLoaderService: CkEditorLoaderService,
    private pageContextService: PageContextService,
    private elementRef: ElementRef,
    private externalRteSaveService: ExternalRteSaveService,
    private internetConnectivityService: InternetConnectivityService,
    private renderer: Renderer2
  ) {
    this.rteHelperService =
      OppiaAngularRootComponent.rteHelperService as RteHelperService;
    this.subscriptions = new Subscription();
  }

  ngOnInit(): void {
    this.validateConfiguration();
    this.subscriptions.add(
      this.internetConnectivityService.onInternetStateChange.subscribe(
        internetAccessible => {
          if (internetAccessible) {
            this.enableRTEicons();
            this.connectedToInternet = internetAccessible;
          } else {
            this.disableRTEicons();
            this.connectedToInternet = internetAccessible;
          }
        }
      )
    );

    // The 'change' event above can fire asynchronously, so if the user
    // types quickly and clicks save immediately, the model may still hold
    // stale data. This subscription guarantees a synchronous flush right
    // before the save logic runs, eliminating the race condition.
    this.subscriptions.add(
      this.externalRteSaveService.onExternalRteSave.subscribe(() => {
        if (this.ck) {
          this.syncEditorData(this.ck);
        }
      })
    );
  }

  private validateConfiguration(): void {
    if (!this.uiConfig || !this.uiConfig.rte_component_config_id) {
      this.configError =
        'No component set specified. Please provide a "rte_component_config_id" config in uiConfig.';
      console.error('Error: ' + this.configError);
      return;
    }

    // Get component list from AppConstants.
    const rteComponents = this.uiConfig.rte_component_config_id;
    const componentList = (
      AppConstants.RTE_COMPONENT_CONFIGS as Record<string, readonly string[]>
    )[rteComponents];

    if (!componentList) {
      this.configError = `Component set "${rteComponents}" is not defined in AppConstants.RTE_COMPONENT_CONFIGS.`;
      console.error('Error: ' + this.configError);
      return;
    }
  }

  private validatePastedContent(content: string): {
    isValid: boolean;
    invalidComponents: string[];
    validContent: string;
    hasValidContent: boolean;
  } {
    if (this.configError || !content) {
      return {
        isValid: true,
        invalidComponents: [],
        validContent: content || '',
        hasValidContent: false,
      };
    }

    const invalidComponents: string[] = [];
    const {names: enabledComponents} = this.getEnabledComponents();
    let validContent = content;

    // Find all RTE components in the pasted content.
    const componentMatches = Array.from(content.matchAll(this.componentRe));

    for (const match of componentMatches) {
      const componentParts = match[3]; // E.g., "collapsible" or "ckeditor-collapsible".

      // Extract the actual component name (remove 'ckeditor-' prefix if present)
      let componentName = componentParts;
      if (componentName.startsWith('ckeditor-')) {
        componentName = componentName.substring('ckeditor-'.length);
      }

      // Check if this component is enabled in the current editor.
      if (!enabledComponents.includes(componentName)) {
        if (!invalidComponents.includes(componentName)) {
          invalidComponents.push(componentName);
        }
        // Remove the invalid component from validContent.
        validContent = validContent.replace(match[0], '');
      }
    }

    // Remove empty oppia-rte-component-container divs that might be left after
    // component removal.
    validContent = validContent.replace(
      /<div[^>]*class="[^"]*oppia-rte-component-container[^"]*"[^>]*>\s*<\/div>/g,
      ''
    );

    // Also handle cases where the div might have other attributes or the class
    // might be in different positions.
    validContent = validContent.replace(
      /<div[^>]*oppia-rte-component-container[^>]*>\s*<\/div>/g,
      ''
    );

    // Clean up any empty paragraphs or extra whitespace left after removing components.
    validContent = validContent.replace(/<p>\s*<\/p>/g, '');
    validContent = validContent.replace(/<div>\s*<\/div>/g, '');

    // Clean up invisible characters and whitespace.
    validContent = validContent
      .replace(/&nbsp;/g, ' ')
      .replace(/&zwsp;/g, '')
      .replace(/&#8203;/g, '')
      .replace(/&#x200B;/g, '')
      .replace(/\u200B/g, '')
      .replace(/\u00A0/g, ' ')
      .replace(/\u2060/g, '')
      .replace(/\uFEFF/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    // Clean up any empty tags that might be left after cleaning invisible characters.
    validContent = validContent
      .replace(/<p>\s*<\/p>/g, '')
      .replace(/<div>\s*<\/div>/g, '')
      .replace(/<span>\s*<\/span>/g, '')
      .trim();

    // Check if there's meaningful content left after cleaning
    // Remove any remaining HTML tags to check for actual text content.
    // See https://stackoverflow.com/a/63875063
    let tempDiv = document.createElement('div');
    // eslint-disable-next-line oppia/no-inner-html
    tempDiv.innerHTML = validContent;
    let textOnlyContent = tempDiv.textContent?.trim() ?? '';

    // Remove all kinds of whitespace characters and HTML entities that aren't visible content.
    textOnlyContent = textOnlyContent
      .replace(/&nbsp;/g, ' ')
      .replace(/&zwsp;/g, '')
      .replace(/&#8203;/g, '')
      .replace(/&#x200B;/g, '')
      .replace(/\u200B/g, '')
      .replace(/\u00A0/g, ' ')
      .replace(/\u2060/g, '')
      .replace(/\uFEFF/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    const hasMeaningfulContent = textOnlyContent.length > 0;

    // Only return hasValidContent as true if there are invalid components AND meaningful valid content.
    const hasValidContent =
      invalidComponents.length > 0 && hasMeaningfulContent;

    return {
      isValid: invalidComponents.length === 0,
      invalidComponents,
      validContent,
      hasValidContent,
    };
  }

  private showPasteError(invalidComponents: string[]): void {
    const componentList = invalidComponents.join(', ');
    this.pasteError = `The following component${invalidComponents.length > 1 ? 's are' : ' is'} not supported in this editor: ${componentList}. Please do not add ${invalidComponents.length > 1 ? 'them' : 'it'} here.`;
    this.showPasteConfirmation = false; // Ensure confirmation dialog is not shown
    this.pendingPasteValidContent = null; // Clear any pending valid content
    // Log the error for debugging.
    console.warn(
      'Paste blocked due to invalid Rich-text editor components:',
      invalidComponents
    );
  }

  private showPasteConfirmationBox(
    invalidComponents: string[],
    validContent: string
  ): void {
    const componentList = invalidComponents.join(', ');
    this.pasteError = `The pasted content contains unsupported component${invalidComponents.length > 1 ? 's' : ''}: ${componentList}. Would you like to paste only the valid content?`;
    this.pendingPasteValidContent = validContent;
    this.showPasteConfirmation = true; // Show confirmation dialog.
    console.warn(
      'Paste contains invalid components, asking user for confirmation:',
      invalidComponents
    );
  }

  private clearPasteError(): void {
    this.pasteError = null;
    this.showPasteConfirmation = false;
    this.pendingPasteData = null;
    this.pendingPasteValidContent = null;
  }

  // Public method to get the current paste error (for template usage)
  getPasteError(): string | null {
    return this.pasteError;
  }

  shouldShowPasteConfirmation(): boolean {
    return this.showPasteConfirmation;
  }

  // Public method to manually dismiss the paste error.
  dismissPasteError(): void {
    this.clearPasteError();
  }

  confirmSelectivePaste(): void {
    if (this.pendingPasteValidContent && this.ck) {
      // Insert the valid content at the current cursor position.
      this.ck.insertHtml(this.pendingPasteValidContent);
      this.clearPasteError();

      // Force Angular change detection.
      setTimeout(() => {
        this.elementRef.nativeElement.dispatchEvent(new Event('change'));
      }, 0);
    }
  }

  rejectSelectivePaste(): void {
    this.clearPasteError();
    // Focus back to the editor.
    if (this.ck) {
      setTimeout(() => {
        this.ck.focus();
      }, 100);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.configError) {
      return;
    }
    // Ckeditor 'change' event gets triggered when a user types. In the
    // change listener, value is set and it triggers the ngOnChanges
    // lifecycle hook. This cannot be avoided so we check if the currentValue
    // is the same as the detected change passed to ngOnChanges. If so, return.
    if (this.currentValue === changes.value?.currentValue) {
      return;
    }
    // If ngOnChanges is called first, it means that the input 'value' to
    // this component has changed without a user manually typing something.
    // In such cases, call ck.setData() to update ckeditor with the latest
    // input value. This can happen, for example, if there exists a list of
    // ck-editor-4-rte components on a page, and the list is reordered or
    // certain elements are deleted, then the values passed to the individual
    // components may change without re-rendering each of the components,
    // in such cases, it is sufficient to update the ckeditor instance manually
    // with the latest value.

    // Angular lifecycle methods on NgModel write null to the value property.
    // Initializing this properly won't work as Angular will overwrite the
    // value after it has been initialized.
    // Since string methods are used on value variable, so it can't be null or
    // undefined. When we move to reactive forms, this won't be a problem.
    // TODO(#15458): Change the ternary statement to "let value = this.value".
    let value = this.value ? this.value : '';
    // Refer to the note at the top of the file for the reason behind replace.
    value = value.replace(
      /<oppia-noninteractive-/g,
      '<oppia-noninteractive-ckeditor-'
    );
    // Refer to the note at the top of the file for the reason behind replace.
    value = value.replace(
      /<\/oppia-noninteractive-/g,
      '</oppia-noninteractive-ckeditor-'
    );
    this.value = value;
    if (this.ck && this.ck.status === 'ready' && changes.value) {
      this.ck.setData(this.wrapComponents(this.value));
    }
  }

  /**
   * Creates a CKEditor configuration.
   * @param config CKEditor config to add to
   * @param uiConfig Parameters to add to CKEditor config
   * @param pluginNames Comma separated list of plugin names
   * @param buttonNames Array of button names for RTE components
   * @param extraAllowedContentRules Additional allowed content rules for
   * CKEDITOR.editor.filter
   * @param sharedSpaces IDs of the page elements that will store the editor
   * UI elements
   */
  private _createCKEditorConfig(
    uiConfig: UiConfig,
    pluginNames: string,
    buttonNames: string[],
    extraAllowedContentRules: string,
    sharedSpaces: CKEDITOR.sharedSpace
  ): CKEDITOR.config {
    // Language configs use default language when undefined.
    const ckConfig: RteConfig = {
      extraPlugins: 'pre,sharedspace,' + pluginNames,
      startupFocus: true,
      removePlugins: 'contextmenu,tabletools,tableselection,indentblock',
      title: false,
      floatSpaceDockedOffsetY: 15,
      extraAllowedContent: extraAllowedContentRules,
      forcePasteAsPlainText: true,
      sharedSpaces: sharedSpaces,
      skin:
        'bootstrapck,' + '/third_party/ckeditor-bootstrapck/skins/bootstrapck/',
      toolbar: [
        {
          name: 'basicstyles',
          items: ['Bold', '-', 'Italic'],
        },
        {
          name: 'paragraph',
          items: [
            'NumberedList',
            '-',
            'BulletedList',
            '-',
            'Pre',
            '-',
            'Blockquote',
            '-',
            'Indent',
            '-',
            'Outdent',
            'Format',
          ],
        },
        {
          name: 'rtecomponents',
          items: buttonNames,
        },
        {
          name: 'document',
          items: ['Source'],
        },
      ],
      format_tags: 'heading;normal',
      format_heading: {
        element: 'h1',
        name: 'Heading',
      },
      format_normal: {
        element: 'div',
        name: 'Normal',
      },
    };

    if (!uiConfig) {
      return ckConfig;
    }

    if (uiConfig.language) {
      ckConfig.language = uiConfig.language;
      ckConfig.contentsLanguage = uiConfig.language;
    }
    if (uiConfig.languageDirection) {
      ckConfig.contentsLangDirection = uiConfig.languageDirection;
    }
    if (uiConfig.startupFocusEnabled !== undefined) {
      ckConfig.startupFocus = uiConfig.startupFocusEnabled;
    }

    return ckConfig;
  }

  /**
   * Before data is loaded into CKEditor, we need to wrap every rte
   * component in a span (inline) or div (block).
   * For block elements, we add an overlay div as well.
   */
  wrapComponents(html: string): string {
    if (html === undefined) {
      return html;
    }
    return html.replace(
      this.componentRe,
      (match: string, p1: string, p2: string, p3: string) => {
        // Here we remove the 'ckeditor' part of the string p3 to get the name
        // of the RTE Component.
        let rteComponentName = p3.split('-')[1] || p3;

        if (this.rteHelperService.isInlineComponent(rteComponentName)) {
          return `<span type="oppia-noninteractive-${p3}">${match}</span>`;
        } else {
          return (
            '<div type="oppia-noninteractive-' +
            p3 +
            '"' +
            'class="oppia-rte-component-container">' +
            match +
            '</div>'
          );
        }
      }
    );
  }

  // Determine which components should be displayed based on the UI configuration.
  private getEnabledComponents(): {
    names: string[];
    icons: string[];
    componentsThatRequireInternet: string[];
  } {
    const _RICH_TEXT_COMPONENTS = this.rteHelperService.getRichTextComponents();
    const result: {
      names: string[];
      icons: string[];
      componentsThatRequireInternet: string[];
    } = {
      names: [],
      icons: [],
      componentsThatRequireInternet: [],
    };

    if (this.configError) {
      return result;
    }

    // Get component list from AppConstants.
    const rteComponents = this.uiConfig.rte_component_config_id;
    const componentList = (
      AppConstants.RTE_COMPONENT_CONFIGS as Record<string, readonly string[]>
    )[rteComponents];

    if (!componentList) {
      return result;
    }

    // Filter components based on the defined list and other criteria.
    _RICH_TEXT_COMPONENTS.forEach((componentDefn: RteComponentSpecs) => {
      // Check if component is in the specified component list.
      const isInComponentList = componentList.includes(componentDefn.id);

      const hideComplexExtensionFlag =
        this.uiConfig &&
        this.uiConfig.hide_complex_extensions &&
        componentDefn.isComplex;

      if (isInComponentList && !hideComplexExtensionFlag) {
        result.names.push(componentDefn.id);
        result.icons.push(componentDefn.iconDataUrl);
      }

      if (componentDefn.requiresInternet) {
        result.componentsThatRequireInternet.push(componentDefn.id);
      }
    });

    return result;
  }

  ngAfterViewInit(): void {
    if (this.configError) {
      return;
    }
    // Hide the editor until it is fully loaded after `instanceReady`
    // is fired. This sets the style for `ck-editor-4-rte`. It is done
    // before CKEditor is loaded, so that the editor is never shown
    // before it is ready.
    this.elementRef.nativeElement.setAttribute('style', 'display: None');
    // Show the loading text.
    const loadingDiv = document.createElement('div');
    loadingDiv.innerText = 'Loading...';
    // This div is placed as a child of `schema-based-editor`.
    this.elementRef.nativeElement.parentElement.appendChild(loadingDiv);

    this.ckEditorLoaderService.load(this.rteHelperService).then(() => {
      if (this.isDestroyed) {
        loadingDiv.remove();
        return;
      }
      this.initializeCkEditor(loadingDiv);
    });
  }

  private initializeCkEditor(loadingDiv: HTMLElement): void {
    const {names, icons, componentsThatRequireInternet} =
      this.getEnabledComponents();
    this.componentsThatRequireInternet = componentsThatRequireInternet;

    var editable =
      this.elementRef.nativeElement.querySelectorAll('.oppia-rte-resizer');
    var resize = () => {
      editable.forEach((element: HTMLElement) => {
        this.renderer.setStyle(element, 'width', '100%');
      });
    };
    editable.forEach((element: HTMLElement) => {
      this.renderer.listen(element, 'change', resize);
      this.renderer.listen(element, 'click', resize);
    });

    /**
     * Create rules to allow all the rich text components and
     * their wrappers and overlays.
     * See format of filtering rules here:
     * http://docs.ckeditor.com/#!/guide/dev_allowed_content_rules
     */
    // Allow the component tags with any attributes and classes.
    var componentRule =
      names
        .map(name => {
          return 'oppia-noninteractive-ckeditor-' + name;
        })
        .join(' ') + '(*)[*];';
    // Allow the inline component wrapper, which is a
    // span with a "type" attribute.
    var inlineWrapperRule = ' span[type];';
    // Allow the block component wrapper, which is a div
    // with a "type" attribute and a CSS class.
    var blockWrapperRule = ' div(oppia-rte-component-container)[type];';
    // Allow the transparent block component overlay, which is
    // a div with a CSS class.
    var blockOverlayRule = ' div(oppia-rte-component-overlay);';
    // Put all the rules together.
    var extraAllowedContentRules =
      componentRule + inlineWrapperRule + blockWrapperRule + blockOverlayRule;
    var pluginNames = names
      .map(name => {
        return 'oppia' + name;
      })
      .join(',');
    var buttonNames: string[] = [];
    if (this.pageContextService.canAddOrEditComponents()) {
      names.forEach(name => {
        buttonNames.push('Oppia' + name);
        buttonNames.push('-');
      });
    }
    buttonNames.pop();

    // Enable format headers in CKE editor for blog post editor rte.
    this.headersEnabled = this.pageContextService.isInBlogPostEditorPage();

    // Add external plugins.
    CKEDITOR.plugins.addExternal(
      'sharedspace',
      '/third_party/ckeditor/plugins/sharedspace/',
      'plugin.js'
    );
    // Pre plugin is not available for 4.12.1 version of CKEditor. This is
    // a self created plugin (other plugins are provided by CKEditor).
    CKEDITOR.plugins.addExternal(
      'pre',
      '/extensions/ckeditor_plugins/pre/',
      'plugin.js'
    );

    const sharedSpaces = {
      top: this.elementRef.nativeElement.children[0].children[0] as HTMLElement,
    };

    const ckConfig = this._createCKEditorConfig(
      this.uiConfig,
      pluginNames,
      buttonNames,
      extraAllowedContentRules,
      sharedSpaces
    ) as ExtendedCKEditorConfig;

    if (this.uiConfig && this.uiConfig.rte_component_config_id) {
      ckConfig.rte_component_config_id = this.uiConfig.rte_component_config_id;
    }

    // Initialize CKEditor.
    var ck = CKEDITOR.inline(
      this.elementRef.nativeElement.children[0].children[1] as HTMLElement,
      ckConfig
    );

    ck.on('instanceReady', () => {
      // Show the editor now that it is fully loaded.
      (this.elementRef.nativeElement as HTMLElement).setAttribute(
        'style',
        'display: block'
      );
      // Remove the loading text.
      this.elementRef.nativeElement.parentElement.removeChild(loadingDiv);
      // Set the css and icons for each toolbar button.
      names.forEach((name, index) => {
        var icon = icons[index];
        var button = this.elementRef.nativeElement.querySelector(
          '.cke_button__oppia' + name
        );

        if (button) {
          this.renderer.setStyle(
            button,
            'background-image',
            `url("/extensions${icon}")`
          );
          this.renderer.setStyle(button, 'background-position', 'center');
          this.renderer.setStyle(button, 'background-repeat', 'no-repeat');
          this.renderer.setStyle(button, 'height', '24px');
          this.renderer.setStyle(button, 'width', '24px');
          this.renderer.setStyle(button, 'padding', '0px 0px');
        }
      });

      var separators = this.elementRef.nativeElement.querySelectorAll(
        '.cke_toolbar_separator'
      );
      separators.forEach((separator: HTMLElement) => {
        this.renderer.setStyle(separator, 'height', '22px');
      });

      const buttonIcons =
        this.elementRef.nativeElement.querySelectorAll('.cke_button_icon');

      buttonIcons.forEach((buttonIcon: HTMLElement) => {
        this.renderer.setStyle(buttonIcon, 'height', '24px');
        this.renderer.setStyle(buttonIcon, 'width', '24px');
      });

      var changeComboPanel = () => {
        var comboPanel =
          this.elementRef.nativeElement.querySelector('.cke_combopanel');
        if (comboPanel) {
          this.renderer.setStyle(comboPanel, 'height', '100px');
          this.renderer.setStyle(comboPanel, 'width', '120px');
        }
      };
      var comboButton =
        this.elementRef.nativeElement.querySelector('.cke_combo_button');
      if (comboButton) {
        this.renderer.setStyle(comboButton, 'height', '29px');
        this.renderer.setStyle(comboButton, 'width', '62px');
        this.renderer.setStyle(comboButton, 'margin-right', '25px');

        this.renderer.listen(comboButton, 'click', () => {
          setTimeout(() => changeComboPanel(), 25);
        });
      }

      var comboOpen =
        this.elementRef.nativeElement.querySelector('.cke_combo_open');
      if (comboOpen) {
        this.renderer.setStyle(comboOpen, 'margin-left', '-20px');
        this.renderer.setStyle(comboOpen, 'margin-top', '2px');
      }

      var comboText =
        this.elementRef.nativeElement.querySelector('.cke_combo_text');
      if (comboText) {
        this.renderer.setStyle(comboText, 'padding', '2px 5px 0px');
      }

      if (!this.headersEnabled) {
        const formatCombo =
          this.elementRef.nativeElement.querySelector('.cke_combo__format');
        if (formatCombo) {
          this.renderer.setStyle(formatCombo, 'display', 'none');
        }
      }

      if (!this.internetConnectivityService.isOnline()) {
        this.connectedToInternet = false;
        this.disableRTEicons();
      }
      ck.setData(this.wrapComponents(this.value));
    });

    // Add paste event listener to validate pasted content.
    ck.on('paste', event => {
      const pastedData = event.data.dataValue || '';
      const validation = this.validatePastedContent(pastedData);

      if (!validation.isValid) {
        // Always prevent the default paste operation.
        event.cancel();

        if (validation.hasValidContent) {
          // Show confirmation dialog for selective paste.
          this.showPasteConfirmationBox(
            validation.invalidComponents,
            validation.validContent
          );
        } else {
          // Only invalid content, show error message without confirmation buttons.
          this.showPasteError(validation.invalidComponents);
        }

        // Force Angular change detection to update the UI.
        setTimeout(() => {
          this.elementRef.nativeElement.dispatchEvent(new Event('change'));
        }, 0);

        // Focus back to the editor.
        setTimeout(() => {
          ck.focus();
        }, 100);
      } else {
        // Clear any existing paste errors on successful paste.
        this.clearPasteError();
      }
    });

    // Angular rendering of components confuses CKEditor's undo system, so
    // we hide all of that stuff away from CKEditor.
    ck.on(
      'getSnapshot',
      event => {
        if (event.data === undefined) {
          return;
        }
        event.data = event.data.replace(
          this.componentRe,
          (match: string, p1: string, p2: string) => {
            return p1 + '</' + p2 + '>';
          }
        );
      },
      null,
      null,
      20
    );

    // The 'change' event fires asynchronously as the user edits content,
    // keeping the Angular model in sync during normal editing.
    ck.on('change', () => {
      this.syncEditorData(ck);
    });
    ck.setData(this.value);
    this.ck = ck;
    this.ckEditorCopyContentService.bindPasteHandler(ck);
  }

  disableRTEicons(): void {
    if (this.configError) {
      return;
    }
    // Add disabled cursor pointer to the icons.
    this.componentsThatRequireInternet.forEach(name => {
      let buttons = this.elementRef.nativeElement.getElementsByClassName(
        'cke_button__oppia' + name
      );
      for (let i = 0; i < buttons.length; i++) {
        buttons[i].style.backgroundColor = '#cccccc';
        buttons[i].style.pointerEvents = 'none';
      }
    });
  }

  enableRTEicons(): void {
    if (this.configError) {
      return;
    }
    this.componentsThatRequireInternet.forEach(name => {
      let buttons = this.elementRef.nativeElement.getElementsByClassName(
        'cke_button__oppia' + name
      );
      for (let i = 0; i < buttons.length; i++) {
        buttons[i].style.backgroundColor = '';
        buttons[i].style.pointerEvents = '';
      }
    });
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    if (this.ck) {
      this.ck.destroy();
    }
    this.subscriptions.unsubscribe();
  }

  private syncEditorData(ck: CKEDITOR.editor): void {
    if (ck.getData() === this.value) {
      return;
    }

    // Clear paste errors when user types or makes changes.
    this.clearPasteError();

    const parser = new DOMParser();
    const doc = parser.parseFromString(ck.getData(), 'text/html');
    const wrapperDiv = doc.body;

    const textElt = wrapperDiv.childNodes;

    for (let i = textElt.length; i > 0; i--) {
      const parent = textElt[i - 1];
      for (let j = parent.childNodes.length; j > 0; j--) {
        const node = parent.childNodes[j - 1];
        if (
          node.nodeName === 'BR' ||
          (node.nodeName === '#text' &&
            node.nodeValue &&
            node.nodeValue.trim() === '')
        ) {
          node.remove();
        } else {
          break;
        }
      }
      if (parent.childNodes.length === 0) {
        if (
          parent.nodeName === 'BR' ||
          (parent.nodeName === '#text' &&
            parent.nodeValue &&
            parent.nodeValue.trim() === '') ||
          parent.nodeName === 'P'
        ) {
          parent.remove();
          continue;
        }
      } else {
        break;
      }
    }
    const serializer = new XMLSerializer();
    let html = Array.from(wrapperDiv.childNodes)
      .map(node => serializer.serializeToString(node))
      .join('');
    this.value = html;
    // Refer to the note at the top of the file for the reason behind replace.
    html = html.replace(
      /<oppia-noninteractive-ckeditor-/g,
      '<oppia-noninteractive-'
    );
    // Refer to the note at the top of the file for the reason behind replace.
    html = html.replace(
      /<\/oppia-noninteractive-ckeditor-/g,
      '</oppia-noninteractive-'
    );
    this.valueChange.emit(html);
    this.currentValue = html;
  }
}
