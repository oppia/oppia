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
 * @fileoverview Tests for Change List Service.
 */

import {
  waitForAsync,
  fakeAsync,
  flush,
  tick,
  TestBed,
} from '@angular/core/testing';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {ChangeListService} from './change-list.service';
import {ExplorationChange} from 'domain/exploration/exploration-draft.model';
import {LoaderService} from 'services/loader.service';
import {EventEmitter} from '@angular/core';
import {InternetConnectivityService} from 'services/internet-connectivity.service';
import {ExplorationDataService} from './exploration-data.service';
import {AutosaveInfoModalsService} from './autosave-info-modals.service';
import {AlertsService} from 'services/alerts.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {TranslatedContent} from 'domain/exploration/translated-content.model';
import {VoiceoverBackendDict} from 'domain/exploration/voiceover.model';

class MockWindowRef {
  _window = {
    location: {
      _pathname: '/learn/math',
      _href: '',
      get href() {
        return this._href;
      },
      set href(val) {
        this._href = val;
      },
      get pathname() {
        return this._pathname;
      },
      set pathname(val) {
        this._pathname = val;
      },
      reload: () => {},
    },
    localStorage: {
      last_uploaded_audio_lang: 'en',
      removeItem: (name: string) => {},
    },
    navigator: {
      // Internet Connection.
      onLine: true,
    },
  };

  get nativeWindow() {
    return this._window;
  }
}

interface DraftSaveResponse {
  changes_are_mergeable: boolean;
  is_version_of_draft_valid: boolean;
}

interface HeldDraftSaves {
  savedChangeLists: ExplorationChange[][];
  succeed: (index: number) => void;
  fail: (index: number) => void;
}

class MockExplorationDataService1 {
  explorationId!: 0;
  autosaveChangeListAsync(
    changeList: ExplorationChange[],
    successCb: (response: DraftSaveResponse) => void,
    errorCb: () => void
  ) {
    successCb({
      changes_are_mergeable: true,
      is_version_of_draft_valid: false,
    });
  }

  saveDraftLocally(changeList: ExplorationChange[]): void {
    return;
  }

  discardDraftAsync() {
    return;
  }
}

class MockExplorationDataService2 {
  explorationId!: 0;
  autosaveChangeListAsync(
    changeList: ExplorationChange[],
    successCb: (response: DraftSaveResponse) => void,
    errorCb: () => void
  ) {
    successCb({
      changes_are_mergeable: false,
      is_version_of_draft_valid: false,
    });
  }

  saveDraftLocally(changeList: ExplorationChange[]): void {
    return;
  }

  discardDraftAsync() {
    return;
  }
}

class MockExplorationDataService3 {
  explorationId!: 0;
  autosaveChangeListAsync(
    changeList: string[],
    successCb: () => void,
    errorCb: () => void
  ) {
    errorCb();
  }

  saveDraftLocally(changeList: ExplorationChange[]): void {
    return;
  }

  discardDraftAsync() {
    return;
  }
}

class MockAutosaveInfoModalsService {
  isModalOpen() {
    return false;
  }

  showNonStrictValidationFailModal() {
    return;
  }
}

