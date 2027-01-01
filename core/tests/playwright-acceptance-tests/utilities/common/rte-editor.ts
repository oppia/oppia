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
 * @fileoverview Utility class to interact with RTE editor.
 */

import {ElementHandle} from '@playwright/test';
import {BaseUser} from './playwright-utils';
import {showMessage} from './show-message';

const descriptionBoxSelector = 'textarea.e2e-test-description-box';
const textInputSelector = 'input.e2e-test-text-input';
const closeButtonForExtraModel = '.e2e-test-close-rich-text-component-editor';
const rteHelperModalSelector = 'oppia-rte-helper-modal';
const stateContentInputField = 'div.e2e-test-rte';
const textInputField = '.e2e-test-text-input';
const uploadImageButton = '.e2e-test-upload-image';
const useTheUploadImageButton = '.e2e-test-use-image';

interface RTETabContent {
  title: string;
  content: string;
}

export const RTE_BUTTON_TITLES = {
  BOLD: {
    EN: 'Bold',
    HI: 'बोल्ड',
  },
  ITALIC: {
    EN: 'Italic',
    HI: 'इटैलिक',
  },
  NUM_LIST: {
    EN: 'Numbered List',
    HI: 'अंकीय सूची',
  },
  BULLETED_LIST: {
    EN: 'Bulleted List',
    HI: 'बुलॅट सूची',
  },
  PRE: {
    EN: 'Pre',
    HI: 'Pre',
  },
  BLOCK_QUOTE: {
    HI: 'ब्लॉक-कोट',
  },
  INCR_INDENT: {
    EN: 'Increase Indent',
    HI: 'इन्डॅन्ट बढ़ायें',
  },
  DECR_INDENT: {
    EN: 'Decrease Indent',
    HI: 'इन्डॅन्ट कम करें',
  },
  COLLAPSIBLE: {
    EN: 'collapsible',
    HI: 'collapsible',
  },
  IMAGE: {
    EN: 'image',
    HI: 'image',
  },
  LINK: {
    EN: 'link',
    HI: 'link',
  },
  MATH_FORMULA: {
    EN: 'mathematical formula',
    HI: 'mathematical formula',
  },
  CONCEPT_CARD: {
    EN: 'Concept Card',
    HI: 'Concept Card',
  },
  TABS: {
    EN: 'Insert tabs',
    HI: 'Insert tabs',
  },
  VIDEO: {
    EN: 'Insert video',
    HI: 'Insert video',
  },
} as const;

export class RTEEditor {
  private user: BaseUser;

  constructor(user: BaseUser) {
    this.user = user;
  }

  /**
   * Adds a default collapsible block RTE element.
   */
  async addCollapsibleBlockRTE(): Promise<void> {
    await this.clickOnRTEOptionWithTitle('collapsible block');
    await this.user.clickOnElementWithSelector(closeButtonForExtraModel);
    await this.user.expectElementToBeVisible(closeButtonForExtraModel, false);
  }

  /**
   * Clicks on the RTE option with the given title.
   * @param {string} title - The title of RTE option.
   */
  async clickOnRTEOptionWithTitle(title: string): Promise<void> {
    const optionSelector = `a.cke_button[title*="${title}"]`;
    await this.user.expectElementToBeVisible(optionSelector);
    const optionElement = await this.user.page.$(optionSelector);
    if (optionElement) {
      await this.user.clickOnElement(optionElement);
    }
  }

  /**
   * Adds an Image RTE element.
   * @param {string} imageFilePath - Path of Image file to add.
   * @param {string} imageDescription - Image Description to add.
   * @param {string | null} imageCaption - Caption to add with image.
   */
  async addImageRTE(
    imageFilePath: string,
    imageDescription: string,
    imageCaption: string | null
  ): Promise<void> {
    await this.clickOnRTEOptionWithTitle('Insert image');

    await this.user.waitForNetworkIdle();
    const helperModel = await this.user.page.$(rteHelperModalSelector);

    // Get Fields.
    const imageDescriptionInput = await helperModel?.$(descriptionBoxSelector);
    const imageCaptionInput = await helperModel?.$(textInputSelector);

    if (imageDescriptionInput) {
      await this.user.typeInInputField(imageDescriptionInput, imageDescription);
    } else {
      throw new Error('Image description input not found in the helper modal');
    }
    if (imageCaptionInput && imageCaption) {
      await this.user.typeInInputField(imageCaptionInput, imageCaption);
    }

    await this.user.clickOnElementWithSelector(uploadImageButton);
    await this.user.uploadFile(imageFilePath);
    await this.user.clickOnElementWithSelector(useTheUploadImageButton);

    await this.user.clickOnElementWithSelector(closeButtonForExtraModel);
    await this.user.expectElementToBeVisible(closeButtonForExtraModel, false);
  }

