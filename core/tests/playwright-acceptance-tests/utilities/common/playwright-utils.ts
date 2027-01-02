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
 * @fileoverview Utility File for Playwright Acceptance Tests.
 */

import {ViewportSize} from '@playwright/test';
import test, {expect, Page, ElementHandle, Locator} from '@playwright/test';
import isElementClickable from '../../functions/is-element-clickable';
import testConstants from './test-constants';
import {showMessage} from './show-message';
import fs from 'fs';

const backgroundBanner = '.oppia-background-image';
const libraryBanner = '.e2e-test-library-banner';

const toastMessageSelector = '.e2e-test-toast-message';
const uploadErrorMessageDivSelector = '.e2e-test-upload-error-message';

const VIEWPORT_WIDTH_BREAKPOINTS = testConstants.ViewportWidthBreakpoints;

const pagesWithDialogHandler = new WeakSet<Page>();

const commonModalTitleSelector = '.e2e-test-modal-header';
const commonModalConfirmBtnSelector = '.e2e-test-confirm-action-button';
const commonModalCancelBtnSelector = '.e2e-test-cancel-action-button';
const errorModalToggleDetailsSelector = '.e2e-test-error-details-toggle-link';
const errorModalDetailsContentSelector = '.e2e-test-error-details-content';
const errorModalCloseButtonSelector = '.e2e-test-close-button';
const usernameInputSelector = 'input.e2e-test-username-input';
const agreeToTermsCheckboxSelector = 'input.e2e-test-agree-to-terms-checkbox';
const registerButtonSelector = 'button.e2e-test-register-user:not([disabled])';
const submitAnswerButtonSelector = '.e2e-test-submit-answer-button';
const previousResponsesTextSelector = '.e2e-test-previous-responses-text';
const latestFeedbackSelector = '.e2e-test-conversation-feedback-latest';
const answerFormErrorSelector = '.e2e-test-form-error-container';
const LABEL_FOR_SUBMIT_BUTTON = 'Submit and start contributing';
const errorModalSelector = '.oppia-error-modal-window';

export class BaseUser {
  private _page: Page;
  userHasAcceptedCookies: boolean = false;
  username: string | null = null;
  email: string | null = null;
  static instances: BaseUser[] = [];

  get page(): Page {
    return this._page;
  }

  constructor(page: Page) {
    this._page = page;
    BaseUser.instances.push(this);
    if (!pagesWithDialogHandler.has(page)) {
      this.installPageDialogHandler();
      pagesWithDialogHandler.add(page);
    }
  }

  /**
   * This function navigates to the given URL.
   * @param {string} url - The URL to navigate to.
   * @param {boolean} verifyURL - Whether to verify that the final URL includes the given URL after navigation. Defaults to true.
   */
  async goto(url: string, verifyURL: boolean = true): Promise<void> {
    const currentUrl = this.page.url();

    // Normalize: only treat as "same page" if the URL matches exactly
    // or continues with /, ?, or # — not a hash fragment of a sub-route.
    const isSamePage =
      currentUrl === url ||
      currentUrl === `${url}/` ||
      currentUrl.startsWith(`${url}?`);

    // If already on the same URL, force a reload to reset page state.
    // This matches Puppeteer's behavior where goto always triggers
    // a full navigation even to the same URL.
    if (isSamePage) {
      await this.page.reload();
    } else {
      await this.page.goto(url, {waitUntil: 'networkidle'});
    }

    if (verifyURL) {
      await this.page.waitForURL((currentURL: URL) =>
        currentURL.href.includes(url)
      );
    }
  }

  // TODO(#26646): Remove this pre-installed handler in favor of
  // explicit per-flow dialog handling.
  /**
   * Installs a dialog handler on the page that automatically accepts known
   * browser alerts and throws on unexpected ones.
   */
  private installPageDialogHandler(targetPage: Page = this.page): void {
    const acceptedBrowserAlerts = [
      '',
      'Changes that you made may not be saved.',
      'This action is irreversible.',
      'This action is irreversible. Are you sure?',
      'This action is irreversible. If you insist to proceed, please enter the commit message for the update',
    ];

    targetPage.on('dialog', async dialog => {
      const alertText = dialog.message();
      if (acceptedBrowserAlerts.includes(alertText)) {
        await dialog.accept();
      } else {
        throw new Error(`Unexpected alert: ${alertText}`);
      }
    });
  }

  /**
   * Creates a new tab in the current browser context and switches to it.
   */
  async createAndSwitchToNewTab(): Promise<Page> {
    const newPage = await this.page.context().newPage();
    if (!pagesWithDialogHandler.has(newPage)) {
      this.installPageDialogHandler(newPage);
      pagesWithDialogHandler.add(newPage);
    }
    await newPage.bringToFront();
    this._page = newPage;
    return newPage;
  }

  /**
   * Waits for Angular to finish any pending async operations.
   * This ensures the UI is stable before interacting with elements.
   */
  async waitForAngularStability(): Promise<void> {
    await this.page.evaluate(async () => {
      const win = window as unknown as {
        getAllAngularTestabilities?: () => {
          whenStable: (cb: () => void) => void;
        }[];
      };
      const testabilities = win.getAllAngularTestabilities?.();
      if (testabilities?.[0]) {
        await new Promise<void>(resolve =>
          testabilities[0].whenStable(() => resolve())
        );
      }
    });
  }

  /**
   * This function types the text in the input field using its CSS selector or ElementHandle.
   * @param {string | ElementHandle<Element>} selector - The CSS selector or ElementHandle of the input field.
   * @param {string} text - The text to type.
   */
  async typeInInputField(
    selector: string | ElementHandle<Element>,
    text: string
  ): Promise<void> {
    let element =
      typeof selector === 'string'
        ? await this.page.waitForSelector(selector)
        : selector;
    if (!element) {
      throw new Error(`Element not found for selector: ${selector}`);
    }
    await this.waitForElementToStabilize(element);
    await this.waitForElementToBeClickable(element);
    await this.waitForElementToStabilize(selector);

    await element.type(text);
  }

  /**
   * Function to reload the current page.
   */
  async reloadPage(): Promise<void> {
    await this.page.reload({waitUntil: 'networkidle'});
  }

  /**
   * Scrolls to the top of the page.
   */
  async scrollToTopOfPage(): Promise<void> {
    await this.page.evaluate(() => {
      window.scrollTo(0, 0);
    });
    await this.waitForPageToFullyLoad();
  }

  /**
   * Function to sign in the user with the given email to the Oppia website.
   * @param {string} email - The email to sign in with.
   */
  async signInWithEmail(email: string): Promise<void> {
    await this.goto(testConstants.URLs.Home);
    if (!this.userHasAcceptedCookies) {
      await this.clickOnElementWithText('OK');
      this.userHasAcceptedCookies = true;
    }
    await this.clickOnElementWithText('Sign in');
    await this.typeInInputField(testConstants.SignInDetails.inputField, email);
    await this.clickAndWaitForNavigation('Sign In');
  }

  /**
   * This function signs up a new user with the given username and email.
   * @param {string} username - The username for the new user.
   * @param {string} email - The email for the new user.
   */
  async signUpNewUser(username: string, email: string): Promise<void> {
    await this.signInWithEmail(email);
    await this.typeInInputField(usernameInputSelector, username);
    await this.clickOnElementWithSelector(
      '.e2e-test-email-preferences-radio-no'
    );
    await this.clickOnElementWithSelector(agreeToTermsCheckboxSelector);
    await this.expectElementToBeVisible(registerButtonSelector);
    await this.clickAndWaitForNavigation(LABEL_FOR_SUBMIT_BUTTON);
    this.username = username;
    this.email = email;
  }

