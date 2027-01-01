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

import {ElementHandle, Locator, expect} from '@playwright/test';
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
const uploadedImageSelector = '.filepath-editor-image-crop-container img';
const cropAreaSelector = '.filepath-editor-crop-area';
const cropButtonSelector = '.filepath-editor-crop-button';
const savedImageSelector = '.filepath-editor-saved-image-container img';
// Each frame of an animated GIF starts with these bytes.
const GIF_FRAME_HEADER = '\x21\xf9\x04';

interface GifDetails {
  width: number;
  frameCount: number;
}

interface RTETabContent {
  title: string;
  content: string;
}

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
   * Gets the width and the number of frames of the GIF shown in an image.
   * @param {Locator} image - The image element that shows the GIF.
   */
  private async getGifDetails(image: Locator): Promise<GifDetails> {
    const source = await image.getAttribute('src');
    if (!source) {
      throw new Error('The image has no source.');
    }
    // Uploaded images are shown as data URLs, and saved images are fetched
    // from the server. The fetched bytes are returned as a base64 string, since
    // only serializable values can be returned from the page.
    const base64Data = source.startsWith('data:')
      ? source.split(',')[1]
      : await this.user.page.evaluate(async url => {
          const response = await fetch(url);
          const bytes = new Uint8Array(await response.arrayBuffer());
          return btoa(
            Array.from(bytes, byte => String.fromCharCode(byte)).join('')
          );
        }, source);
    const gif = Buffer.from(base64Data, 'base64');
    expect(gif.toString('latin1', 0, 3)).toBe('GIF');
    return {
      width: gif.readUInt16LE(6),
      frameCount: gif.toString('latin1').split(GIF_FRAME_HEADER).length - 1,
    };
  }

  /**
   * Adds an animated GIF as an Image RTE element, after cropping its right
   * side. Checks that the cropped and the saved GIFs are still animated.
   * @param {string} gifFilePath - Path of the animated GIF to add.
   * @param {string} gifDescription - Image description to add.
   */
  async addCroppedGifRTE(
    gifFilePath: string,
    gifDescription: string
  ): Promise<void> {
    const page = this.user.page;
    await this.clickOnRTEOptionWithTitle('Insert image');
    await page.locator(descriptionBoxSelector).fill(gifDescription);
    await this.user.clickOnElementWithSelector(uploadImageButton);
    await this.user.uploadFile(gifFilePath);

    const uploadedImage = page.locator(uploadedImageSelector);
    await uploadedImage.waitFor({state: 'visible'});
    const originalGif = await this.getGifDetails(uploadedImage);
    expect(originalGif.frameCount).toBeGreaterThan(1);

    // Drag the right border of the crop area to the left.
    await this.user.waitForElementToStabilize(cropAreaSelector);
    const cropArea = page.locator(cropAreaSelector);
    await cropArea.scrollIntoViewIfNeeded();
    const cropAreaBox = await cropArea.boundingBox();
    if (!cropAreaBox) {
      throw new Error('Crop area not found.');
    }
    const middleY = cropAreaBox.y + cropAreaBox.height / 2;
    await page.mouse.move(cropAreaBox.x + cropAreaBox.width - 4, middleY);
    await page.mouse.down();
    await page.mouse.move(cropAreaBox.x + cropAreaBox.width * 0.6, middleY, {
      steps: 10,
    });
    await page.mouse.up();

    // The GIF libraries are loaded when this button is clicked.
    await page
      .locator(cropButtonSelector)
      .getByText('Crop', {exact: true})
      .click();
    await expect
      .poll(async () => (await this.getGifDetails(uploadedImage)).width, {
        timeout: 30000,
      })
      .toBeLessThan(originalGif.width);
    const croppedGif = await this.getGifDetails(uploadedImage);
    expect(croppedGif.frameCount).toBe(originalGif.frameCount);

    await this.user.clickOnElementWithSelector(useTheUploadImageButton);
    const savedImage = page.locator(savedImageSelector);
    await savedImage.waitFor({state: 'visible', timeout: 30000});
    const savedGif = await this.getGifDetails(savedImage);
    expect(savedGif.width).toBe(croppedGif.width);
    expect(savedGif.frameCount).toBe(originalGif.frameCount);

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