describe('Change List Service when changes are mergable', () => {
  let changeListService: ChangeListService;
  let alertsService: AlertsService;
  let mockWindowRef: MockWindowRef;
  let internetConnectivityService: InternetConnectivityService;
  let autosaveInfoModalsService: AutosaveInfoModalsService;

  let alertsSpy: jasmine.Spy;
  let mockExplorationDataService: MockExplorationDataService1;
  let mockEventEmitter = new EventEmitter();

  beforeEach(waitForAsync(() => {
    mockWindowRef = new MockWindowRef();
    mockExplorationDataService = new MockExplorationDataService1();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {
          provide: ExplorationDataService,
          useValue: mockExplorationDataService,
        },
        {
          provide: WindowRef,
          useValue: mockWindowRef,
        },
        {
          provide: LoaderService,
          useValue: {
            onLoadingMessageChange: mockEventEmitter,
          },
        },
      ],
    });
  }));

  beforeEach(() => {
    changeListService = TestBed.inject(ChangeListService);
    internetConnectivityService = TestBed.inject(InternetConnectivityService);
    autosaveInfoModalsService = TestBed.inject(AutosaveInfoModalsService);
    alertsService = TestBed.inject(AlertsService);

    spyOn(
      autosaveInfoModalsService,
      'showVersionMismatchModal'
    ).and.returnValue();
    spyOn(
      autosaveInfoModalsService,
      'showNonStrictValidationFailModal'
    ).and.returnValue();
    alertsSpy = spyOn(alertsService, 'addWarning').and.returnValue();
  });

  it('should set loading message when initialized', () => {
    mockEventEmitter.emit('loadingMessage');

    expect(changeListService.loadingMessage).toBe('loadingMessage');
  });

  it(
    'should save changes after deleting a state ' +
      "when calling 'deleteState'",
    fakeAsync(() => {
      changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
      changeListService.explorationChangeList.length = 0;
      let saveSpy = spyOn(
        changeListService.autosaveInProgressEventEmitter,
        'emit'
      ).and.callThrough();

      changeListService.deleteState('state');
      flush();

      expect(saveSpy).toHaveBeenCalled();
    })
  );

  it(
    'should save changes after adding a state ' + "when calling 'addState'",
    fakeAsync(() => {
      changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
      changeListService.explorationChangeList.length = 0;
      let saveSpy = spyOn(
        changeListService.autosaveInProgressEventEmitter,
        'emit'
      ).and.callThrough();

      changeListService.addState('state', 'content_1', 'dafault_outcome_4');
      flush();

      expect(saveSpy).toHaveBeenCalled();
    })
  );

  it('should add Written Translation', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    changeListService.addWrittenTranslation(
      'contentId',
      'dataFormat',
      'languageCode',
      'stateName',
      'translationHtml'
    );

    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    changeListService.addState('state', 'content_1', 'dafault_outcome_4');
    flush();

    expect(saveSpy).toHaveBeenCalled();
  }));

  it('should add change for markTranslationsAsNeedingUpdate', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    changeListService.markTranslationsAsNeedingUpdate('content_id_1');
    flush();
    expect(saveSpy).toHaveBeenCalled();
  }));

  it('should add change for markTranslationAsNeedingUpdateForLanguage', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    changeListService.markTranslationAsNeedingUpdateForLanguage(
      'content_id_1',
      'fr'
    );
    flush();
    expect(saveSpy).toHaveBeenCalled();
  }));

  it('should add change for removeTranslations', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    changeListService.removeTranslations('content_id_1');
    flush();
    expect(saveSpy).toHaveBeenCalled();
  }));

  it('should add change for edit translations', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    changeListService.editTranslation(
      'content_id_1',
      'en',
      new TranslatedContent('Translated content', 'unicode', false)
    );
    flush();
    expect(saveSpy).toHaveBeenCalled();
    expect(changeListService.explorationChangeList.length).toEqual(1);
  }));

  it('should get all translation changelist', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    changeListService.editTranslation(
      'content_id_1',
      'en',
      new TranslatedContent('Translated content', 'unicode', false)
    );
    changeListService.addState('state_2', 'content_id_2', 'content_id_default');
    changeListService.removeTranslations('content_id_3');
    changeListService.markTranslationsAsNeedingUpdate('content_id_4');
    flush();

    expect(changeListService.explorationChangeList.length).toEqual(4);
    const translationChangeList = changeListService.getTranslationChangeList();
    expect(translationChangeList.length).toEqual(3);
    expect(translationChangeList.map(change => change.cmd)).toEqual(
      jasmine.arrayWithExactContents([
        'remove_translations',
        'edit_translation',
        'mark_translations_needs_update',
      ])
    );
  }));

  it('should add change for edit voiceovers', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    let voiceover: VoiceoverBackendDict = {
      filename: 'b.mp3',
      file_size_bytes: 100000,
      needs_update: false,
      duration_secs: 12.0,
    };
    let voiceoverTypeToVoiceovers = {
      manual: voiceover,
    };

    changeListService.editVoiceovers(
      'content_id_1',
      'en-US',
      voiceoverTypeToVoiceovers
    );

    flush();
    expect(saveSpy).toHaveBeenCalled();
    expect(changeListService.explorationChangeList.length).toEqual(1);
  }));

  it('should get all voiceover changelist', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    let voiceover: VoiceoverBackendDict = {
      filename: 'b.mp3',
      file_size_bytes: 100000,
      needs_update: false,
      duration_secs: 12.0,
    };
    let voiceoverTypeToVoiceovers = {
      manual: voiceover,
    };

    changeListService.editVoiceovers(
      'content_id_1',
      'en-US',
      voiceoverTypeToVoiceovers
    );

    changeListService.addState('state_2', 'content_id_2', 'content_id_default');
    flush();

    expect(changeListService.explorationChangeList.length).toEqual(2);
    const voiceoverChangeList = changeListService.getVoiceoverChangeList();
    expect(voiceoverChangeList.length).toEqual(1);
    expect(voiceoverChangeList.map(change => change.cmd)).toEqual(
      jasmine.arrayWithExactContents(['update_voiceovers'])
    );
  }));

  it('should return true for only if only voiceover changes', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    let voiceover: VoiceoverBackendDict = {
      filename: 'b.mp3',
      file_size_bytes: 100000,
      needs_update: false,
      duration_secs: 12.0,
    };
    let voiceoverTypeToVoiceovers = {
      manual: voiceover,
    };

    changeListService.editVoiceovers(
      'content_id_1',
      'en-US',
      voiceoverTypeToVoiceovers
    );

    flush();

    expect(changeListService.isOnlyVoiceoverChangeListPresent()).toBe(true);
  }));

  it('should return false if non voiceover changes in the change list', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    changeListService.renameState('oldState', 'newState');
    flush();

    expect(changeListService.isOnlyVoiceoverChangeListPresent()).toBe(false);
    expect(saveSpy).toHaveBeenCalled();
  }));

  it('should correctly identify if change list affects automatic voiceovers', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    changeListService.editStateProperty(
      'state',
      'solution',
      'oldValue',
      'newValue'
    );
    flush();

    expect(saveSpy).toHaveBeenCalled();
    expect(changeListService.doesChangeListAffectAutoVoiceovers()).toBe(true);

    changeListService.explorationChangeList = [];

    let voiceover: VoiceoverBackendDict = {
      filename: 'b.mp3',
      file_size_bytes: 100000,
      needs_update: false,
      duration_secs: 12.0,
    };
    let voiceoverTypeToVoiceovers = {
      manual: voiceover,
    };

    changeListService.editVoiceovers(
      'content_id_1',
      'en-US',
      voiceoverTypeToVoiceovers
    );

    flush();
    expect(changeListService.doesChangeListAffectAutoVoiceovers()).toBe(false);
  }));

  it('should mark voiceovers as needing update', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    changeListService.markVoiceoversAsNeedingUpdate('content_id_1', 'en-US');
    flush();
    expect(saveSpy).toHaveBeenCalled();
    expect(changeListService.explorationChangeList.length).toEqual(1);
  }));

  it('should successfully remove voiceovers', fakeAsync(() => {
    changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
    changeListService.explorationChangeList.length = 0;
    changeListService.loadingMessage = '';
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();

    changeListService.removeVoiceovers('content_id_1', 'en-US');
    flush();
    expect(saveSpy).toHaveBeenCalled();
    expect(changeListService.explorationChangeList.length).toEqual(1);
  }));

  it('should map a state back to its name in the saved version', () => {
    const addState = (stateName: string) => ({
      cmd: 'add_state' as const,
      state_name: stateName,
      content_id_for_state_content: 'content_0',
      content_id_for_default_outcome: 'default_outcome_1',
    });
    const renameState = (oldStateName: string, newStateName: string) => ({
      cmd: 'rename_state' as const,
      old_state_name: oldStateName,
      new_state_name: newStateName,
    });
    const deleteState = (stateName: string) => ({
      cmd: 'delete_state' as const,
      state_name: stateName,
    });

    // With no unsaved changes, every state keeps its name.
    changeListService.explorationChangeList = [];
    expect(changeListService.getSavedStateName('Introduction')).toEqual(
      'Introduction'
    );

    // A renamed saved state, renamed more than once, and a new state that
    // was renamed after it was added.
    changeListService.explorationChangeList = [
      renameState('A', 'B'),
      addState('New'),
      renameState('B', 'C'),
      renameState('New', 'Newer'),
    ];
    expect(changeListService.getSavedStateName('C')).toEqual('A');
    expect(changeListService.getSavedStateName('Newer')).toBeNull();
    expect(changeListService.getSavedStateName('Unchanged')).toEqual(
      'Unchanged'
    );

    // A saved name that is reused for a new state in the same session.
    changeListService.explorationChangeList = [
      renameState('A', 'B'),
      addState('A'),
    ];
    expect(changeListService.getSavedStateName('A')).toBeNull();
    expect(changeListService.getSavedStateName('B')).toEqual('A');

    // A saved state that is deleted and replaced by a new state of the same
    // name.
    changeListService.explorationChangeList = [deleteState('A'), addState('A')];
    expect(changeListService.getSavedStateName('A')).toBeNull();

    // A saved state renamed to the name of a deleted saved state.
    changeListService.explorationChangeList = [
      deleteState('A'),
      renameState('B', 'A'),
    ];
    expect(changeListService.getSavedStateName('A')).toEqual('B');
  });

  const delayForAutosave = (): number =>
    changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC;

  const clearChanges = (): void => {
    changeListService.explorationChangeList = [];
    changeListService.temporaryListOfChanges = [];
  };

  const holdDraftSaves = (): HeldDraftSaves => {
    const savedChangeLists: ExplorationChange[][] = [];
    const successes: ((response: DraftSaveResponse) => void)[] = [];
    const errors: (() => void)[] = [];
    spyOn(mockExplorationDataService, 'autosaveChangeListAsync').and.callFake(
      (
        changeList: ExplorationChange[],
        successCallback: (response: DraftSaveResponse) => void,
        errorCallback: () => void
      ) => {
        savedChangeLists.push(changeList.map(change => ({...change})));
        successes.push(successCallback);
        errors.push(errorCallback);
      }
    );
    return {
      savedChangeLists,
      succeed: index => {
        successes[index]({
          changes_are_mergeable: true,
          is_version_of_draft_valid: true,
        });
      },
      fail: index => {
        errors[index]();
      },
    };
  };

  it('should collapse consecutive content edits in one session only', fakeAsync(() => {
    const drafts = holdDraftSaves();
    changeListService.editStateProperty('Card', 'content', 'first', 'start');
    tick(delayForAutosave());
    drafts.succeed(0);

    changeListService.editStateProperty('Card', 'content', 'second', 'first');
    expect(changeListService.collapseLastStateContentChange('Card', 0)).toBe(
      true
    );
    expect(changeListService.getChangeList()).toEqual([
      {
        cmd: 'edit_state_property',
        state_name: 'Card',
        property_name: 'content',
        old_value: 'start',
        new_value: 'second',
      },
    ]);
    tick(delayForAutosave());
    expect(drafts.savedChangeLists[1]).toEqual([
      {
        cmd: 'edit_state_property',
        state_name: 'Card',
        property_name: 'content',
        old_value: 'start',
        new_value: 'second',
      },
    ]);
    drafts.succeed(1);

    // Must not collapse across an unrelated change.
    changeListService.editExplorationProperty('title', 'New title', 'Title');
    changeListService.editStateProperty('Card', 'content', 'third', 'second');
    expect(changeListService.collapseLastStateContentChange('Card', 0)).toBe(
      false
    );
    expect(changeListService.getChangeList().length).toBe(3);

    // Must not collapse before fromIndex.
    changeListService.editStateProperty('Card', 'content', 'fourth', 'third');
    expect(changeListService.collapseLastStateContentChange('Card', 3)).toBe(
      false
    );
    expect(changeListService.getChangeList().length).toBe(4);

    tick(delayForAutosave());
    expect(drafts.savedChangeLists.length).toBe(3);
    expect(drafts.savedChangeLists[2]).toEqual(
      changeListService.getChangeList()
    );
    drafts.succeed(2);
  }));

  it('should keep the draft when the edit session is not only content autosaves', fakeAsync(() => {
    expect(changeListService.discardStateContentChanges('Card', 0, 0)).toBe(
      false
    );

    changeListService.editStateProperty('Card', 'content', 'edited', 'start');
    tick(delayForAutosave());
    spyOn(internetConnectivityService, 'isOnline').and.returnValue(false);
    changeListService.editStateProperty('Card', 'content', 'offline', 'edited');

    expect(changeListService.discardStateContentChanges('Card', 0, 1)).toBe(
      false
    );
    expect(changeListService.getChangeList().length).toBe(1);

    clearChanges();
    (internetConnectivityService.isOnline as jasmine.Spy).and.returnValue(true);
    changeListService.addState('New card', 'content_1', 'default_outcome_1');
    tick(delayForAutosave());

    expect(changeListService.discardStateContentChanges('Card', 0, 1)).toBe(
      false
    );

    clearChanges();
    changeListService.editStateProperty(
      'Card',
      'widget_id',
      'TextInput',
      'Continue'
    );
    tick(delayForAutosave());

    expect(changeListService.discardStateContentChanges('Card', 0, 1)).toBe(
      false
    );

    clearChanges();
    changeListService.editStateProperty('Other', 'content', 'edited', 'start');
    tick(delayForAutosave());

    expect(changeListService.discardStateContentChanges('Card', 0, 1)).toBe(
      false
    );

    clearChanges();
    changeListService.editStateProperty('Card', 'content', 'edited', 'start');
    tick(delayForAutosave());

    expect(changeListService.discardStateContentChanges('Card', 0, 2)).toBe(
      false
    );
    expect(changeListService.getChangeList().length).toBe(1);
  }));

  it('should drop content autosaves and save the shorter draft', fakeAsync(() => {
    const drafts = holdDraftSaves();
    changeListService.editExplorationProperty('title', 'New title', 'Title');
    tick(delayForAutosave());
    drafts.succeed(0);
    changeListService.editStateProperty('Card', 'content', 'edited', 'start');
    tick(100);

    expect(drafts.savedChangeLists.length).toBe(1);
    expect(changeListService.discardStateContentChanges('Card', 1, 1)).toBe(
      true
    );
    expect(changeListService.getChangeList()).toEqual([
      jasmine.objectContaining({
        cmd: 'edit_exploration_property',
        property_name: 'title',
      }),
    ]);
    expect(drafts.savedChangeLists[1]).toEqual(
      changeListService.getChangeList()
    );

    tick(delayForAutosave());

    expect(drafts.savedChangeLists.length).toBe(2);
  }));

  it('should save the shorter draft after the in-flight write finishes', fakeAsync(() => {
    const drafts = holdDraftSaves();
    changeListService.editStateProperty('Card', 'content', 'edited', 'start');
    tick(delayForAutosave());

    expect(changeListService.discardStateContentChanges('Card', 0, 1)).toBe(
      true
    );
    expect(changeListService.getChangeList()).toEqual([]);
    expect(drafts.savedChangeLists.length).toBe(1);

    drafts.succeed(0);

    expect(drafts.savedChangeLists[1]).toEqual([]);
  }));

  it('should serialize draft writes and send the latest list after the in-flight write finishes', fakeAsync(() => {
    const drafts = holdDraftSaves();
    const saveLocalSpy = spyOn(mockExplorationDataService, 'saveDraftLocally');
    changeListService.editStateProperty('Card', 'content', 'first', 'start');
    tick(delayForAutosave());
    changeListService.editStateProperty('Card', 'content', 'second', 'first');
    tick(delayForAutosave());

    // Only one draft write should be in flight at a time, and the deferred
    // edit must still be persisted locally before write A settles.
    expect(drafts.savedChangeLists.length).toBe(1);
    expect(saveLocalSpy).toHaveBeenCalledWith(
      changeListService.getChangeList()
    );

    expect(changeListService.discardStateContentChanges('Card', 0, 2)).toBe(
      true
    );
    expect(drafts.savedChangeLists.length).toBe(1);
    expect(saveLocalSpy).toHaveBeenCalledWith([]);

    drafts.succeed(0);

    expect(drafts.savedChangeLists.length).toBe(2);
    expect(drafts.savedChangeLists[1]).toEqual([]);
  }));

  it('should defer the Cancel rewrite while offline and send it on reconnect', fakeAsync(() => {
    const drafts = holdDraftSaves();
    const saveLocalSpy = spyOn(mockExplorationDataService, 'saveDraftLocally');
    changeListService.editStateProperty('Card', 'content', 'edited', 'start');
    tick(delayForAutosave());
    drafts.succeed(0);

    spyOn(internetConnectivityService, 'isOnline').and.returnValue(false);
    expect(changeListService.discardStateContentChanges('Card', 0, 1)).toBe(
      true
    );
    expect(drafts.savedChangeLists.length).toBe(1);
    expect(saveLocalSpy).toHaveBeenCalledTimes(1);
    expect(saveLocalSpy).toHaveBeenCalledWith([]);

    (internetConnectivityService.isOnline as jasmine.Spy).and.returnValue(true);
    internetConnectivityService.onInternetStateChange.emit(true);

    expect(drafts.savedChangeLists.length).toBe(2);
    expect(drafts.savedChangeLists[1]).toEqual([]);
  }));

  it('should not rewrite the draft if every change is discarded while waiting', fakeAsync(() => {
    const drafts = holdDraftSaves();
    const progressSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.callThrough();
    changeListService.editStateProperty('Card', 'content', 'edited', 'start');
    tick(delayForAutosave());
    changeListService.discardStateContentChanges('Card', 0, 1);
    changeListService.discardAllChanges();

    drafts.succeed(0);

    expect(drafts.savedChangeLists.length).toBe(1);
    expect(progressSpy).toHaveBeenCalledWith(false);
  }));

  it('should save the shorter draft when the in-flight write fails', fakeAsync(() => {
    const drafts = holdDraftSaves();
    changeListService.editStateProperty('Card', 'content', 'edited', 'start');
    tick(delayForAutosave());
    changeListService.discardStateContentChanges('Card', 0, 1);

    drafts.fail(0);

    expect(drafts.savedChangeLists[1]).toEqual([]);
  }));

  it(
    'should save changes after renaming a state ' +
      "when calling 'renameState'",
    fakeAsync(() => {
      changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
      changeListService.explorationChangeList.length = 0;
      let saveSpy = spyOn(
        changeListService.autosaveInProgressEventEmitter,
        'emit'
      ).and.callThrough();

      changeListService.renameState('oldState', 'newState');
      flush();

      expect(saveSpy).toHaveBeenCalled();
    })
  );

  it(
    'should save changes after editing exploration property ' +
      "when calling 'editExplorationProperty'",
    fakeAsync(() => {
      changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
      changeListService.explorationChangeList.length = 0;
      let saveSpy = spyOn(
        changeListService.autosaveInProgressEventEmitter,
        'emit'
      ).and.callThrough();

      changeListService.editExplorationProperty(
        'language_code',
        'oldValue',
        'newValue'
      );
      flush();

      expect(saveSpy).toHaveBeenCalled();
    })
  );

  it(
    'should save changes after editing state property ' +
      "when calling 'editExplorationProperty'",
    fakeAsync(() => {
      changeListService.changeListAddedTimeoutId = setTimeout(() => {}, 10);
      changeListService.explorationChangeList.length = 0;
      let saveSpy = spyOn(
        changeListService.autosaveInProgressEventEmitter,
        'emit'
      ).and.callThrough();

      changeListService.editStateProperty(
        'state',
        'solution',
        'oldValue',
        'newValue'
      );
      flush();

      expect(saveSpy).toHaveBeenCalled();
    })
  );

  it(
    'should not save changes after deleting a state ' +
      'if loading message is being shown',
    () => {
      changeListService.explorationChangeList.length = 0;
      let saveSpy = spyOn(
        changeListService.autosaveInProgressEventEmitter,
        'emit'
      ).and.callThrough();

      // Setting loading message.
      changeListService.loadingMessage = 'loadingMessage';
      changeListService.deleteState('state');

      expect(saveSpy).not.toHaveBeenCalled();
    }
  );

  it(
    'should not save changes after deleting a state ' +
      'if internet is offline',
    () => {
      changeListService.explorationChangeList.length = 0;
      let saveSpy = spyOn(
        changeListService.autosaveInProgressEventEmitter,
        'emit'
      ).and.callThrough();
      // Setting internet to offline.
      spyOn(internetConnectivityService, 'isOnline').and.returnValue(false);

      changeListService.deleteState('state');

      expect(saveSpy).not.toHaveBeenCalled();
    }
  );

  it('should discard all changes ' + "when calling 'discardAllChanges'", () => {
    let discardSpy = spyOn(
      mockExplorationDataService,
      'discardDraftAsync'
    ).and.callThrough();

    changeListService.discardAllChanges();

    expect(discardSpy).toHaveBeenCalled();
  });

  it(
    'should show alert message if we try to edit ' +
      'an exploration with invalid property',
    () => {
      changeListService.editExplorationProperty(
        'prop1',
        'oldValue',
        'newValue'
      );

      expect(alertsSpy).toHaveBeenCalledWith(
        'Invalid exploration property: prop1'
      );
    }
  );

  it(
    'should show alert message if we try to edit ' +
      'an state with invalid property',
    () => {
      changeListService.editStateProperty(
        'stateName',
        // This throws "Argument of type 'prop1' is not assignable to parameter
        // of type 'StatePropertyNames'.". We need to suppress this error because
        // we want to test passing wrong values.
        // @ts-expect-error
        'prop1',
        'oldValue',
        'newValue'
      );

      expect(alertsSpy).toHaveBeenCalledWith('Invalid state property: prop1');
    }
  );

  it(
    'should check whether exploration locked for editing ' +
      "when calling 'isExplorationLockedForEditing'",
    () => {
      changeListService.explorationChangeList.length = 2;
      expect(changeListService.isExplorationLockedForEditing()).toBe(true);

      changeListService.explorationChangeList.length = 0;
      expect(changeListService.isExplorationLockedForEditing()).toBe(false);
    }
  );
});

