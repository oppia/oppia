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
 * @fileoverview Utility class to select an area in the Image Region interaction.
 */

import {Page} from '@playwright/test';

const imageSelector =
  '.e2e-test-customize-interaction-body .e2e-test-image-interaction-image';
// The image shown to the learner, e.g. in the exploration preview.
const learnerImageSelector = '.e2e-test-image-interaction-image';

export class ImageAreaSelection {
  constructor(private page: Page) {}

  /**
   * Selects a rectangular image area using percentage coordinates.
   * @param xInPercentage The x coordinate as a percentage of the image width.
   * @param yInPercentage The y coordinate as a percentage of the image height.
   * @param widthInPercentage The width as a percentage of the image width.
   * @param heightInPercentage The height as a percentage of the image height.
   */
  async selectArea(
    xInPercentage: number,
    yInPercentage: number,
    widthInPercentage: number,
    heightInPercentage: number
  ): Promise<void> {
    const image = this.page.locator(imageSelector);
    await image.waitFor({state: 'visible', timeout: 30000});
    await image.scrollIntoViewIfNeeded();
    await this.page.waitForFunction(
      selector => {
        const element = document.querySelector(
          selector
        ) as SVGImageElement | null;
        const width = Number(element?.getAttribute('width'));
        const height = Number(element?.getAttribute('height'));
        return Boolean(element?.isConnected && width > 0 && height > 0);
      },
      imageSelector,
      {timeout: 30000}
    );

    let previousBox = await image.boundingBox();
    if (!previousBox) {
      throw new Error('Image not found.');
    }

    let isStable = false;
    for (let attempt = 0; attempt < 20; attempt++) {
      await this.page.waitForTimeout(100);
      const currentBox = await image.boundingBox();
      if (!currentBox) {
        throw new Error('Image not found.');
      }
      isStable =
        Math.abs(previousBox.x - currentBox.x) < 1 &&
        Math.abs(previousBox.y - currentBox.y) < 1 &&
        Math.abs(previousBox.width - currentBox.width) < 1 &&
        Math.abs(previousBox.height - currentBox.height) < 1;
      if (isStable) {
        previousBox = currentBox;
        break;
      }
      previousBox = currentBox;
    }

    if (!isStable) {
      throw new Error('Image bounds did not stabilize.');
    }

    const startX = previousBox.x + (previousBox.width * xInPercentage) / 100;
    const startY = previousBox.y + (previousBox.height * yInPercentage) / 100;
    const endX = startX + (previousBox.width * widthInPercentage) / 100;
    const endY = startY + (previousBox.height * heightInPercentage) / 100;

    await this.page.mouse.move(startX, startY);
    await this.page.mouse.down();
    await this.page.mouse.move(endX, endY, {steps: 10});
    await this.page.mouse.up();
  }

  /**
   * Clicks on the image at the given coordinates, e.g. to answer an Image
   * Region interaction in the exploration preview.
   * @param xInPercentage The x coordinate as a percentage of the image width.
   * @param yInPercentage The y coordinate as a percentage of the image height.
   */
  async selectPoint(
    xInPercentage: number,
    yInPercentage: number
  ): Promise<void> {
    for (const value of [xInPercentage, yInPercentage]) {
      if (value < 0 || value > 100) {
        throw new Error(
          `Percentage values must be between 0 and 100. Found: ${value}`
        );
      }
    }

    const image = this.page
      .locator(learnerImageSelector)
      .filter({visible: true})
      .first();
    await image.waitFor({state: 'visible'});

    // Center the image in the window, so the point isn't hidden under the
    // sticky navbar at the top. Then wait until scrolling has finished, since
    // the click position is taken from the image's on-screen position.
    await image.evaluate(element =>
      element.scrollIntoView({block: 'center', inline: 'center'})
    );
    let box = await image.boundingBox();
    for (let attempt = 0; attempt < 20; attempt++) {
      await this.page.waitForTimeout(100);
      const currentBox = await image.boundingBox();
      const isStable =
        box !== null &&
        currentBox !== null &&
        Math.abs(box.x - currentBox.x) < 1 &&
        Math.abs(box.y - currentBox.y) < 1;
      box = currentBox;
      if (isStable) {
        break;
      }
    }
    if (!box) {
      throw new Error('Image not found.');
    }

    const x = box.x + (box.width * xInPercentage) / 100;
    const y = box.y + (box.height * yInPercentage) / 100;

    // The Image Region interaction draws a dot under the mouse
    // (.oppia-select-image-region-cursor) and takes the answer from mousemove.
    // The dot has its own click handler that submits it, so a real click
    // lands on the dot, not the image, and Locator.click() would report the
    // dot as blocking. Move the mouse first, then click at the same point,
    // like a user does.
    await this.page.mouse.move(x, y);
    await this.page.mouse.click(x, y);
  }
}
