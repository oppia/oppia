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
 * @fileoverview Tests for ExplorationStatesService.
 */

import {ChangeListService} from './change-list.service';
import {fakeAsync, flushMicrotasks, TestBed} from '@angular/core/testing';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {PageContextService} from 'services/page-context.service';
import {ExplorationStatesService} from './exploration-states.service';
import {AnswerGroup} from 'domain/exploration/answer-group.model';
import {SubtitledHtml} from 'domain/exploration/subtitled-html.model';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {GenerateContentIdService} from 'services/generate-content-id.service';
import {ExplorationChangeEditStateProperty} from 'domain/exploration/exploration-draft.model';
import {State} from 'domain/state/state.model';
import {LEAVE_TRANSLATIONS_AS_IS} from 'components/forms/forms-templates/mark-translations-as-needing-update-modal.component';

class MockNgbModalRef {
  componentInstance = {
    deleteStateName: null,
  };
}

class MockNgbModal {
  open() {
    return {
      componentInstance: MockNgbModalRef,
      result: Promise.resolve('Hola'),
    };
  }
}

describe('ExplorationStatesService', () => {
  let ngbModal: NgbModal;
  let changeListService: ChangeListService;
  let pageContextService: PageContextService;
  let explorationStatesService: ExplorationStatesService;
  let answerGroup: AnswerGroup;
  let generateContentIdService: GenerateContentIdService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        ChangeListService,
        {
          provide: NgbModal,
          useClass: MockNgbModal,
        },
      ],
    });
  });

  beforeEach(() => {
    ngbModal = TestBed.inject(NgbModal);
    changeListService = TestBed.inject(ChangeListService);
    pageContextService = TestBed.inject(PageContextService);
    explorationStatesService = TestBed.inject(ExplorationStatesService);
    generateContentIdService = TestBed.inject(GenerateContentIdService);
    generateContentIdService.init(
      () => 0,
      () => {}
    );
  });

  beforeEach(() => {
    let EXP_ID = '7';
    spyOn(pageContextService, 'getExplorationId').and.returnValue(EXP_ID);

    answerGroup = AnswerGroup.createFromBackendDict(
      {
        rule_specs: [
          {
            rule_type: 'Contains',
            inputs: {
              x: {
                contentId: 'rule_input',
                normalizedStrSet: ['hola'],
              },
            },
          },
        ],
        outcome: {
          dest: 'Me Llamo',
          dest_if_really_stuck: null,
          feedback: {
            content_id: 'feedback_1',
            html: 'buen trabajo!',
          },
          labelled_as_correct: true,
          param_changes: [],
          refresher_exploration_id: null,
          missing_prerequisite_skill_id: null,
        },
        training_data: [],
        tagged_skill_misconception_id: null,
      },
      'TextInput'
    );

    explorationStatesService.init(
      {
        Hola: {
          content: {content_id: 'content', html: ''},
          param_changes: [],
          interaction: {
            confirmed_unclassified_answers: [],
            answer_groups: [answerGroup.toBackendDict()],
            customization_args: {
              placeholder: {
                value: {
                  content_id: 'ca_placeholder_0',
                  unicode_str: '',
                },
              },
              rows: {value: 1},
              catchMisspellings: {
                value: false,
              },
            },
            default_outcome: {
              dest: 'Me Llamo',
              dest_if_really_stuck: null,
              feedback: {
                content_id: 'feedback_1',
                html: 'buen trabajo!',
              },
              labelled_as_correct: true,
              param_changes: [],
              refresher_exploration_id: null,
              missing_prerequisite_skill_id: null,
            },
            hints: [],
            id: 'TextInput',
            solution: null,
          },
          linked_skill_id: null,
          solicit_answer_details: false,
          classifier_model_id: '0',
          card_is_checkpoint: false,
          inapplicable_skill_misconception_ids: [],
        },
      },
      false
    );
  });

  it('should check translations only for changed content when the flag is omitted', () => {
    explorationStatesService.contentChangesCanAffectTranslations = true;
    spyOn(changeListService, 'editStateProperty');
    spyOn(ngbModal, 'open').and.callThrough();
    const original = explorationStatesService.getStateContentMemento('Hola');

    explorationStatesService.saveStateContent('Hola', original);
    expect(ngbModal.open).not.toHaveBeenCalled();

    const edited = new SubtitledHtml('Edited content', 'content');
    explorationStatesService.saveStateContent('Hola', edited);
    expect(ngbModal.open).toHaveBeenCalledTimes(1);
    expect(explorationStatesService.initalContentsMapping.content).toEqual(
      edited
    );
  });

  it('should still review changed feedback separately from card content', async () => {
    explorationStatesService.contentChangesCanAffectTranslations = true;
    spyOn(changeListService, 'editStateProperty');
    const outcome =
      explorationStatesService.getInteractionDefaultOutcomeMemento('Hola');
    outcome.feedback.html = 'Updated feedback';
    const modal = {
      componentInstance: {contentId: '', contentValue: ''},
      result: Promise.resolve(LEAVE_TRANSLATIONS_AS_IS),
    };
    spyOn(ngbModal, 'open').and.returnValue(modal as NgbModalRef);

    explorationStatesService.saveInteractionDefaultOutcome('Hola', outcome);

    expect(
      await explorationStatesService.reviewDraftContentTranslations()
    ).toBeTrue();
    expect(modal.componentInstance.contentId).toBe('feedback_1');
    expect(modal.componentInstance.contentValue).toBe('Updated feedback');
  });

  describe('when reviewing content edits before saving the draft', () => {
    const reviewDraft = () =>
      explorationStatesService.reviewDraftContentTranslations();

    const contentEdit = (
      stateName: string,
      contentId: string,
      oldHtml: string,
      newHtml: string
    ): ExplorationChangeEditStateProperty => {
      return {
        cmd: 'edit_state_property',
        property_name: 'content',
        state_name: stateName,
        old_value: {content_id: contentId, html: oldHtml},
        new_value: {content_id: contentId, html: newHtml},
      };
    };

    const useDraftAppliedState = (stateName: string, html: string): void => {
      const state = State.createDefaultState(stateName, 'content', 'feedback');
      state.content.html = html;
      explorationStatesService.init({[stateName]: state.toBackendDict()}, true);
    };

    it('should review a renamed card after refresh using the first edit', async () => {
      useDraftAppliedState('Renamed', 'Draft text');
      spyOn(changeListService, 'getChangeList').and.returnValue([
        contentEdit('Hola', 'content', 'Saved text', 'Intermediate text'),
        {
          cmd: 'rename_state',
          old_state_name: 'Hola',
          new_state_name: 'Renamed',
        },
        contentEdit('Renamed', 'content', 'Intermediate text', 'Draft text'),
      ]);
      const modal = {
        componentInstance: {contentId: '', contentValue: ''},
        result: Promise.resolve(LEAVE_TRANSLATIONS_AS_IS),
      };
      const open = spyOn(ngbModal, 'open').and.returnValue(
        modal as NgbModalRef
      );

      expect(await reviewDraft()).toBeTrue();
      expect(open).toHaveBeenCalledTimes(1);
      expect(modal.componentInstance.contentId).toBe('content');
      expect(modal.componentInstance.contentValue).toBe('Draft text');
      expect(await reviewDraft()).toBeTrue();
      expect(open).toHaveBeenCalledTimes(1);

      useDraftAppliedState('Renamed', 'Draft text');
      expect(await reviewDraft()).toBeTrue();
      expect(open).toHaveBeenCalledTimes(2);
    });

    it('should skip added and deleted cards and content reverted to its saved value', async () => {
      const added = State.createDefaultState(
        'Added',
        'added',
        'added_feedback'
      );
      added.content.html = 'New card';
      const reverted = State.createDefaultState('Hola', 'content', 'feedback');
      reverted.content.html = 'Saved text';
      const untouched = State.createDefaultState(
        'Untouched',
        'untouched',
        'other_feedback'
      );
      explorationStatesService.init(
        {
          Added: added.toBackendDict(),
          Hola: reverted.toBackendDict(),
          Untouched: untouched.toBackendDict(),
        },
        true
      );
      spyOn(changeListService, 'getChangeList').and.returnValue([
        contentEdit('Hola', 'content', 'Saved text', 'Draft text'),
        contentEdit('Hola', 'content', 'Draft text', 'Saved text'),
        contentEdit('Deleted', 'deleted', 'Old text', 'Deleted edit'),
        {cmd: 'delete_state', state_name: 'Deleted'},
        {
          cmd: 'add_state',
          state_name: 'Added',
          content_id_for_state_content: 'added',
          content_id_for_default_outcome: 'added_feedback',
        },
        contentEdit('Added', 'added', '', 'New card'),
      ]);
      const open = spyOn(ngbModal, 'open');

      expect(await reviewDraft()).toBeTrue();
      expect(open).not.toHaveBeenCalled();
    });

    it('should wait for Leave as is from Save Content and review a later edit', async () => {
      useDraftAppliedState('Hola', 'Saved text');
      const edit = contentEdit('Hola', 'content', 'Saved text', 'Draft text');
      const getChanges = spyOn(
        changeListService,
        'getChangeList'
      ).and.returnValue([edit]);
      spyOn(changeListService, 'editStateProperty');
      const open = spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {},
        result: Promise.resolve(LEAVE_TRANSLATIONS_AS_IS),
      } as NgbModalRef);
      explorationStatesService.saveStateContent(
        'Hola',
        new SubtitledHtml('Draft text', 'content')
      );

      expect(await reviewDraft()).toBeTrue();
      expect(open).toHaveBeenCalledTimes(1);

      const laterEdit = contentEdit(
        'Hola',
        'content',
        'Draft text',
        'Later edit'
      );
      getChanges.and.returnValue([edit, laterEdit]);
      explorationStatesService.saveStateContent(
        'Hola',
        new SubtitledHtml('Later edit', 'content'),
        false
      );

      expect(await reviewDraft()).toBeTrue();
      expect(open).toHaveBeenCalledTimes(2);
    });

    it('should stop the draft save if the pending Save Content review is dismissed', async () => {
      useDraftAppliedState('Hola', 'Saved text');
      spyOn(changeListService, 'editStateProperty');
      const getChanges = spyOn(changeListService, 'getChangeList');
      const open = spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {},
        result: Promise.reject('Escape'),
      } as NgbModalRef);
      explorationStatesService.saveStateContent(
        'Hola',
        new SubtitledHtml('Draft text', 'content')
      );

      expect(await reviewDraft()).toBeFalse();
      expect(getChanges).not.toHaveBeenCalled();

      getChanges.and.returnValue([
        contentEdit('Hola', 'content', 'Saved text', 'Draft text'),
      ]);
      open.and.returnValue({
        componentInstance: {},
        result: Promise.resolve(),
      } as NgbModalRef);
      expect(await reviewDraft()).toBeTrue();
      expect(open).toHaveBeenCalledTimes(2);
    });

    it('should count translation actions only after the latest edit and stop on dismissal', async () => {
      useDraftAppliedState('Hola', 'Draft text');
      const edit = contentEdit('Hola', 'content', 'Saved text', 'Draft text');
      const getChanges = spyOn(
        changeListService,
        'getChangeList'
      ).and.returnValue([
        edit,
        {cmd: 'mark_translations_needs_update', content_id: 'content'},
      ]);
      const open = spyOn(ngbModal, 'open');

      expect(await reviewDraft()).toBeTrue();
      expect(open).not.toHaveBeenCalled();

      getChanges.and.returnValue([]);
      expect(await reviewDraft()).toBeTrue();
      expect(open).not.toHaveBeenCalled();

      getChanges.and.returnValue([
        {cmd: 'remove_translations', content_id: 'content'},
        edit,
      ]);
      open.and.returnValue({
        componentInstance: {},
        result: Promise.reject('Escape'),
      } as NgbModalRef);
      expect(await reviewDraft()).toBeFalse();
      expect(open).toHaveBeenCalledTimes(1);

      open.and.returnValue({
        componentInstance: {},
        result: Promise.resolve(),
      } as NgbModalRef);
      expect(await reviewDraft()).toBeTrue();
      expect(open).toHaveBeenCalledTimes(2);
    });
  });

  describe('Callback Registration', () => {
    describe('.registerOnStateAddedCallback', () => {
      it('should callback when a new state is added', fakeAsync(() => {
        spyOn(ngbModal, 'open').and.callFake(() => {
          return {
            componentInstance: NgbModalRef,
            result: Promise.resolve(),
          } as NgbModalRef;
        });
        let spy = jasmine.createSpy('callback');
        spyOn(changeListService, 'addState');

        explorationStatesService.registerOnStateAddedCallback(spy);
        explorationStatesService.addState('Me Llamo', () => {});

        expect(spy).toHaveBeenCalledWith('Me Llamo');
      }));
    });

    describe('.registerOnStateDeletedCallback', () => {
      it('should callback when a state is deleted', fakeAsync(() => {
        spyOn(ngbModal, 'open').and.callFake(() => {
          return {
            componentInstance: MockNgbModalRef,
            result: Promise.resolve('Hola'),
          } as NgbModalRef;
        });
        spyOn(changeListService, 'deleteState');

        let spy = jasmine.createSpy('callback');
        explorationStatesService.registerOnStateDeletedCallback(spy);
        explorationStatesService.deleteState('Hola');
        flushMicrotasks();

        expect(spy).toHaveBeenCalledWith('Hola');
        flushMicrotasks();
      }));
    });

    describe('.registerOnStateRenamedCallback', () => {
      it('should callback when a state is renamed', () => {
        let spy = jasmine.createSpy('callback');
        spyOn(changeListService, 'renameState');

        explorationStatesService.registerOnStateRenamedCallback(spy);
        explorationStatesService.renameState('Hola', 'Bonjour');

        expect(spy).toHaveBeenCalledWith('Hola', 'Bonjour');
      });
    });

    describe('.registerOnStateInteractionSaved', () => {
      it('should callback when answer groups of a state are saved', () => {
        let spy = jasmine.createSpy('callback');
        spyOn(changeListService, 'editStateProperty');

        explorationStatesService.registerOnStateInteractionSavedCallback(spy);
        explorationStatesService.saveInteractionAnswerGroups('Hola', [
          answerGroup,
        ]);

        expect(spy).toHaveBeenCalledWith(
          explorationStatesService.getState('Hola')
        );
      });
    });
  });

  it('should save the solicitAnswerDetails correctly', () => {
    expect(
      explorationStatesService.getSolicitAnswerDetailsMemento('Hola')
    ).toEqual(false);
    const changeListSpy = spyOn(changeListService, 'editStateProperty');
    explorationStatesService.saveSolicitAnswerDetails('Hola', true);
    expect(changeListSpy).toHaveBeenCalledWith(
      'Hola',
      'solicit_answer_details',
      true,
      false
    );
    expect(
      explorationStatesService.getSolicitAnswerDetailsMemento('Hola')
    ).toBe(true);
  });

  describe('.getAllNonEmptyContentIdsByStateName', () => {
    it('should exclude content ids whose html is empty', () => {
      // In the Hola state, "content" has html '' (empty) while
      // "feedback_1" has non-empty html, so only "content" should
      // be dropped by the non-empty variant.
      const allContentIds =
        explorationStatesService.getAllContentIdsByStateName('Hola');
      const nonEmptyContentIds =
        explorationStatesService.getAllNonEmptyContentIdsByStateName('Hola');

      // The existing method still includes the empty "content" field.
      expect(allContentIds).toContain('content');

      // The new method drops the empty "content" field...
      expect(nonEmptyContentIds).not.toContain('content');
      // ...but keeps the non-empty "feedback_1" field.
      expect(nonEmptyContentIds).toContain('feedback_1');
    });
  });
});