describe('Change List Service when changes are not mergable', () => {
  let changeListService: ChangeListService;
  let alertsService: AlertsService;
  let mockWindowRef: MockWindowRef;
  let autosaveInfoModalsService: AutosaveInfoModalsService;

  let alertsSpy: jasmine.Spy;
  let mockExplorationDataService: MockExplorationDataService1;

  beforeEach(waitForAsync(() => {
    mockWindowRef = new MockWindowRef();
    mockExplorationDataService = new MockExplorationDataService2();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {
          provide: ExplorationDataService,
          useValue: mockExplorationDataService,
        },
        {
          provide: WindowRef,
          useValue: mockWindowRef,
        },
      ],
    });
  }));

  beforeEach(() => {
    changeListService = TestBed.inject(ChangeListService);
    autosaveInfoModalsService = TestBed.inject(AutosaveInfoModalsService);
    alertsService = TestBed.inject(AlertsService);

    spyOn(
      autosaveInfoModalsService,
      'showVersionMismatchModal'
    ).and.returnValue();
    spyOn(
      autosaveInfoModalsService,
      'showNonStrictValidationFailModal'
    ).and.returnValue();
    alertsSpy = spyOn(alertsService, 'addWarning').and.returnValue();
  });

  it("should undo and save changes when calling 'undoLastChange'", () => {
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.returnValue();
    changeListService.explorationChangeList.length = 2;

    changeListService.undoLastChange();

    expect(saveSpy).toHaveBeenCalled();
  });

  it('should not undo changes when there are no changes', () => {
    changeListService.explorationChangeList.length = 0;

    changeListService.undoLastChange();

    expect(alertsSpy).toHaveBeenCalledWith('There are no changes to undo.');
  });
});