  /**
   * Clicks on the element with the given text.
   * @param {string} text - The text of the element to click on.
   */
  async clickOnElementWithText(text: string): Promise<void> {
    // Normalize-space is used to remove the extra spaces in the text.
    // Check the documentation for the normalize-space function here :
    // https://developer.mozilla.org/en-US/docs/Web/XPath/Functions/normalize-space.
    const element = await this.page.waitForSelector(
      `xpath=//*[contains(normalize-space(text()), normalize-space("${text}"))]`,
      {timeout: 10000}
    );

    if (!element) {
      throw new Error(`Element not found for text: ${text}`);
    }
    await this.clickOnElement(element);
    showMessage(`Element (text: ${text}) clicked.`);
  }

  /**
   * Finds and clicks an element matching the given selector whose text content
   * equals the given text.
   * @param {string} selector - The CSS selector to query elements.
   * @param {string} text - The exact text content to match.
   */
  async clickOnElementWithSelectorAndText(
    selector: string,
    text: string
  ): Promise<void> {
    const locator = this.page.locator(selector).filter({hasText: text});
    await locator.first().waitFor({state: 'visible'});
    await locator.first().click();
  }

  /**
   * Clicks on an anchor element with the given inner text and verifies that the
   * target page URL contains the given URL.
   * @param {string} anchorInnerText The inner text of the anchor element.
   * @param {string} targetPageUrl The URL of the target page.
   * @param {Page} context The context in which the anchor element is located.
   */
  async clickAndVerifyAnchorWithInnerText(
    anchorInnerText: string,
    targetPageUrl: string,
    context: Page = this.page
  ): Promise<void> {
    // Get an anchor element with the given inner text.
    await context.waitForSelector('a');
    const anchorElements = await context.$$('a');
    let element: ElementHandle<Element> | null = null;
    for (const anchorElement of anchorElements) {
      const innerText = await anchorElement.evaluate(el =>
        (el as HTMLAnchorElement).innerText.trim()
      );
      if (innerText === anchorInnerText) {
        element = anchorElement;
        break;
      }
    }
    if (!element) {
      throw new Error(`Anchor with inner text ${anchorInnerText} not found.`);
    }

    // Check if anchor target is the same as the current page.
    const isTargetSamePage = await element.evaluate(el => {
      return (el as HTMLAnchorElement).target !== '_blank';
    });
    if (!isTargetSamePage) {
      showMessage('Anchor target is not the same as the current page.');
      const newTabPromise = context.context().waitForEvent('page');
      await this.clickOnElement(element, {}, context);
      const newTabPage = await newTabPromise;
      await newTabPage.waitForLoadState();
      expect(newTabPage).toBeDefined();
      // Use startsWith instead of exact match because external sites may add
      // query parameters (e.g., UTM params, Cloudflare challenge tokens, etc.).
      expect(newTabPage.url().startsWith(targetPageUrl)).toBe(true);
      await newTabPage.close();
    } else {
      showMessage('Anchor target is the same as the current page.');
      await this.clickOnElement(element, {}, context);
      await this.expectPageURLToContain(targetPageUrl, context);
      await context.goBack();
    }
  }

  /**
   * Waits for the static assets on the page to load.
   */
  async waitForStaticAssetsToLoad(): Promise<void> {
    await this.page.waitForFunction('document.readyState === "complete"');
  }

  /**
   * This selects a value in a dropdown.
   * @param {string} selector - The CSS selector of the dropdown element.
   * @param {string} option - The value of the option to select.
   */
  async select(selector: string, option: string): Promise<void> {
    await this.expectElementToBeVisible(selector);
    await this.waitForElementToBeClickable(selector);
    await this.page.selectOption(selector, option);
  }

  /**
   * Waits and checks for the element to be visible.
   * @param {string} selector - The selector of the element to wait for.
   * @param {boolean} visible - Whether the element should be visible or not. Default is true.
   * @param {number} timeout - The maximum amount of time to wait, in milliseconds. Default is 10000.
   */
  async isElementVisible(
    selector: string,
    visible: boolean = true,
    timeout: number = 10000
  ): Promise<boolean> {
    try {
      if (visible) {
        await this.page.waitForSelector(selector, {
          state: 'visible',
          timeout: timeout,
        });
        showMessage(`Element (selector: ${selector}) is visible.`);
      } else {
        await this.page.waitForSelector(selector, {
          state: 'hidden',
          timeout: timeout,
        });
        showMessage(`Element (selector: ${selector}) is hidden.`);
      }
      return true;
    } catch {
      showMessage(
        `Element (selector: ${selector}) is not ${visible ? 'visible' : 'hidden'}.`
      );
      return false;
    }
  }

  /**
   * Checks if a given text is present on the page.
   * @param {string} text - The text to check.
   */
  async isTextPresentOnPage(text: string): Promise<boolean> {
    const pageContent = await this.page.content();
    return pageContent.includes(text);
  }

  /**
   * Waits for the given element to be attached in the DOM.
   * @param {string} selector - The selector of the element to wait for.
   * @param {Page} context - The page on which the selector should be verified.
   * @param {number} timeout - The maximum time to wait in milliseconds. Defaults to 30000 (30 seconds).
   * @returns {Promise<ElementHandle<Element> | undefined>} The matched element handle, or undefined if it was not found.
   */
  async expectElementToBeAttachedInDOM(
    selector: string,
    context: Page = this.page,
    timeout: number = 30000
  ): Promise<ElementHandle<Element> | undefined> {
    const element = await context.waitForSelector(selector, {
      state: 'attached',
      timeout,
    });
    showMessage(`Element ${selector} is attached in DOM.`);
    return (element ?? undefined) as ElementHandle<Element> | undefined;
  }

  /**
   * Verify that element is visible or not.
   * @param {string} selector - The selector of the element to verify.
   * @param {boolean} visibility - Whether the element should be visible or not.
   * @param {Page} context - The page on which the selector should be verified.
   * @param {number} timeout - The maximum time to wait in milliseconds. Defaults to 30000 (30 seconds).
   * @returns {Promise<ElementHandle<Element> | undefined>} The matched element handle, or undefined if it was not found.
   */
  async expectElementToBeVisible(
    selector: string,
    visibility: boolean = true,
    context: Page = this.page,
    timeout: number = 30000
  ): Promise<ElementHandle<Element> | undefined> {
    const element = await context.waitForSelector(selector, {
      state: visibility ? 'visible' : 'hidden',
      timeout,
    });
    showMessage(`Element ${selector} is ${visibility ? 'visible' : 'hidden'}.`);
    return (element ?? undefined) as ElementHandle<Element> | undefined;
  }

  /**
   * Verifies that the element value matches the expected value.
   * @param {string | ElementHandle<Element>} selector - The CSS selector of the element.
   * @param {string} value - The expected value.
   */
  async expectElementValueToBe(
    selector: string | ElementHandle,
    value: string
  ): Promise<void> {
    // Change the selector to the actual element.
    if (typeof selector === 'string') {
      await this.expectElementToBeVisible(selector);
      selector = await this.getElementInParent(selector);
    }

    // Wait until the element value matches the expected value.
    try {
      await this.page.waitForFunction(
        ({element, value}: {element: Node; value: string}) => {
          const el = element as HTMLInputElement | HTMLTextAreaElement;
          return el.value.trim() === value;
        },
        {element: selector, value},
        {timeout: 60000}
      );
    } catch (error) {
      const actualValue = await (selector as ElementHandle).evaluate(
        el => (el as HTMLInputElement).value
      );
      throw new Error(
        `Element does not have the expected value "${value}". ` +
          `Found "${actualValue}".\n` +
          `Original Error: ${error instanceof Error ? error.stack : String(error)}`
      );
    }
  }