  /**
   * Creates a Tab Element In RTE.
   * @param {RTETabContent[]} tabContents - A list of tab contents to add.
   */
  async addTabContentsRTE(tabContents: RTETabContent[] = []): Promise<void> {
    await this.clickOnRTEOptionWithTitle('Insert tabs');

    await this.user.waitForNetworkIdle();
    const helperModel = await this.user.page.$(rteHelperModalSelector);

    let tabTitleInputElements: ElementHandle<Element>[] = [];
    let tabContentInputElements: ElementHandle<Element>[] = [];

    if (helperModel) {
      tabTitleInputElements = await helperModel.$$(textInputSelector);
      tabContentInputElements = await helperModel.$$(stateContentInputField);
    }

    showMessage(tabContentInputElements?.length + ' tab contents found.');
    showMessage(tabTitleInputElements?.length + ' tab titles found.');

    for (let i = 0; i < tabContents.length; i++) {
      if (i > 1) {
        await this.user.clickOnElementWithSelector('.e2e-test-add-list-entry');
      }
      await this.user.clearAllTextFrom(
        `oppia-rte-helper-model input.e2e-test-text-input:nth-child(${i + 1})`
      );
      await this.user.clearAllTextFrom(
        `oppia-rte-helper-model ${stateContentInputField}:nth-child(${i + 1})`
      );
      if (tabTitleInputElements[i]) {
        await this.user.typeInInputField(
          tabTitleInputElements[i],
          tabContents[i].title
        );
      }
      if (tabContentInputElements[i]) {
        await this.user.typeInInputField(
          tabContentInputElements[i],
          tabContents[i].content
        );
      }
    }
    await this.user.clickOnElementWithSelector(closeButtonForExtraModel);
    await this.user.expectElementToBeVisible(closeButtonForExtraModel, false);
  }

  /**
   * Adds text with link in RTE editor.
   * @param {string} text - The text that should be displayed
   * @param {string} url - The URL to which the text should redirect to.
   */
  async addTextWithLinkRTE(text: string, url: string): Promise<void> {
    await this.clickOnRTEOptionWithTitle('Insert link');
    await this.user.waitForNetworkIdle();

    const helperModel = await this.user.page.$(rteHelperModalSelector);

    let linkInput: ElementHandle<Element> | undefined;
    let linkTextInput: ElementHandle<Element> | undefined;

    // Get Fields.
    if (helperModel) {
      const inputs = await helperModel.$$(textInputSelector);
      linkInput = inputs[0];
      linkTextInput = inputs[1];
    }

    if (linkInput && linkTextInput) {
      await this.user.typeInInputField(linkInput, url);
      await this.user.typeInInputField(linkTextInput, text);
    } else {
      throw new Error('Link input fields not found in the helper modal');
    }

    await this.user.clickOnElementWithSelector(closeButtonForExtraModel);
    await this.user.expectElementToBeVisible(closeButtonForExtraModel, false);
  }

  /**
   * Adds Video RTE element.
   * @param {string} videoUrl - Youtube Video URL
   */
  async addVideoRTE(videoUrl: string): Promise<void> {
    await this.clickOnRTEOptionWithTitle('Insert video');

    await this.user.expectElementToBeVisible(rteHelperModalSelector);
    const helperModel = await this.user.page.$(rteHelperModalSelector);

    // Get Fields.
    const videoUrlInput = await helperModel?.$(textInputField);

    if (!videoUrlInput) {
      throw new Error('Video URL input not found in the helper modal');
    }
    await this.user.waitForElementToStabilize(videoUrlInput);
    await this.user.typeInInputField(videoUrlInput, videoUrl);

    await this.user.expectElementToBeVisible(closeButtonForExtraModel);
    await this.user.clickOnElementWithSelector(closeButtonForExtraModel);
    await this.user.expectElementToBeVisible(closeButtonForExtraModel, false);
  }

  /**
   * Changes the paragraph format of the current block in CKEditor.
   * @param {'heading' | 'normal'} format - The format to apply.
   */
  async changeFormatTo(format: 'heading' | 'normal'): Promise<void> {
    const formatLabels: Record<string, string> = {
      heading: 'Heading',
      normal: 'Normal',
    };
    const label = formatLabels[format];
    const comboArrow = 'a.cke_combo_button[title="Paragraph Format"]';

    // Open the Format combo box.
    await this.user.expectElementToBeVisible(comboArrow);
    await this.user.clickOnElementWithSelector(comboArrow);

    // Wait for the dropdown panel to appear.
    await this.user.expectElementToBeVisible('.cke_panel');

    // Click on the option using its text inside the panel's iframe.
    const optionLocator = this.user.page
      .frameLocator('.cke_panel_frame')
      .locator(`a:has-text("${label}")`)
      .first();

    await optionLocator.waitFor({state: 'visible'});
    await optionLocator.click();
  }
}
