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
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {GenerateContentIdService} from 'services/generate-content-id.service';
import {EntityTranslationsService} from 'services/entity-translations.services';
import {InternetConnectivityService} from 'services/internet-connectivity.service';
import {EntityVoiceoversService} from 'services/entity-voiceovers.services';
import {EntityTranslation} from 'domain/translation/entity-translation.model';
import {EntityVoiceovers} from 'domain/voiceover/entity-voiceovers.model';
import {Voiceover} from 'domain/exploration/voiceover.model';
import {VoiceoverBackendApiService} from 'domain/voiceover/voiceover-backend-api.service';
import {SubtitledHtml} from 'domain/exploration/subtitled-html.model';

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

  describe('when the content of an exploration in a story is edited', () => {
    let entityTranslationsService: EntityTranslationsService;
    let entityVoiceoversService: EntityVoiceoversService;
    let openSpy: jasmine.Spy;
    let componentInstance: {translationsAreAlreadyStale?: boolean};

    const setTranslation = (needsUpdate: boolean) => {
      entityTranslationsService.languageCodeToLatestEntityTranslations = {
        fr: EntityTranslation.createFromBackendDict({
          entity_id: '7',
          entity_type: 'exploration',
          entity_version: 1,
          language_code: 'fr',
          translations: {
            content: {
              content_value: '<p>fr content</p>',
              content_format: 'html',
              needs_update: needsUpdate,
            },
          },
        }),
      };
    };
    const setVoiceovers = (
      voiceovers: {manual?: boolean; auto?: boolean},
      languageAccentCode: string = 'en-US'
    ) => {
      const mapping: Record<string, object> = {};
      for (const type of ['manual', 'auto'] as const) {
        if (voiceovers[type] !== undefined) {
          mapping[type] = {
            filename: type + '.mp3',
            file_size_bytes: 1000,
            needs_update: voiceovers[type],
            duration_secs: 1,
          };
        }
      }
      entityVoiceoversService.allLanguagesEntityVoiceovers = [
        EntityVoiceovers.createFromBackendDict({
          entity_id: '7',
          entity_type: 'exploration',
          entity_version: 1,
          language_accent_code: languageAccentCode,
          voiceovers_mapping: {content: mapping} as never,
          automated_voiceovers_audio_offsets_msecs: {},
        }),
      ];
    };
    const editContent = (html: string) =>
      explorationStatesService.saveStateContent(
        'Hola',
        SubtitledHtml.createDefault(html, 'content')
      );

    beforeEach(() => {
      entityTranslationsService = TestBed.inject(EntityTranslationsService);
      entityVoiceoversService = TestBed.inject(EntityVoiceoversService);
      explorationStatesService.contentChangesCanAffectTranslations = true;
      componentInstance = {};
      openSpy = spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: componentInstance,
        result: Promise.resolve(),
      } as unknown as NgbModalRef);
      entityTranslationsService.allLatestTranslationsAreLoaded = true;
      entityVoiceoversService.allLanguagesVoiceoversAreLoaded = true;
    });

    it('should show every option while the translations are loading', () => {
      entityTranslationsService.allLatestTranslationsAreLoaded = false;

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
    });

    it('should show every option while the voiceovers are loading', () => {
      entityVoiceoversService.allLanguagesVoiceoversAreLoaded = false;

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
    });

    it('should show every option if a voiceover is in the unsaved changes', () => {
      changeListService.editVoiceovers('content', 'en-US', {
        manual: {
          filename: 'draft.mp3',
          file_size_bytes: 1000,
          needs_update: false,
          duration_secs: 1,
        },
      });

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
    });

    it('should show every option if a voiceover was added offline', () => {
      spyOn(
        TestBed.inject(InternetConnectivityService),
        'isOnline'
      ).and.returnValue(false);
      changeListService.editVoiceovers('content', 'en-US', {
        manual: {
          filename: 'offline.mp3',
          file_size_bytes: 1000,
          needs_update: false,
          duration_secs: 1,
        },
      });
      expect(changeListService.getVoiceoverChangeList()).toEqual([]);

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
    });

    it('should not ask anything if there are no translations or voiceovers', () => {
      editContent('<p>Edited</p>');
      editContent('<p>Edited again</p>');

      expect(openSpy).not.toHaveBeenCalled();
    });

    it('should show every option if a translation is up to date', () => {
      setTranslation(false);

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
    });

    it('should ask if there is audio in a language other than the one loaded for the translation tab', () => {
      // The translation tab has loaded French, which has no audio.
      entityVoiceoversService.languageAccentCodeToEntityVoiceovers = {};
      setVoiceovers({manual: false}, 'hi-IN');

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
    });

    it('should show every option if a manual voiceover is up to date', () => {
      setTranslation(true);
      setVoiceovers({manual: false});

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
    });

    it('should show every option if there are only automatic voiceovers', () => {
      setVoiceovers({auto: false});

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
    });

    it('should show every option if an automatic voiceover is up to date', () => {
      setTranslation(true);
      setVoiceovers({manual: true, auto: false});

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
    });

    it('should say the translations are already stale if they all are', () => {
      setTranslation(true);
      setVoiceovers({manual: true, auto: true});

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeTrue();
    });

    it('should show every option after a stale automatic voiceover is regenerated', () => {
      setVoiceovers({auto: true});
      entityVoiceoversService.updateAutomaticVoiceoverInAllLanguages(
        'en-US',
        'content',
        new Voiceover('regenerated.mp3', 1000, false, 1)
      );

      editContent('<p>Edited</p>');

      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
    });

    it('should not ask anything if the voiceovers were removed while they were loading', fakeAsync(() => {
      const voiceoverBackendApiService = TestBed.inject(
        VoiceoverBackendApiService
      );
      setVoiceovers({manual: false});
      const fetchedVoiceovers =
        entityVoiceoversService.allLanguagesEntityVoiceovers;
      entityVoiceoversService.allLanguagesEntityVoiceovers = [];
      spyOn(
        voiceoverBackendApiService,
        'fetchVoiceoverAdminDataAsync'
      ).and.resolveTo({
        languageAccentMasterList: {},
        languageCodesMapping: {en: {'en-US': false}},
        autoGeneratableLanguageAccentCodes: [],
      });
      spyOn(
        voiceoverBackendApiService,
        'fetchEntityVoiceoversByLanguageCodeAsync'
      ).and.resolveTo(fetchedVoiceovers);
      spyOn(changeListService, 'removeTranslations');
      spyOn(changeListService, 'removeVoiceovers');
      spyOn(changeListService, 'editStateProperty');

      entityVoiceoversService.fetchVoiceoversInAllLanguagesAsync();
      explorationStatesService.removeTranslationAndVoiceover('content');
      flushMicrotasks();
      expect(
        entityVoiceoversService.allLanguagesVoiceoversAreLoaded
      ).toBeTrue();
      editContent('<p>Edited</p>');

      expect(openSpy).not.toHaveBeenCalled();
    }));

    it('should know the translations are stale after "Mark as stale"', () => {
      setTranslation(false);
      setVoiceovers({manual: false});
      spyOn(changeListService, 'markTranslationsAsNeedingUpdate');
      spyOn(changeListService, 'markVoiceoversAsNeedingUpdate');

      editContent('<p>Edited</p>');
      expect(componentInstance.translationsAreAlreadyStale).toBeFalse();
      explorationStatesService.markTranslationAndVoiceoverNeedsUpdate(
        'content'
      );
      editContent('<p>Edited again</p>');

      expect(openSpy).toHaveBeenCalledTimes(2);
      expect(componentInstance.translationsAreAlreadyStale).toBeTrue();
      expect(
        changeListService.markTranslationsAsNeedingUpdate
      ).toHaveBeenCalledWith('content');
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