  /**
   * This function checks if the viewport is at mobile width.
   */
  isViewportAtMobileWidth(): boolean {
    return this.viewport.width < VIEWPORT_WIDTH_BREAKPOINTS.MOBILE_PX;
  }

  /**
   * This function returns the current viewport of the page.
   */
  get viewport(): ViewportSize {
    const viewport = this.page.viewportSize();
    if (viewport === null) {
      throw new Error('Viewport is not defined.');
    }
    return viewport;
  }

  /**
   * The function selects all text content and delete it.
   * @param {string} selector - The CSS selector of the element to clear text from.
   */
  async clearAllTextFrom(selector: string): Promise<void> {
    // Using ControlOrMeta+A to select all text across Linux and macOS, then
    // Backspace to delete it.
    const element = await this.getElementInParent(selector);
    await this.waitForElementToBeClickable(element);
    await element.click();
    await this.page.keyboard.press('ControlOrMeta+A');
    await this.page.keyboard.press('Backspace');
  }

  /**
   * Grants the current browser context permission to read from and write to
   * the clipboard on the Oppia origin.
   */
  async grantClipboardPermissions(): Promise<void> {
    await this.page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write'], {
        origin: testConstants.URLs.BaseURL,
      });
  }

  /**
   * Selects the element at the given selector with a single click and copies
   * it. This is meant for elements that become selected when clicked, such as
   * rich text editor components (widgets). A triple click is not used because
   * it selects nothing when it lands outside the element's text, which leaves
   * the clipboard empty. ControlOrMeta resolves to Meta on macOS and Control
   * elsewhere.
   * @param {string} selector - The element that is to be copied.
   */
  async selectAndCopyElement(selector: string): Promise<void> {
    await this.waitForElementToBeClickable(selector);
    await this.page.click(selector);
    await this.page.keyboard.press('ControlOrMeta+C');
  }

  /**
   * Selects all the content of the editable element at the given selector
   * with Select All and copies it.
   * @param {string} selector - The element from which the content is to be
   * copied.
   */
  async copyAllTextFrom(selector: string): Promise<void> {
    await this.waitForElementToBeClickable(selector);
    // Focusing avoids depending on where a click lands inside the editor.
    await this.page.focus(selector);
    await this.page.keyboard.press('ControlOrMeta+A');
    await this.page.keyboard.press('ControlOrMeta+C');
  }

  /**
   * Pastes the contents of the clipboard into the element at the given
   * selector.
   * @param {string} selector - The element to which the content is to be
   * pasted.
   */
  async pasteTextTo(selector: string): Promise<void> {
    await this.waitForElementToBeClickable(selector);
    await this.page.click(selector);
    await this.page.keyboard.press('ControlOrMeta+V');
  }

  /**
   * Checks whether the clipboard holds text or HTML that contains the given
   * text, polling until the timeout. Playwright's waitForFunction does not wait
   * for an async predicate, so the polling is done here. The clipboard
   * permissions have to be granted before calling this.
   * @param {string} expectedText - The text that the clipboard should contain.
   * @param {number} timeoutMs - How long to keep polling, in milliseconds.
   * @returns {Promise<boolean>} Whether the clipboard contains the text.
   */
  async clipboardContains(
    expectedText: string,
    timeoutMs: number = 5000
  ): Promise<boolean> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const found = await this.page
        .evaluate(async expected => {
          // Rich text editors can put non-breaking spaces and zero-width
          // characters on the clipboard, so compare with those normalized.
          const normalize = (value: string): string =>
            value
              .replace(/&nbsp;|\u00a0/g, ' ')
              .replace(/[\u200b-\u200d\ufeff]/g, '')
              .replace(/\s+/g, ' ');
          try {
            const items = await navigator.clipboard.read();
            for (const item of items) {
              for (const type of item.types) {
                if (type === 'text/html' || type === 'text/plain') {
                  const blob = await item.getType(type);
                  const text = await blob.text();
                  if (normalize(text).includes(normalize(expected))) {
                    return true;
                  }
                }
              }
            }
          } catch (error) {
            // The clipboard cannot be read yet, so try again.
          }
          return false;
        }, expectedText)
        .catch(() => false);
      if (found) {
        return true;
      }
      await this.page.waitForTimeout(200);
    }
    return false;
  }

  /**
   * Runs a copy action and waits until the clipboard really holds the expected
   * text, repeating the copy if it does not. On slow machines (such as CI) the
   * clipboard can lag behind the keypress, and pasting right away would then
   * paste the previous clipboard content.
   * @param {() => Promise<void>} copyAction - Performs the copy.
   * @param {string} expectedText - The text the clipboard should contain.
   * @param {number} maxAttempts - How many times to try the copy.
   */
  async copyUntilClipboardContains(
    copyAction: () => Promise<void>,
    expectedText: string,
    maxAttempts: number = 3
  ): Promise<void> {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      await copyAction();
      if (await this.clipboardContains(expectedText, 3000)) {
        return;
      }
    }
    throw new Error(
      `The clipboard did not contain "${expectedText}" after ` +
        `${maxAttempts} copy attempts. Clipboard: ` +
        (await this.getClipboardSummary())
    );
  }

  /**
   * Describes what is currently on the clipboard, for error messages.
   * @returns {Promise<string>} The start of each text format on the clipboard.
   */
  async getClipboardSummary(): Promise<string> {
    return await this.page.evaluate(async () => {
      try {
        const items = await navigator.clipboard.read();
        const parts: string[] = [];
        for (const item of items) {
          for (const type of item.types) {
            if (type === 'text/html' || type === 'text/plain') {
              const blob = await item.getType(type);
              parts.push(`${type}: ${(await blob.text()).slice(0, 300)}`);
            }
          }
        }
        return parts.length ? JSON.stringify(parts) : 'empty';
      } catch (error) {
        return `unreadable (${String(error)})`;
      }
    });
  }

  /**
   * Verify text content inside an element, waiting until it matches expected text.
   * @param selector - The selector of the element to get text from.
   * @param expectedText - The expected text content.
   */
  async expectElementContentToContain(
    selector: string,
    expectedText: string
  ): Promise<void> {
    try {
      await this.page.waitForFunction(
        ({selector, text}: {selector: string; text: string}) => {
          const el = document.querySelector(selector);
          return el && el.textContent?.includes(text);
        },
        {selector, text: expectedText}
      );
    } catch (err) {
      const currentText = await this.getTextContent(selector);
      throw new Error(
        `Text did not match within timeout.\nSelector: "${selector}"\nExpected: "${expectedText}"\nActual: "${currentText}"`
      );
    }
  }

  /**
   * Checks if element is clickable or not.
   * @param {string | ElementHandle<Element>} selector - The selector or ElementHandle of the element to check.
   * @param {boolean} clickable - Whether the element should be clickable or not.
   */
  async expectElementToBeClickable(
    selector: string | ElementHandle<Element>,
    clickable: boolean = true
  ): Promise<void> {
    const element =
      typeof selector === 'string'
        ? await this.page.waitForSelector(selector)
        : selector;
    await this.page.waitForFunction(
      ({element, clickable, clickableFn}) => {
        const fn = new Function(
          'element',
          'clickable',
          `return (${clickableFn})(element, clickable)`
        );
        return fn(element, clickable);
      },
      {element, clickable, clickableFn: isElementClickable.toString()},
      {timeout: 30000}
    );
  }

  /**
   * Function to verify the number of elements matching a selector.
   * @param {string} selector - The selector to match elements.
   * @param {number} count - The expected number of elements.
   */
  async expectNumberOfElementsToBe(
    selector: string,
    count: number
  ): Promise<void> {
    const elements = await this.page.$$(selector);
    expect(elements.length).toBe(count);
  }

  /**
   * Waits for the given element to be visible, and then checks if the text
   * content matches the expected text.
   * @param {string} selector - The selector of the element to get text from.
   * @param {string} text - The expected text content.
   * @param {ElementHandle<Element>} context - The context in which the element is located.
   */
  async expectTextContentToBe(
    selector: string,
    text: string,
    context: ElementHandle<Element> | null = null
  ): Promise<void> {
    await this.expectElementToBeVisible(selector);

    try {
      await this.page.waitForFunction(
        ({
          selector,
          text,
          context,
        }: {
          selector: string;
          text: string;
          context: Element | null;
        }) => {
          const root = context ?? document;
          const element = root.querySelector(selector);
          return element && element.textContent?.trim() === text.trim();
        },
        {selector, text, context}
      );

      showMessage(`Text content of "${selector}" is "${text}".`);
    } catch (error) {
      const actualTextContent = context
        ? await context.evaluate(
            (el, selector) => el.querySelector(selector)?.textContent?.trim(),
            selector
          )
        : await this.page.evaluate(
            selector => document.querySelector(selector)?.textContent?.trim(),
            selector
          );

      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const newError = new Error(
        `Text content of "${selector}" does not match the expected text.\n` +
          `Expected: "${text}"\n` +
          `Actual: "${actualTextContent}"\n` +
          'Original Error:\n' +
          errorMessage
      );
      throw newError;
    }
  }

  /**
   * Verify text content inside an element, waiting until it matches expected text.
   * @param {string} selector - The selector of the element to get text from.
   * @param {string} text - The expected text content.
   */
  async expectTextContentToContain(
    selector: string,
    text: string
  ): Promise<void> {
    await this.expectElementToBeVisible(selector);
    try {
      await this.page.waitForFunction(
        ({selector, text}: {selector: string; text: string}) => {
          const element = document.querySelector(selector);
          return element?.textContent?.trim().includes(text.trim());
        },
        {selector, text}
      );
    } catch (error) {
      const actualText = await this.page.evaluate((selector: string) => {
        const element = document.querySelector(selector);
        return element?.textContent?.trim();
      }, selector);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const newError = new Error(
        `Element ${selector} does not contain "${text}". It contains "${actualText}".\n` +
          errorMessage
      );
      throw newError;
    }
  }

  /**
   * Checks if the upload error message contains the expected text.
   * @param expectedErrorMessage - The expected upload error message.
   */
  async expectUploadErrorMessageToBe(
    expectedErrorMessage: string
  ): Promise<void> {
    await this.expectElementToBeVisible(uploadErrorMessageDivSelector);
    await this.expectTextContentToContain(
      uploadErrorMessageDivSelector,
      expectedErrorMessage
    );
  }

  /**
   * Expects the text content of the toast message to match the given expected message.
   * @param {string} expectedMessage - The expected message to match the toast message against.
   */
  async expectToastMessage(expectedMessage: string): Promise<void> {
    // The toast message disappears after a few seconds, so we need to process
    // the toastMessageElement as soon as we receive it. Otherwise, the text
    // within it may no longer be showing at the time of evaluation.
    const toastMessageElement =
      await this.expectElementToBeVisible(toastMessageSelector);
    if (!toastMessageElement) {
      throw new Error(
        `Toast message element with selector "${toastMessageSelector}" is not available.`
      );
    }

    const toastMessage = await this.page.evaluate(
      el => el.textContent?.trim() || '',
      toastMessageElement
    );

    if (toastMessage !== expectedMessage) {
      throw new Error(
        `Expected toast message to be "${expectedMessage}", but it was "${toastMessage}".`
      );
    }
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(toastMessageSelector);
    }
    await this.expectElementToBeVisible(toastMessageSelector, false);
  }

  /**
   * Waits until any toast message on the page has the expected text.
   * @param {string} expectedMessage - The expected message to match the toast message against.
   */
  async expectAnyToastMessage(expectedMessage: string): Promise<void> {
    await this.page.waitForFunction(
      ({selector, expected}: {selector: string; expected: string}) =>
        Array.from(document.querySelectorAll(selector)).some(
          el => el.textContent?.trim() === expected
        ),
      {selector: toastMessageSelector, expected: expectedMessage}
    );
  }

  /**
   * Checks if the error modal is visible on the screen.
   */
  async expectErrorModalToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(errorModalSelector, true);
  }

  /**
   * Toggles the details on the warning modal and checks if the warning message matches expected message.
   * @param expectedMessage The expected warning message.
   */
  async expectErrorModalMessageToBe(expectedMessage: string): Promise<void> {
    await this.clickOnElementWithSelector(errorModalToggleDetailsSelector);
    await this.expectElementToBeVisible(errorModalDetailsContentSelector);
    await this.expectTextContentToContain(
      errorModalDetailsContentSelector,
      expectedMessage
    );
  }

  /**
   * Closes the error modal.
   */
  async closeErrorModal(): Promise<void> {
    await this.clickOnElementWithSelector(errorModalCloseButtonSelector);
    await this.expectElementToBeVisible(errorModalSelector, false);
  }

  /**
   * Clicks on the button in the modal with the given title and action.
   * @param title - The title of the modal.
   * @param action - The action to click on the button in the modal.
   * @param expectModalToClose - Whether to expect the modal to close after clicking the button.
   */
  async clickButtonInModal(
    title: string,
    action: 'confirm' | 'cancel',
    expectModalToClose: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(commonModalTitleSelector);
    await this.expectTextContentToBe(commonModalTitleSelector, title);

    const currentActionBtnSelector =
      action === 'confirm'
        ? commonModalConfirmBtnSelector
        : commonModalCancelBtnSelector;
    await this.expectElementToBeVisible(currentActionBtnSelector);
    await this.clickOnElementWithSelector(currentActionBtnSelector);

    await this.expectElementToBeVisible(
      currentActionBtnSelector,
      !expectModalToClose
    );
  }

  /**
   * Function to expect the page to have no translation ids.
   */
  async expectPageHasNoTranslationIds(): Promise<void> {
    const translationIds = await this.page.$$eval('[translate]', elements =>
      elements
        .map(el => el.getAttribute('translate'))
        .filter(val => val && val.startsWith('I18N'))
    );

    if (translationIds.length > 0) {
      throw new Error(
        `Page has untranslated strings: ${translationIds.join(', ')}`
      );
    }
    showMessage('Success: Page has no translation ids.');
  }

  /**
   * This function checks if the page URL contains the given URL.
   * @param {string} url - The URL to check.
   * @param {Page} context - The page on which the URL should be checked.
   */
  async expectPageURLToContain(
    url: string,
    context: Page = this.page
  ): Promise<void> {
    await context.waitForFunction((url: string) => {
      return window.location.href.includes(url);
    }, url);
  }

  /**
   * This function compares the current page screenshot with a reference image.
   * @param {string} imageName - The name for the image
   * @param {Page|undefined} newPage - The page to take screenshot from. If not
   *     specified, uses this.page instead.
   * @param {Parameters<Page['screenshot']>[0]} options - Additional options for the screenshot comparison.
   */
  async expectScreenshotToMatch(
    imageName: string,
    newPage: Page | undefined = undefined,
    options: Parameters<Page['screenshot']>[0] = {}
  ): Promise<void> {
    const currentPage = typeof newPage !== 'undefined' ? newPage : this.page;
    await currentPage.mouse.move(-1, -1);
    await currentPage.waitForTimeout(5000);

    const runningInCI = !!process.env.CI;

    const snapshotPath = test
      .info()
      .snapshotPath(`${imageName}.png`, {kind: 'screenshot'});

    if (
      !fs.existsSync(snapshotPath) &&
      process.env.UPDATE_SNAPSHOTS !== 'true'
    ) {
      let errorMessage = `Missing baseline snapshot: ${imageName}.png at ${snapshotPath}.`;
      if (runningInCI) {
        errorMessage +=
          '\r\nWithout a baseline snapshot, the CI run cannot complete.' +
          ' Run the update-snapshots workflow to generate baselines for both dev and prod.' +
          ' See https://github.com/oppia/oppia/wiki/Acceptance-Tests#screenshots-testing-functionality-in-acceptance-tests-playwright for details.';
      } else {
        errorMessage +=
          '\r\nRun with --update_snapshots to generate it locally, then commit the new screenshot.' +
          ' See https://github.com/oppia/oppia/wiki/Acceptance-Tests#screenshots-testing-functionality-in-acceptance-tests-playwright for details.';
      }
      throw new Error(errorMessage);
    }

    let failureTrigger = 0;

    if (this.isViewportAtMobileWidth()) {
      failureTrigger += 0.048;
      if (await currentPage.$(backgroundBanner)) {
        failureTrigger += 0.0352;
      } else if (await currentPage.$(libraryBanner)) {
        failureTrigger += 0.0039;
      }
    } else {
      failureTrigger += 0.04;
      if (await currentPage.$(backgroundBanner)) {
        failureTrigger += 0.03;
      } else if (await currentPage.$(libraryBanner)) {
        failureTrigger += 0.006;
      }
    }

    try {
      await expect(currentPage).toHaveScreenshot(`${imageName}.png`, {
        maxDiffPixelRatio: failureTrigger,
        ...options,
      });
    } catch (error) {
      let errorMessage = (error as Error).message;
      errorMessage +=
        '\r\nIf the changes to the UI are expected, please update the baseline screenshot(s).' +
        '\r\nTo update the screenshot(s), either run the update-snapshots workflow in CI (covers both dev and prod),' +
        ' or run locally with --update_snapshots for dev-only baselines.' +
        ' See https://github.com/oppia/oppia/wiki/Acceptance-Tests#screenshots-testing-functionality-in-acceptance-tests-playwright for details.';
      throw new Error(errorMessage);
    }
  }

  /**
   * Verify text content inside an element
   * @param {string} selector - The selector of the element to get text from.
   * @param {string} textContent - The expected text content.
   */
  async expectTextContentToMatch(
    selector: string,
    textContent: string
  ): Promise<void> {
    await this.page.waitForFunction(
      ({selector, value}: {selector: string; value: string}) => {
        const element = document.querySelector(selector);
        return element?.textContent?.trim() === value;
      },
      {selector, value: textContent},
      {timeout: 60000}
    );
  }

  /**
   * Finds child element in parent by matching text values.
   * @param {Page | ElementHandle | undefined} parentElement - Element we're searching through.
   * @param {Record<string, string>} selectors - Relevant selectors.
   * @param {string} criteria - Title value to match.
   */
  async findChildElementInParent(
    parentElement: Page | ElementHandle | undefined,
    selectors: Record<string, string>,
    criteria: string
  ): Promise<ElementHandle | undefined> {
    let targetElement;
    let lastHeadingText: string | undefined;

    const allElements = await parentElement?.$$(selectors.content);
    for (const h of allElements || []) {
      const targetHeadingElement = await h.$(selectors.heading);
      const targetHeadingText = await targetHeadingElement?.evaluate(ele =>
        ele.textContent?.trim()
      );
      lastHeadingText = targetHeadingText || undefined;
      showMessage(`gettingText: ${targetHeadingElement} ${targetHeadingText}`);
      if (targetHeadingText === criteria) {
        targetElement = h;
        break;
      }
    }

    if (!targetElement) {
      throw new Error(
        `Element with selectors: ${JSON.stringify(
          selectors
        )} and criteria: ${criteria} is not found. Last heading seen: ${lastHeadingText}`
      );
    }
    return targetElement;
  }

  /**
   * Function to find an element by its CSS selector.
   * @param {string} selector - The CSS selector of the element.
   * @param {ElementHandle<Element>} parentElement - The parent element to search in.
   * @returns {Promise<ElementHandle<Element>>} The element handle.
   */
  async getElementInParent(
    selector: string,
    parentElement?: ElementHandle<Element>
  ): Promise<ElementHandle<Element>> {
    const context = parentElement ?? this.page;
    const element = await context.waitForSelector(selector, {state: 'visible'});
    if (!element) {
      throw new Error(`Element with selector ${selector} not found.`);
    }
    return element;
  }

  /**
   * Gets the trimmed text content of an element.
   * @param {string | ElementHandle<Element>} selector - The CSS selector or ElementHandle of the element.
   */
  async getTextContent(
    selector: string | ElementHandle<Element>
  ): Promise<string> {
    if (typeof selector === 'string') {
      const element = await this.page.$(selector);
      if (!element) {
        throw new Error(`Element not found for selector: ${selector}`);
      }
      const text = await this.page.evaluate(el => el.textContent, element);
      return text?.trim() ?? '';
    }
    const text = await selector.evaluate(el => el.textContent);
    return (text ?? '').trim();
  }

  /**
   * Checks if the application is in production mode.
   * @returns {Promise<boolean>} Returns true if the application is in development mode,
   * false otherwise.
   */
  async isInProdMode(): Promise<boolean> {
    const prodMode = process.env.PROD_ENV === 'true';
    return prodMode;
  }

  /**
   * Close a single user's browser context.
   */
  async closeBrowser(): Promise<void> {
    try {
      await this.page.context().close();
      showMessage(`Browser closed for ${this.username ?? 'unknown user'}.`);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Error closing browser for user', this.username, e);
    }
  }

  /**
   * The function clicks an element and waits until the new page is fully loaded.
   *
   * @deprecated This function relies on `page.waitForNavigation()`, which can be
   * flaky — it may hang on SPA route changes that don't trigger a full navigation
   * event, or race the click if navigation starts before the listener attaches.
   * Prefer clicking the element and then asserting that an element unique to the
   * destination page is visible (e.g. via `expectElementToBeVisible`) instead of
   * using this function, unless a full page navigation is genuinely required and
   * no other verification is possible.
   *
   * @param {string} selector - The selector of button to click.
   * @param {boolean} useSelector - Whether to use the selector or the text.
   * @param {number} timeout - The maximum time to wait for navigation in milliseconds. Defaults to 60000.
   * @param {'load' | 'domcontentloaded' | 'networkidle' | 'commit'} waitUntil - When to consider the navigation finished. Defaults to 'networkidle'.
   */
  async clickAndWaitForNavigation(
    selector: string,
    useSelector: boolean = false,
    timeout: number = 60000,
    waitUntil:
      | 'load'
      | 'domcontentloaded'
      | 'networkidle'
      | 'commit' = 'networkidle'
  ): Promise<void> {
    const navigationPromise = this.page.waitForNavigation({
      waitUntil,
      timeout,
    });

    if (useSelector) {
      await this.waitForElementToStabilize(selector);
      await this.clickOnElementWithSelector(selector);
    } else {
      await this.clickOnElementWithText(selector);
    }

    await navigationPromise;
  }

  /**
   * Clicks a link that opens in a new tab and checks that the new tab opens the
   * expected URL.
   * @param {string} button - The selector of the link to click.
   * @param {string} buttonName - The name of the link, used in error messages.
   * @param {string} expectedDestinationPageUrl - The expected URL of the page opened in the new tab.
   * @param {string} expectedDestinationPageName - The name of the destination page, used in error messages.
   */
  async clickLinkButtonToNewTab(
    button: string,
    buttonName: string,
    expectedDestinationPageUrl: string,
    expectedDestinationPageName: string
  ): Promise<void> {
    const newTabPromise = this.page.context().waitForEvent('page');
    await this.clickOnElementWithSelector(button);
    const newTab = await newTabPromise;
    try {
      await newTab.waitForURL(
        url => url.href.startsWith(expectedDestinationPageUrl),
        {timeout: 30000, waitUntil: 'commit'}
      );
    } catch {
      throw new Error(
        `${buttonName} should open the ${expectedDestinationPageName} page`
      );
    }
    showMessage(
      `${buttonName} opened the ${expectedDestinationPageName} page.`
    );
    await newTab.close();
  }

  /**
   * Close all browsers for live BaseUser instances. This mirrors Puppeteer's
   * `closeBrowser` behaviour that closes all user contexts and captures
   * failure screenshots when required.
   */
  async closeAllBrowsers(): Promise<void> {
    showMessage(
      `Closing ${BaseUser.instances.length} browser(s) for all users.`
    );
    const instances = [...BaseUser.instances];
    for (const inst of instances) {
      try {
        await inst.closeBrowser();
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error(
          'Error while closing browser for instance',
          inst.username,
          e
        );
      }
    }
    // Clear the instances array so subsequent runs start fresh.
    BaseUser.instances.length = 0;
    showMessage('All user browsers closed.');
  }

  /**
   * This function waits for an element to be clickable either by its CSS selector or
   * by the ElementHandle.
   * @param {string | ElementHandle<Element>} selector - The CSS selector or ElementHandle of the element to wait for.
   */
  async waitForElementToBeClickable(
    selector: string | ElementHandle<Element>,
    targetPage: Page = this.page
  ): Promise<void> {
    const elementDesc = await this.getElementDescription(selector);
    showMessage(`Checking if element ${elementDesc} is clickable...`);
    const element =
      typeof selector === 'string'
        ? await targetPage.waitForSelector(selector)
        : selector;
    try {
      await targetPage.waitForFunction(isElementClickable, element, {
        timeout: 10000,
      });
    } catch (error) {
      if (error instanceof Error) {
        const clickabilityDiagnostics = await targetPage.evaluate(
          (targetElement: Element) => {
            const describeElement = (el: Element | null): string => {
              if (!el) {
                return 'none';
              }

              const tag = el.tagName.toLowerCase();
              const id = el.id ? `#${el.id}` : '';
              const classNames = el.className
                ? String(el.className).trim().split(/\s+/).filter(Boolean)
                : [];
              const classes =
                classNames.length > 0 ? `.${classNames.join('.')}` : '';
              return `<${tag}${id}${classes}>`;
            };

            const rect = targetElement.getBoundingClientRect();
            const inViewport =
              rect.top <= window.innerHeight &&
              rect.bottom > 0 &&
              rect.left <= window.innerWidth &&
              rect.right > 0;

            const isNativeDisabled =
              (targetElement instanceof HTMLButtonElement ||
                targetElement instanceof HTMLInputElement ||
                targetElement instanceof HTMLSelectElement ||
                targetElement instanceof HTMLTextAreaElement ||
                targetElement instanceof HTMLOptionElement) &&
              targetElement.disabled;
            const isAriaDisabled =
              targetElement.getAttribute('aria-disabled') === 'true' ||
              targetElement.closest('[aria-disabled="true"]') !== null;
            const isDisabled = isNativeDisabled || isAriaDisabled;

            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const centerTopElement = document.elementFromPoint(
              centerX,
              centerY
            );
            const firstClientRect = targetElement.getClientRects()[0];
            const firstRectTopElement = firstClientRect
              ? document.elementFromPoint(
                  firstClientRect.left + firstClientRect.width / 2,
                  firstClientRect.top + firstClientRect.height / 2
                )
              : null;

            const isCoveredByOtherElement = [
              centerTopElement,
              firstRectTopElement,
            ]
              .filter(Boolean)
              .some(topElement => {
                if (!topElement) {
                  return false;
                }
                return (
                  topElement !== targetElement &&
                  !targetElement.contains(topElement) &&
                  !topElement.contains(targetElement)
                );
              });

            const blockingElement =
              [centerTopElement, firstRectTopElement]
                .filter(
                  topElement =>
                    topElement &&
                    topElement !== targetElement &&
                    !targetElement.contains(topElement) &&
                    !topElement.contains(targetElement)
                )
                .map(topElement => describeElement(topElement))[0] ?? 'none';

            const reasons: string[] = [];
            if (isDisabled) {
              reasons.push('Element is disabled.');
            }
            if (!inViewport) {
              reasons.push('Element is not in the viewport.');
            }
            if (isCoveredByOtherElement) {
              reasons.push(`Element is blocked by ${blockingElement}.`);
            }

            return {
              reasons,
              isDisabled,
              inViewport,
              isCoveredByOtherElement,
              blockingElement,
            };
          },
          element
        );
        const reasonsText =
          clickabilityDiagnostics.reasons.length > 0
            ? clickabilityDiagnostics.reasons
                .map(
                  (reason: string, index: number) => `${index + 1}. ${reason}`
                )
                .join('\n')
            : 'No specific reason detected from diagnostics.';

        error.message =
          `Element ${elementDesc} took too long to be clickable.\n` +
          `Detected reasons:\n${reasonsText}\n` +
          'Original Error:\n' +
          error.message;
      }
      throw error;
    }
  }

  /**
   * Scrolls to the bottom of the page.
   */
  async scrollToBottomOfPage(): Promise<void> {
    await this.page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
    await this.waitForPageToFullyLoad();
  }

  /**
   * Waits for the page to fully load by checking the document's ready state and waiting for the respective
   * HTML to load completely.
   *
   * Caution: Using this function multiple times in the same test can increase the test execution time,
   * as it waits for the page to fully load.
   */
  async waitForPageToFullyLoad(): Promise<void> {
    await this.page.waitForFunction('document.readyState === "complete"');
    await this.waitTillHTMLRendered(this.page);
  }

  /**
   * This function waits until a page is fully rendered.
   * It does so via checking every second if the size of the HTML content of the page is stable.
   * If the size is stable for at least 3 checks, it considers the page fully rendered.
   * If the size is not stable within the timeout, it stops checking.
   * @param {Page} page - The page to wait for.
   * @param {number} timeout - The maximum amount of time to wait, in milliseconds. Default is 30000.
   */
  private async waitTillHTMLRendered(
    page: Page,
    timeout: number = 30000
  ): Promise<void> {
    const checkDurationMsecs = 1000;
    const maxChecks = timeout / checkDurationMsecs;
    let lastHTMLSize = 0;
    let checkCounts = 1;
    let countStableSizeIterations = 0;
    const minStableSizeIterations = 3;

    while (checkCounts++ <= maxChecks) {
      let html = await page.content();
      let currentHTMLSize = html.length;

      if (lastHTMLSize !== 0 && currentHTMLSize === lastHTMLSize) {
        countStableSizeIterations++;
      } else {
        countStableSizeIterations = 0;
      }
      if (countStableSizeIterations >= minStableSizeIterations) {
        showMessage('Page rendered fully.');
        break;
      }

      lastHTMLSize = currentHTMLSize;
      await page.waitForTimeout(checkDurationMsecs);
    }
  }

  /**
   * Waits for the network to become idle on the given page.
   *
   * If the network does not become idle within the specified timeout, this function will log a message and continue. This is
   * because the main objective of the test is to interact with the page, not specifically to ensure that the network becomes
   * idle within a certain timeframe. However, a timeout of 30 seconds should be sufficient for the network to become idle in
   * almost all cases and for the page to fully load.
   *
   * @param {number} timeout - The maximum amount of time to wait, in milliseconds. Default is 30000.
   * @param {Page} context - The page on which to wait for network idle. Default is this.page.
   */
  async waitForNetworkIdle(
    timeout: number = 30000,
    context: Page = this.page
  ): Promise<void> {
    try {
      await context.waitForLoadState('networkidle', {timeout});
    } catch (error) {
      if (error instanceof Error && error.message.includes('Timeout')) {
        showMessage(
          'Network did not become idle within the specified timeout, but we can continue.'
        );
      } else {
        throw error;
      }
    }
  }

  /**
   * Clicks the submit answer button and waits until the answer is processed:
   * the button gets disabled, an error message appears, or the learner's
   * previous or latest response changes.
   */
  async clickOnSubmitAnswerButton(): Promise<void> {
    await this.expectElementToBeClickable(submitAnswerButtonSelector);

    // Get current status of old and latest responses to use it later.
    // Handle cases where elements might not exist.
    const initialPreviousResponses = await this.page
      .$eval(
        previousResponsesTextSelector,
        element => element?.textContent?.trim() || null
      )
      .catch(() => null);

    const initialLatestResponse = await this.page
      .$eval(
        latestFeedbackSelector,
        element => element?.textContent?.trim() || null
      )
      .catch(() => null);

    // Wait for 1s to ensure the selected answer is updated in Angular component.
    await this.page.waitForTimeout(1000);
    await this.clickOnElementWithSelector(submitAnswerButtonSelector);

    await this.page.waitForFunction(
      ({
        submitButtonSelector,
        formErrorSelector,
        previousSelector,
        previousValue,
        latestSelector,
        latestValue,
      }: {
        submitButtonSelector: string;
        formErrorSelector: string;
        previousSelector: string;
        previousValue: string | null;
        latestSelector: string;
        latestValue: string | null;
      }) => {
        const submitButton = document.querySelector(submitButtonSelector);
        const currentPrevious =
          document.querySelector(previousSelector)?.textContent?.trim() || null;
        const currentLatest =
          document.querySelector(latestSelector)?.textContent?.trim() || null;

        // Done when the submit button is disabled, an error message is
        // shown, or the previous or latest response has changed.
        return (
          Boolean((submitButton as HTMLButtonElement | null)?.disabled) ||
          Boolean(
            document.querySelector(formErrorSelector)?.textContent?.trim()
          ) ||
          currentPrevious !== previousValue ||
          currentLatest !== latestValue
        );
      },
      {
        submitButtonSelector: submitAnswerButtonSelector,
        formErrorSelector: answerFormErrorSelector,
        previousSelector: previousResponsesTextSelector,
        previousValue: initialPreviousResponses,
        latestSelector: latestFeedbackSelector,
        latestValue: initialLatestResponse,
      },
      {timeout: 10000}
    );
  }

  /**
   * Gets a description of an element.
   * @param {string | ElementHandle<Element> | Locator} selector - The CSS selector, ElementHandle, or Locator of the element.
   */
  private async getElementDescription(
    selector: string | ElementHandle<Element> | Locator
  ): Promise<string> {
    if (typeof selector === 'string') {
      return selector;
    }

    try {
      const getDescription = (el: Element): string => {
        const tag = el.tagName.toLowerCase();
        const id = el.id ? `#${el.id}` : '';
        const classes = el.className
          ? `.${el.className.toString().trim().split(/\s+/).join('.')}`
          : '';
        const text = el.textContent?.trim().slice(0, 30) || '';
        const textSuffix = text
          ? ` "${text}${el.textContent && el.textContent.trim().length > 30 ? '...' : ''}"`
          : '';

        return `<${tag}${id}${classes}>${textSuffix}`;
      };

      // Locator.evaluate and ElementHandle.evaluate have different
      // overloads, so TypeScript cannot call evaluate on the union type
      // (TS2349). Only Locator has 'first', so use it to narrow the type.
      const description =
        'first' in selector
          ? await selector.evaluate(getDescription)
          : await selector.evaluate(getDescription);

      return description;
    } catch {
      return '<detached element>';
    }
  }

  /**
   * The function clicks the element matching the given CSS selector
   * @param {string} selector - The CSS selector of the element to click on.
   * @param {ElementHandle<Element>} parentElement - The parent element to search within.
   * @param {number} elementPlace - 1-based index to select nth element with the given selector.
   * @param {Parameters<ElementHandle['click']>[0]} options - Click options.
   */
  async clickOnElementWithSelector(
    selector: string,
    options: Parameters<ElementHandle['click']>[0] = {},
    parentElement?: ElementHandle | null,
    elementPlace?: number
  ): Promise<void> {
    await this.page.mouse.move(-1, -1);
    const context = parentElement ?? this.page;
    let element = await context.waitForSelector(selector, {timeout: 60000});

    // Get nth element if elementPlace is given.
    if (elementPlace) {
      const elements = await context.$$(selector);
      if (elements.length < elementPlace) {
        throw Error(
          `Only ${elements.length} elements found for selecter "${selector}".\n` +
            `Required atleast ${elementPlace}`
        );
      }

      element = elements[elementPlace - 1];
    }

    // Click on the element.
    if (!element) {
      throw new Error(`Element not found for selector ${selector}`);
    }
    await this.clickOnElement(element, options);
    showMessage(`Element (selector: ${selector}) clicked.`);
  }

  /**
   * Clicks on the given element after checking if it's clickable and not in
   * transition animation.
   * Note: This function doesn't have post-check.
   * @param {ElementHandle<Element>} element - The element to click on.
   * @param {Parameters<ElementHandle['click']>[0]} options - Click options.
   */
  async clickOnElement(
    element: ElementHandle<Element>,
    options: Parameters<ElementHandle['click']>[0] = {},
    targetPage: Page = this.page
  ): Promise<void> {
    await this.waitForElementToStabilize(element, 5000, targetPage);
    await this.waitForElementToBeClickable(element, targetPage);
    try {
      await element.click({timeout: 10000, ...options});
    } catch {
      await element.evaluate((el: Element) => {
        if (typeof (el as HTMLElement).click === 'function') {
          (el as HTMLElement).click();
        }
        el.dispatchEvent(
          new MouseEvent('click', {bubbles: true, cancelable: true})
        );
      });
    }
  }

  /**
   * Checks if the mat chip with the given text content is visible.
   * @param textContent The text content of the mat chip.
   * @returns The element handle of the mat chip.
   */
  async expectMatChipToBeVisible(
    textContent: string
  ): Promise<ElementHandle<Element>> {
    const matChipElement = await this.expectElementToBeVisible(
      `xpath=//mat-chip[contains(text(), '${textContent}')]`
    );
    return matChipElement as ElementHandle<Element>;
  }

  /**
   * Selects the mat-option with the given value.
   * @param value The value of the mat-option to select.
   * @param exactMatch Whether the option text must match the value exactly
   *     instead of just containing it (e.g. so that "1" doesn't select "18").
   */
  async selectMatOption(
    value: string,
    exactMatch: boolean = false
  ): Promise<void> {
    if (exactMatch) {
      const escapedValue = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const option = this.page
        .locator('mat-option')
        .filter({hasText: new RegExp(`^\\s*${escapedValue}\\s*$`)})
        .first();
      await option.waitFor({state: 'visible'});
      await option.click();
    } else {
      await this.clickOnElementWithSelectorAndText('mat-option', value);
    }
    await this.expectElementToBeVisible('mat-option', false);
  }

  /**
   * This function uploads a file using the given file path.
   */
  async uploadFile(filePath: string): Promise<void> {
    const inputUploadHandle =
      await this.expectElementToBeVisible('input[type=file]');
    if (!inputUploadHandle) {
      throw new Error('No file input found while attempting to upload a file.');
    }
    await inputUploadHandle.setInputFiles(filePath);
  }

  /**
   * Waits for an element to stabilize.
   * @param {string | ElementHandle<Element> | Locator} selector - The CSS selector, ElementHandle, or Locator of the element.
   * @param {number} timeout - The timeout in milliseconds.
   */
  async waitForElementToStabilize(
    selector: string | ElementHandle<Element> | Locator,
    timeout: number = 5000,
    targetPage: Page = this.page
  ): Promise<void> {
    let element =
      typeof selector === 'string'
        ? await targetPage.waitForSelector(selector, {state: 'visible'})
        : selector;

    if (!element) {
      throw new Error('Element not found');
    }

    const elementDesc = await this.getElementDescription(selector);
    let previousBox = await element.boundingBox();
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      await targetPage.waitForTimeout(100);

      // If a selector is given, get the latest attached element.
      if (typeof selector === 'string') {
        element = (await targetPage.$(selector)) ?? element;
      }

      const currentBox = await element.boundingBox();

      if (
        previousBox &&
        currentBox &&
        Math.abs(previousBox.x - currentBox.x) < 1 &&
        Math.abs(previousBox.y - currentBox.y) < 1
      ) {
        return;
      }

      showMessage(
        `Waiting for element ${elementDesc} to stabilize... ` +
          `moved from (${previousBox?.x?.toFixed(0)}, ${previousBox?.y?.toFixed(0)}) ` +
          `to (${currentBox?.x?.toFixed(0)}, ${currentBox?.y?.toFixed(0)})`
      );

      previousBox = currentBox;
    }

    showMessage(
      `Element ${elementDesc} did not stabilize within ${timeout} ms`
    );
  }

  /**
   * Checks if the placeholder attribute of an input or textarea matches the
   * expected placeholder text.
   * @param {string} selector - The selector of the input/textarea element.
   * @param {string} expectedPlaceholder - The expected placeholder text.
   */
  async expectElementPlaceholderToBe(
    selector: string,
    expectedPlaceholder: string
  ): Promise<void> {
    const placeholder = await this.page
      .locator(selector)
      .first()
      .getAttribute('placeholder');
    expect(placeholder).toBe(expectedPlaceholder);
  }

  /**
   * Clicks an anchor element matching the given visible text and returns the
   * newly opened page after checking that its URL matches the expected URL.
   * @param {string} anchorInnerText - The visible text of the anchor link.
   * @param {string} expectedDestinationPageUrl - The expected destination URL.
   * @param {boolean} closePage - Whether to close the new tab automatically.
   * @param {Page} context - The page containing the anchor link.
   */
  async clickLinkAnchorToNewTab(
    anchorInnerText: string,
    expectedDestinationPageUrl: string,
    closePage: boolean = true,
    context: Page = this.page
  ): Promise<Page | null> {
    const link = context
      .locator(`xpath=//a[normalize-space(.)="${anchorInnerText}"]`)
      .first();
    await link.waitFor({state: 'visible'});

    const newTabPromise = context.context().waitForEvent('page');
    await link.click();
    const newTab = await newTabPromise;
    await newTab.waitForLoadState('domcontentloaded');

    const finalUrl = newTab.url();
    if (!doesDestinationUrlMatch(finalUrl, expectedDestinationPageUrl)) {
      if (closePage) {
        await newTab.close();
      }
      throw new Error(
        `Expected new tab URL to match "${expectedDestinationPageUrl}", ` +
          `but got "${finalUrl}".`
      );
    }

    if (closePage) {
      await newTab.close();
      return null;
    }
    return newTab;
  }

  /**
   * Checks the exploration accessibility by navigating to the exploration
   * page based on the exploration ID.
   * @param {string | null} explorationId - The ID of the exploration to check.
   */
  async expectExplorationToBeAccessibleByUrl(
    explorationId: string | null
  ): Promise<void> {
    if (!explorationId) {
      throw new Error('ExplorationId is null');
    }
    const explorationUrlAfterPublished = `${testConstants.URLs.BaseURL}/create/${explorationId}#/gui/Introduction`;
    try {
      await this.goto(explorationUrlAfterPublished);
      await this.expectElementToBeVisible('.e2e-test-exploration-main-tab');
      showMessage('Exploration is accessible with the URL, i.e. published.');
    } catch (error) {
      const errorDetails =
        error instanceof Error ? error.stack || error.message : String(error);
      throw new Error(
        `The exploration is not accessible at ${explorationUrlAfterPublished}. Original error: ${errorDetails}`
      );
    }
  }
}

