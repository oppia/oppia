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
 * @fileoverview Unit tests for the MultipleChoiceInput interaction.
 */

import {NO_ERRORS_SCHEMA} from '@angular/core';
import {waitForAsync, ComponentFixture, TestBed} from '@angular/core/testing';
import {InteractionAttributesExtractorService} from 'interactions/interaction-attributes-extractor.service';
import {
  CurrentInteractionService,
  SubmitAnswerFn,
  ValidityCheckFn,
  InteractionRulesService,
} from 'pages/exploration-player-page/services/current-interaction.service';
import {InteractiveMultipleChoiceInputComponent} from './oppia-interactive-multiple-choice-input.component';
import {PlayerTranscriptService} from 'pages/exploration-player-page/services/player-transcript.service';
import {Interaction} from 'domain/exploration/interaction.model';
import {StateCard} from 'domain/state_card/state-card.model';
import {TranslateModule} from '@ngx-translate/core';
import {InteractionAnswer} from 'interactions/answer-defs';
import {InteractionSpecsKey} from 'pages/interaction-specs.constants';
import {SubtitledHtml} from 'domain/exploration/subtitled-html.model';

describe('InteractiveMultipleChoiceInputComponent', () => {
  let component: InteractiveMultipleChoiceInputComponent;
  let fixture: ComponentFixture<InteractiveMultipleChoiceInputComponent>;
  let currentInteractionService: CurrentInteractionService;
  let playerTranscriptService: PlayerTranscriptService;
  let displayedCard: StateCard;

  class MockInteractionAttributesExtractorService {
    getValuesFromAttributes(
      interactionId: InteractionSpecsKey,
      attributes: Record<string, string>
    ) {
      return {
        showChoicesInShuffledOrder: {
          value: JSON.parse(attributes.showChoicesInShuffledOrderWithValue),
        },
        choices: {
          value: JSON.parse(attributes.choicesWithValue).map(
            (dict: {html: string; contentId: string}) =>
              SubtitledHtml.createDefault(dict.html, dict.contentId)
          ),
        },
      };
    }
  }

  class MockCurrentInteractionService {
    onSubmit(answer: InteractionAnswer, rulesService: InteractionRulesService) {
      return;
    }

    showNoResponseError(): boolean {
      return false;
    }

    updateCurrentAnswer(answer: InteractionAnswer): void {}

    registerCurrentInteraction(
      submitAnswerFn: SubmitAnswerFn,
      validateExpressionFn: ValidityCheckFn
    ) {
      submitAnswerFn();
      validateExpressionFn();
    }
  }

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [InteractiveMultipleChoiceInputComponent],
      imports: [
        TranslateModule.forRoot({
          useDefaultLang: true,
          isolate: false,
          extend: false,
          defaultLanguage: 'en',
        }),
      ],
      providers: [
        {
          provide: InteractionAttributesExtractorService,
          useClass: MockInteractionAttributesExtractorService,
        },
        {
          provide: CurrentInteractionService,
          useClass: MockCurrentInteractionService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    currentInteractionService = TestBed.inject(CurrentInteractionService);
    fixture = TestBed.createComponent(InteractiveMultipleChoiceInputComponent);
    playerTranscriptService = TestBed.inject(PlayerTranscriptService);
    component = fixture.componentInstance;

    let contentId: string = 'content_id';
    let interaction = {} as Interaction;
    displayedCard = new StateCard(
      'test_name',
      'content',
      'interaction',
      interaction,
      [],
      contentId
    );

    component.choicesWithValue =
      '[' +
      '{' +
      '    "html": "<p>opt1</p>",' +
      '    "contentId": "ca_choices_9"' +
      '},' +
      '{' +
      '    "html": "<p>opt2</p>",' +
      '    "contentId": "ca_choices_10"' +
      '},' +
      '{' +
      '    "html": "<p>opt3</p>",' +
      '    "contentId": "ca_choices_11"' +
      '},' +
      '{' +
      '    "html": "<p>opt4</p>",' +
      '    "contentId": "ca_choices_12"' +
      '}' +
      ']';
    component.showChoicesInShuffledOrderWithValue = 'false';
  });

  it(
    'should initalise component when user selects multiple choice ' +
      'interaction',
    () => {
      spyOn(
        currentInteractionService,
        'registerCurrentInteraction'
      ).and.callThrough();
      spyOn(playerTranscriptService, 'getCard').and.returnValue(displayedCard);
      spyOn(
        playerTranscriptService,
        'getNumSubmitsForLastCard'
      ).and.returnValue(0);
      component.ngOnInit();

      expect(component.choices).toEqual([
        {
          originalIndex: 0,
          choice: SubtitledHtml.createDefault('<p>opt1</p>', 'ca_choices_9'),
        },
        {
          originalIndex: 1,
          choice: SubtitledHtml.createDefault('<p>opt2</p>', 'ca_choices_10'),
        },
        {
          originalIndex: 2,
          choice: SubtitledHtml.createDefault('<p>opt3</p>', 'ca_choices_11'),
        },
        {
          originalIndex: 3,
          choice: SubtitledHtml.createDefault('<p>opt4</p>', 'ca_choices_12'),
        },
      ]);

      expect(component.answer).toBeNull();
      expect(
        currentInteractionService.registerCurrentInteraction
      ).toHaveBeenCalled();
    }
  );

  it('should restore selected choice from lastAnswer', () => {
    spyOn(
      currentInteractionService,
      'registerCurrentInteraction'
    ).and.callThrough();
    spyOn(playerTranscriptService, 'getCard').and.returnValue(displayedCard);
    spyOn(playerTranscriptService, 'getNumSubmitsForLastCard').and.returnValue(
      0
    );
    component.lastAnswer = 2;

    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll(
      'button.multiple-choice-option'
    );
    expect(buttons[2].classList.contains('selected')).toBeTrue();
    expect(buttons[0].classList.contains('selected')).toBeFalse();
  });

  it(
    'should initialise component when user selects multiple choice ' +
      'interaction. Should persist the order when component is reinitiated',
    () => {
      spyOn(
        currentInteractionService,
        'registerCurrentInteraction'
      ).and.callThrough();
      spyOn(playerTranscriptService, 'getCard').and.returnValue(displayedCard);
      spyOn(
        playerTranscriptService,
        'getNumSubmitsForLastCard'
      ).and.returnValues(0, 1);
      component.showChoicesInShuffledOrderWithValue = 'true';

      component.ngOnInit();

      const choices = component.choices;

      // We cannot test if the choices have been shuffled because
      // each time a different order will come. Since the shuffling is random
      // there is a possibility that the choices may not be shuffled.
      // Therefore testing the order can result in flakiness in the
      // frontend tests.

      component.ngOnInit();
      expect(component.choices).toEqual(choices);
    }
  );

  it('should update selected answer when user selects an option', () => {
    let dummyMouseEvent = new MouseEvent('Mouse');
    component.errorMessageI18nKey = 'Some error';
    const updateCurrentAnswerSpy = spyOn(
      currentInteractionService,
      'updateCurrentAnswer'
    );
    const dummyButton = document.createElement('button');
    spyOnProperty(dummyMouseEvent, 'currentTarget').and.returnValue(
      dummyButton
    );
    component.selectAnswer(dummyMouseEvent, 1);

    expect(component.answer).toBe(1);
    expect(updateCurrentAnswerSpy).toHaveBeenCalledWith(1);
    expect(component.errorMessageI18nKey).toEqual('');
  });

  it('should not update the answer if the user does not select any', () => {
    let dummyMouseEvent = new MouseEvent('Mouse');
    component.answer = 1;

    component.selectAnswer(dummyMouseEvent, null);

    expect(component.answer).toBe(1);
  });

  it(
    'should not submit answer when user selects option if user is on' +
      ' a mobile',
    () => {
      let dummyMouseEvent = new MouseEvent('Mouse');
      component.errorMessageI18nKey = 'Some error';
      const updateCurrentAnswerSpy = spyOn(
        currentInteractionService,
        'updateCurrentAnswer'
      );
      const dummyButton = document.createElement('button');
      spyOnProperty(dummyMouseEvent, 'currentTarget').and.returnValue(
        dummyButton
      );
      spyOn(component, 'submitAnswer');

      component.selectAnswer(dummyMouseEvent, 1);

      expect(component.submitAnswer).not.toHaveBeenCalled();
      expect(updateCurrentAnswerSpy).toHaveBeenCalledWith(1);
      expect(component.errorMessageI18nKey).toEqual('');
    }
  );

  it('should submit answer when user submits answer', () => {
    component.answer = 1;
    spyOn(currentInteractionService, 'onSubmit').and.callThrough();
    spyOn(currentInteractionService, 'showNoResponseError');

    component.submitAnswer();

    expect(currentInteractionService.onSubmit).toHaveBeenCalled();
    expect(
      currentInteractionService.showNoResponseError
    ).not.toHaveBeenCalled();
  });

  it('should not submit answer when no answer is selected', () => {
    component.answer = null;
    spyOn(currentInteractionService, 'onSubmit').and.callThrough();

    component.submitAnswer();

    expect(currentInteractionService.onSubmit).not.toHaveBeenCalled();
    expect(component.errorMessageI18nKey).toEqual('');
  });

  it('should show "no response error" if no answer is selected', () => {
    component.answer = null;
    spyOn(currentInteractionService, 'onSubmit').and.callThrough();
    spyOn(currentInteractionService, 'showNoResponseError').and.returnValue(
      true
    );

    component.submitAnswer();

    expect(currentInteractionService.onSubmit).not.toHaveBeenCalled();
    expect(component.errorMessageI18nKey).toEqual(
      'I18N_INTERACTIONS_ITEM_SELECTION_NO_RESPONSE'
    );
  });

  it('should call submitAnswer when Enter key is pressed', () => {
    component.answer = 1;
    spyOn(component, 'submitAnswer');
    spyOn(currentInteractionService, 'onSubmit').and.callThrough();
    spyOn(currentInteractionService, 'showNoResponseError');
    const event = new KeyboardEvent('keydown', {key: 'Enter'});

    component.handleEnterKey(event);

    expect(component.submitAnswer).toHaveBeenCalled();
    expect(currentInteractionService.onSubmit).not.toHaveBeenCalled();
    expect(
      currentInteractionService.showNoResponseError
    ).not.toHaveBeenCalled();
  });

  it('should submit the answer when Enter is pressed inside the interaction', () => {
    spyOn(component, 'submitAnswer');
    const innerElement = document.createElement('button');
    fixture.nativeElement.appendChild(innerElement);
    const event = new KeyboardEvent('keydown', {key: 'Enter'});
    Object.defineProperty(event, 'target', {value: innerElement});
    spyOn(event, 'preventDefault');

    component.handleEnterKey(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.submitAnswer).toHaveBeenCalled();
  });

  it('should submit the answer when Enter is pressed with focus on the body', () => {
    spyOn(component, 'submitAnswer');
    const event = new KeyboardEvent('keydown', {key: 'Enter'});
    Object.defineProperty(event, 'target', {value: document.body});
    spyOn(event, 'preventDefault');

    component.handleEnterKey(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.submitAnswer).toHaveBeenCalled();
  });

  it('should not handle Enter pressed on an element outside the interaction', () => {
    spyOn(component, 'submitAnswer');
    const outsideButton = document.createElement('button');
    document.body.appendChild(outsideButton);
    const event = new KeyboardEvent('keydown', {key: 'Enter'});
    Object.defineProperty(event, 'target', {value: outsideButton});
    spyOn(event, 'preventDefault');

    component.handleEnterKey(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(component.submitAnswer).not.toHaveBeenCalled();
    outsideButton.remove();
  });

  it('should handle Enter dispatched inside the interaction via the document listener', () => {
    spyOn(component, 'submitAnswer');
    const innerButton = document.createElement('button');
    fixture.nativeElement.appendChild(innerButton);
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });

    innerButton.dispatchEvent(event);

    expect(event.defaultPrevented).toBeTrue();
    expect(component.submitAnswer).toHaveBeenCalled();
  });

  it('should not block Enter on a button outside the interaction via the document listener', () => {
    spyOn(component, 'submitAnswer');
    const outsideButton = document.createElement('button');
    document.body.appendChild(outsideButton);
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });

    outsideButton.dispatchEvent(event);

    expect(event.defaultPrevented).toBeFalse();
    expect(component.submitAnswer).not.toHaveBeenCalled();
    outsideButton.remove();
  });
  it('should keep option containers on the card direction and dir auto only on the choice text', () => {
    component.choicesWithValue =
      '[' +
      '{"html": "<p>خيار</p>", "contentId": "ca_choices_ar"},' +
      '{"html": "<p>English choice</p>", "contentId": "ca_choices_en"}' +
      ']';

    fixture.detectChanges();

    const containers = fixture.nativeElement.querySelectorAll(
      '.multiple-choice-option-container'
    );
    containers.forEach((container: Element) => {
      expect(container.hasAttribute('dir')).toBeFalse();
    });
    const choiceTexts = fixture.nativeElement.querySelectorAll(
      '.multiple-choice-content-container span[dir="auto"]'
    );
    expect(choiceTexts.length).toBe(2);

    // The option buttons inherit the card direction: they must compute
    // to ltr under an ltr parent and rtl under an rtl parent.
    const options = fixture.nativeElement.querySelectorAll(
      '.multiple-choice-option'
    );
    expect(options.length).toBe(2);
    const host = fixture.nativeElement as HTMLElement;
    host.setAttribute('dir', 'ltr');
    fixture.detectChanges();
    options.forEach((option: Element) => {
      expect(getComputedStyle(option).direction).toBe('ltr');
    });

    host.setAttribute('dir', 'rtl');
    fixture.detectChanges();
    options.forEach((option: Element) => {
      expect(getComputedStyle(option).direction).toBe('rtl');
    });
    host.removeAttribute('dir');
  });
});
