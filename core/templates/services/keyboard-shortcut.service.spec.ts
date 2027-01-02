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
 * @fileoverview Unit tests for the keyboard shortcut service.
 */
import Mousetrap from 'mousetrap';

import {ApplicationRef} from '@angular/core';
import {waitForAsync, TestBed} from '@angular/core/testing';
import {KeyboardShortcutService} from 'services/keyboard-shortcut.service';
import {
  KeyboardShortcutHelpModalComponent,
  // eslint-disable-next-line max-len
} from 'components/keyboard-shortcut-help/keyboard-shortcut-help-modal.component';
import {NgbModal, NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {WindowRef} from 'services/contextual/window-ref.service';

class MockActiveModal {
  dismiss(): void {
    return;
  }
}
describe('Keyboard Shortcuts', () => {
  let skipButton = document.createElement('button');
  let nextButton = document.createElement('button');
  let continueButton = document.createElement('button');
  let backButton = document.createElement('button');

  let openQuickReferenceSpy;

  let mockWindow = {
    location: {
      href: '',
    },
  } as Window;

  let windowRef: WindowRef;
  let appRef: ApplicationRef;
  let keyboardShortcutService: KeyboardShortcutService;
  let ngbModal: NgbModal;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [KeyboardShortcutHelpModalComponent],
      providers: [
        {
          provide: NgbActiveModal,
          useClass: MockActiveModal,
        },
      ],
    }).compileComponents();
  }));

  beforeEach(async () => {
    ngbModal = TestBed.inject(NgbModal);
    windowRef = new WindowRef();
    appRef = TestBed.inject(ApplicationRef);
    keyboardShortcutService = new KeyboardShortcutService(
      windowRef,
      ngbModal,
      appRef
    );
  });

  beforeAll(() => {
    skipButton.setAttribute('class', 'oppia-skip-to-content');
    backButton.setAttribute('class', 'oppia-back-button');
    nextButton.setAttribute('class', 'oppia-next-button');
    continueButton.setAttribute('class', 'oppia-learner-confirm-button');
    document.body.append(skipButton);
    document.body.append(continueButton);
    document.body.append(backButton);
  });

  it(
    'should navigate to the corresponding page' +
      ' when the navigation key is pressed',
    () => {
      spyOnProperty(windowRef, 'nativeWindow').and.returnValue(mockWindow);
      keyboardShortcutService.bindNavigationShortcuts();

      mockWindow.location.href = '';
      expect(windowRef.nativeWindow.location.href).toBe('');

      Mousetrap.trigger('ctrl+6');
      expect(windowRef.nativeWindow.location.href).toEqual('/get-started');
      mockWindow.location.href = '';
      expect(windowRef.nativeWindow.location.href).toBe('');

      Mousetrap.trigger('ctrl+1');
      expect(windowRef.nativeWindow.location.href).toEqual(
        '/community-library'
      );
      mockWindow.location.href = '';
      expect(windowRef.nativeWindow.location.href).toBe('');

      Mousetrap.trigger('ctrl+2');
      expect(windowRef.nativeWindow.location.href).toEqual(
        '/learner-dashboard'
      );
      mockWindow.location.href = '';
      expect(windowRef.nativeWindow.location.href).toBe('');

      Mousetrap.trigger('ctrl+3');
      expect(windowRef.nativeWindow.location.href).toEqual(
        '/creator-dashboard'
      );
      mockWindow.location.href = '';
      expect(windowRef.nativeWindow.location.href).toBe('');

      Mousetrap.trigger('ctrl+4');
      expect(windowRef.nativeWindow.location.href).toEqual('/about');
      mockWindow.location.href = '';
      expect(windowRef.nativeWindow.location.href).toBe('');

      Mousetrap.trigger('ctrl+5');
      expect(windowRef.nativeWindow.location.href).toEqual('/preferences');
      mockWindow.location.href = '';
      expect(windowRef.nativeWindow.location.href).toBe('');
    }
  );

  it(
    'should move the focus to the corresponding element' +
      ' when the action key is pressed',
    () => {
      openQuickReferenceSpy = spyOn(
        keyboardShortcutService,
        'openQuickReference'
      ).and.callThrough();
      spyOn(ngbModal, 'open');
      spyOn(ngbModal, 'dismissAll');
      spyOn(appRef, 'tick');

      keyboardShortcutService.bindLibraryPageShortcuts();

      Mousetrap.trigger('s');
      expect(skipButton.isEqualNode(document.activeElement));

      Mousetrap.trigger('?');
      expect(openQuickReferenceSpy).toHaveBeenCalled();

      keyboardShortcutService.bindExplorationPlayerShortcuts();

      Mousetrap.trigger('s');
      expect(skipButton.isEqualNode(document.activeElement));

      Mousetrap.trigger('k');
      expect(backButton.isEqualNode(document.activeElement));

      Mousetrap.trigger('j');
      expect(continueButton.isEqualNode(document.activeElement));

      document.body.append(nextButton);
      Mousetrap.trigger('j');
      expect(nextButton.isEqualNode(document.activeElement));

      Mousetrap.trigger('?');
      expect(openQuickReferenceSpy).toHaveBeenCalled();

      Mousetrap.trigger('left');
      expect(backButton.isEqualNode(document.activeElement));

      Mousetrap.trigger('right');
      expect(nextButton.isEqualNode(document.activeElement));
    }
  );

  it('should not throw error if skip button is missing', () => {
    spyOn(document, 'querySelector').and.returnValue(null);
    keyboardShortcutService.bindLibraryPageShortcuts();

    expect(() => Mousetrap.trigger('s')).not.toThrowError();
  });

  describe('when typing in a Guppy math editor', () => {
    let mathEditor: HTMLElement;
    let shortcutSpy: jasmine.Spy;

    // Mousetrap.trigger() skips the check for text fields, so send real key
    // events instead.
    const typeS = (target: EventTarget): void => {
      target.dispatchEvent(
        new KeyboardEvent('keypress', {key: 's', keyCode: 115, bubbles: true})
      );
    };

    beforeEach(() => {
      mathEditor = document.createElement('div');
      mathEditor.classList.add('guppy_active');
      document.body.appendChild(mathEditor);
      shortcutSpy = jasmine.createSpy('shortcut');
      Mousetrap.bind('s', shortcutSpy);
    });

    afterEach(() => {
      Mousetrap.unbind('s');
      mathEditor.remove();
    });

    it('should not fire shortcuts while the editor is active', () => {
      typeS(mathEditor);

      expect(shortcutSpy).not.toHaveBeenCalled();
    });

    it('should not fire shortcuts if the active editor is not focused', () => {
      typeS(document.body);

      expect(shortcutSpy).not.toHaveBeenCalled();
    });

    it('should fire shortcuts once the editor is inactive', () => {
      mathEditor.classList.replace('guppy_active', 'guppy_inactive');

      typeS(mathEditor);

      expect(shortcutSpy).toHaveBeenCalledTimes(1);
    });

    it('should fire shortcuts for key events sent to the document', () => {
      mathEditor.remove();

      typeS(document);

      expect(shortcutSpy).toHaveBeenCalledTimes(1);
    });

    it('should still not fire shortcuts in normal text fields', () => {
      mathEditor.remove();
      const input = document.createElement('input');
      document.body.appendChild(input);

      typeS(input);
      input.remove();

      expect(shortcutSpy).not.toHaveBeenCalled();
    });
  });
});