describe('Change List Service when internet is available', () => {
  let changeListService: ChangeListService;
  let alertsService: AlertsService;
  let mockWindowRef: MockWindowRef;
  let onInternetStateChangeEventEmitter = new EventEmitter();

  let alertsSpy: jasmine.Spy;
  let mockExplorationDataService: MockExplorationDataService3;
  let mockAutosaveInfoModalsService: MockAutosaveInfoModalsService;

  beforeEach(waitForAsync(() => {
    mockWindowRef = new MockWindowRef();
    mockExplorationDataService = new MockExplorationDataService3();
    mockAutosaveInfoModalsService = new MockAutosaveInfoModalsService();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        {
          provide: ExplorationDataService,
          useValue: mockExplorationDataService,
        },
        {
          provide: WindowRef,
          useValue: mockWindowRef,
        },
        {
          provide: AutosaveInfoModalsService,
          useValue: mockAutosaveInfoModalsService,
        },
        {
          provide: InternetConnectivityService,
          useValue: {
            onInternetStateChange: onInternetStateChangeEventEmitter,
            isOnline() {
              return true;
            },
          },
        },
      ],
    });
  }));

  beforeEach(() => {
    changeListService = TestBed.inject(ChangeListService);
    alertsService = TestBed.inject(AlertsService);
    alertsSpy = spyOn(alertsService, 'addWarning').and.returnValue();
  });

  it("should undo and save changes when calling 'undoLastChange'", () => {
    let saveSpy = spyOn(
      changeListService.autosaveInProgressEventEmitter,
      'emit'
    ).and.returnValue();
    changeListService.temporaryListOfChanges = [
      {
        cmd: 'add_state',
        state_name: 'stateName',
        content_id_for_state_content: 'content_0',
        content_id_for_default_outcome: 'default_outcome_1',
      },
    ];
    changeListService.explorationChangeList.length = 2;

    onInternetStateChangeEventEmitter.emit(true);
    changeListService.undoLastChange();

    expect(saveSpy).toHaveBeenCalled();
  });

  it('should not undo changes when there are no changes', () => {
    changeListService.temporaryListOfChanges = [
      {
        cmd: 'add_state',
        state_name: 'stateName',
        content_id_for_state_content: 'content_0',
        content_id_for_default_outcome: 'default_outcome_1',
      },
    ];

    changeListService.undoLastChange();

    expect(alertsSpy).toHaveBeenCalledWith('There are no changes to undo.');
  });
});