/**
 * Compares an opened tab's URL against an expected destination URL, allowing
 * the /explore/{expId} to /lesson/{expId} redirect while enforcing exact
 * origin, path, hash, and query parameter matching.
 * @param {string} actualUrl - The final URL observed in the new tab.
 * @param {string} expectedUrl - The expected destination URL.
 */
export const doesDestinationUrlMatch = (
  actualUrl: string,
  expectedUrl: string
): boolean => {
  if (actualUrl === expectedUrl) {
    return true;
  }

  let actual: URL;
  let expected: URL;
  try {
    actual = new URL(actualUrl);
    expected = new URL(expectedUrl);
  } catch {
    return false;
  }

  if (actual.origin !== expected.origin || actual.hash !== expected.hash) {
    return false;
  }

  const expectedExplorePrefix = '/explore/';
  const actualLessonPrefix = '/lesson/';
  const isExploreToLessonRedirect =
    expected.pathname.startsWith(expectedExplorePrefix) &&
    actual.pathname.startsWith(actualLessonPrefix);

  if (isExploreToLessonRedirect) {
    const expectedExpId = expected.pathname.slice(expectedExplorePrefix.length);
    const actualExpId = actual.pathname.slice(actualLessonPrefix.length);
    if (!expectedExpId || expectedExpId !== actualExpId) {
      return false;
    }
  } else if (actual.pathname !== expected.pathname) {
    return false;
  }

  const actualKeys = Array.from(new Set(actual.searchParams.keys())).sort();
  const expectedKeys = Array.from(new Set(expected.searchParams.keys())).sort();
  if (actualKeys.length !== expectedKeys.length) {
    return false;
  }

  for (let i = 0; i < expectedKeys.length; i++) {
    if (actualKeys[i] !== expectedKeys[i]) {
      return false;
    }
    const key = expectedKeys[i];
    const actualValues = actual.searchParams.getAll(key);
    const expectedValues = expected.searchParams.getAll(key);
    if (
      actualValues.length !== expectedValues.length ||
      actualValues.some((val, idx) => val !== expectedValues[idx])
    ) {
      return false;
    }
  }

  return true;
};

export const BaseUserFactory = (page: Page): BaseUser => {
  return new BaseUser(page);
};
