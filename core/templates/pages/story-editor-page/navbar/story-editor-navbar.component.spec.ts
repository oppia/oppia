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
 * @fileoverview Unit tests for the story editor navbar component.
 */

import {Story, StoryBackendDict} from 'domain/story/story.model';
import {StoryNode} from 'domain/story/story-node.model';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing';
import {UndoRedoService} from 'domain/editor/undo_redo/undo-redo.service';
import {StoryEditorStateService} from '../services/story-editor-state.service';
import {StoryEditorNavbarComponent} from './story-editor-navbar.component';
import {StoryEditorUnpublishModalComponent} from '../modal-templates/story-editor-unpublish-modal.component';
import {
  EditableStoryBackendApiService,
  StoryPublicationAction,
} from 'domain/story/editable-story-backend-api.service';
import {AlertsService} from 'services/alerts.service';
import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {StoryEditorNavigationService} from '../services/story-editor-navigation.service';
import {NgbModal, NgbModalRef, NgbModule} from '@ng-bootstrap/ng-bootstrap';
import {PlatformFeatureService} from '../../../services/platform-feature.service';
import {StoryUpdateService} from 'domain/story/story-update.service';

class MockNgbModalRef {
  componentInstance!: {
    bindedMessage: null;
  };
}

class MockPlatformFeatureService {
  status = {
    SerialChapterLaunchCurriculumAdminView: {
      isEnabled: false,
    },
  };
}

describe('Story editor navbar component', () => {
  let component: StoryEditorNavbarComponent;
  let fixture: ComponentFixture<StoryEditorNavbarComponent>;
  let story: Story;
  let alertsService: AlertsService;
  let storyEditorStateService: StoryEditorStateService;
  let storyEditorNavigationService: StoryEditorNavigationService;
  let storyUpdateService: StoryUpdateService;
  let undoRedoService: UndoRedoService;
  let editableStoryBackendApiService: EditableStoryBackendApiService;
  let ngbModal: NgbModal;
  let mockPlatformFeatureService = new MockPlatformFeatureService();
  let storyBackendDict: StoryBackendDict;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, NgbModule],
      declarations: [
        StoryEditorNavbarComponent,
        StoryEditorUnpublishModalComponent,
      ],
      providers: [
        StoryEditorStateService,
        StoryEditorNavigationService,
        StoryUpdateService,
        UndoRedoService,
        EditableStoryBackendApiService,
        AlertsService,
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(StoryEditorNavbarComponent);
    component = fixture.componentInstance;
    alertsService = TestBed.inject(AlertsService);
    undoRedoService = TestBed.inject(UndoRedoService);
    storyEditorStateService = TestBed.inject(StoryEditorStateService);
    storyEditorNavigationService = TestBed.inject(StoryEditorNavigationService);
    storyUpdateService = TestBed.inject(StoryUpdateService);
    undoRedoService = TestBed.inject(UndoRedoService);
    ngbModal = TestBed.inject(NgbModal);
    editableStoryBackendApiService = TestBed.inject(
      EditableStoryBackendApiService
    );
    storyBackendDict = {
      id: 'storyId_0',
      title: 'Story title',
      description: 'Story Description',
      notes: '<p>Notes/p>',
      story_contents: {
        initial_node_id: 'node_1',
        next_node_id: 'node_3',
        nodes: [
          {
            title: 'title_1',
            description: 'description_1',
            id: 'node_1',
            prerequisite_skill_ids: [],
            acquired_skill_ids: [],
            destination_node_ids: [],
            outline: 'Outline',
            exploration_id: 'exp_1',
            outline_is_finalized: false,
            thumbnail_filename: 'img.png',
            thumbnail_bg_color: '#a33f40',
            status: 'Published',
            planned_publication_date_msecs: 100,
            last_modified_msecs: 100,
            first_publication_date_msecs: 100,
            unpublishing_reason: null,
          },
          {
            title: 'title_2',
            description: 'description_2',
            id: 'node_2',
            prerequisite_skill_ids: [],
            acquired_skill_ids: [],
            destination_node_ids: [],
            outline: 'Outline',
            exploration_id: 'exp_2',
            outline_is_finalized: false,
            thumbnail_filename: 'img2.png',
            thumbnail_bg_color: '#a33f40',
            status: 'Ready To Publish',
            planned_publication_date_msecs: 100,
            last_modified_msecs: 100,
            first_publication_date_msecs: 100,
            unpublishing_reason: null,
          },
        ],
      },
      language_code: 'en',
      meta_tag_content: 'meta',
      url_fragment: 'url',
      version: 1,
      corresponding_topic_id: 'topic_id',
      thumbnail_bg_color: 'red',
      thumbnail_filename: 'image',
    };

    spyOn(storyEditorStateService, 'getSkillSummaries').and.returnValue([
      {
        id: 'abc',
        description: 'description',
        language_code: 'en',
        version: 1,
        misconception_count: 1,
        skill_model_created_on: 1,
        skill_model_last_updated: 1,
      },
    ]);

    spyOn(storyEditorStateService, 'getClassroomUrlFragment').and.returnValue(
      'math'
    );
    spyOn(storyEditorStateService, 'getTopicUrlFragment').and.returnValue(
      'fractions'
    );
    spyOn(storyEditorStateService, 'getTopicName').and.returnValue('addition');
    spyOn(
      editableStoryBackendApiService,
      'changeStoryPublicationStatusAsync'
    ).and.returnValue(Promise.resolve());
    spyOn(
      editableStoryBackendApiService,
      'validateExplorationsAsync'
    ).and.returnValue(Promise.resolve([]));
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should get status of Serial Chapter Launch Feature flag', () => {
    expect(component.isSerialChapterFeatureFlagEnabled()).toBe(false);

    mockPlatformFeatureService.status.SerialChapterLaunchCurriculumAdminView.isEnabled =
      true;
    expect(component.isSerialChapterFeatureFlagEnabled()).toBe(true);
  });

  it('should get if chapter is publishable', () => {
    spyOn(storyEditorStateService, 'isCurrentNodePublishable').and.returnValue(
      true
    );
    expect(component.isChapterPublishable()).toBe(true);

    storyEditorStateService.isCurrentNodePublishable = jasmine
      .createSpy()
      .and.returnValue(false);
    expect(component.isChapterPublishable()).toBe(false);
  });

  it('should get if publish button is disabled', () => {
    spyOn(
      storyEditorStateService,
      'getNewChapterPublicationIsDisabled'
    ).and.returnValue(true);
    expect(component.isPublishButtonDisabled()).toBe(true);

    storyEditorStateService.getNewChapterPublicationIsDisabled = jasmine
      .createSpy()
      .and.returnValue(false);
    expect(component.isPublishButtonDisabled()).toBe(false);
  });

  it('should get if chapters are being published', () => {
    spyOn(storyEditorStateService, 'areChaptersBeingPublished').and.returnValue(
      true
    );
    expect(component.areChaptersBeingPublished()).toBe(true);

    storyEditorStateService.areChaptersBeingPublished = jasmine
      .createSpy()
      .and.returnValue(false);
    expect(component.areChaptersBeingPublished()).toBe(false);
  });

  it('should get if chapter status is being changed', () => {
    spyOn(storyEditorStateService, 'isChangingChapterStatus').and.returnValue(
      true
    );
    expect(component.isChapterStatusBeingChanged()).toBe(true);

    storyEditorStateService.isChangingChapterStatus = jasmine
      .createSpy()
      .and.returnValue(false);
    expect(component.isChapterStatusBeingChanged()).toBe(false);
  });

  describe('on initialization ', () => {
    it(
      'should show validation error when story ' + 'title name is empty',
      () => {
        // Setting story title to be empty.
        storyBackendDict.title = '';
        story = Story.createFromBackendDict(storyBackendDict);
        let mockStoryInitializedEventEmitter = new EventEmitter();

        spyOnProperty(
          storyEditorStateService,
          'onStoryInitialized'
        ).and.returnValue(mockStoryInitializedEventEmitter);
        spyOn(storyEditorStateService, 'getStory').and.returnValue(story);

        component.ngOnInit();
        fixture.detectChanges();

        expect(component.validationIssues.length).toBe(0);

        mockStoryInitializedEventEmitter.emit();
        fixture.detectChanges();

        expect(component.validationIssues).toContain(
          'Story title should not be empty'
        );
      }
    );

    it('should show validation error when url ' + 'fragment is empty', () => {
      // Setting url fragment to be empty.
      storyBackendDict.url_fragment = '';
      story = Story.createFromBackendDict(storyBackendDict);
      let mockStoryInitializedEventEmitter = new EventEmitter();

      spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
      spyOnProperty(
        storyEditorStateService,
        'onStoryInitialized'
      ).and.returnValue(mockStoryInitializedEventEmitter);

      component.ngOnInit();
      fixture.detectChanges();

      expect(component.validationIssues.length).toBe(0);

      mockStoryInitializedEventEmitter.emit();
      fixture.detectChanges();

      expect(component.validationIssues).toContain(
        'Url Fragment should not be empty.'
      );
    });

    it(
      'should show validation error when we ' +
        'try to add url fragment if it already exists',
      () => {
        story = Story.createFromBackendDict(storyBackendDict);
        let mockStoryReinitializedEventEmitter = new EventEmitter();

        spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
        spyOnProperty(
          storyEditorStateService,
          'onStoryInitialized'
        ).and.returnValue(mockStoryReinitializedEventEmitter);
        spyOn(
          storyEditorStateService,
          'getStoryWithUrlFragmentExists'
        ).and.returnValue(true);

        component.ngOnInit();
        fixture.detectChanges();

        expect(component.validationIssues.length).toBe(0);

        mockStoryReinitializedEventEmitter.emit();
        fixture.detectChanges();

        expect(component.validationIssues).toContain(
          'Story URL fragment already exists.'
        );
      }
    );

    it(
      'should show validation error when chapters in story ' +
        'does not have any linked exploration',
      fakeAsync(() => {
        // Setting exploration ID to be empty.
        storyBackendDict.story_contents.nodes[0].exploration_id = null;
        story = Story.createFromBackendDict(storyBackendDict);
        let mockStoryReinitializedEventEmitter = new EventEmitter();

        spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
        spyOnProperty(
          storyEditorStateService,
          'onStoryInitialized'
        ).and.returnValue(mockStoryReinitializedEventEmitter);
        spyOn(
          storyEditorStateService,
          'getStoryWithUrlFragmentExists'
        ).and.returnValue(true);

        component.ngOnInit();
        fixture.detectChanges();

        expect(component.explorationValidationIssues.length).toBe(0);

        mockStoryReinitializedEventEmitter.emit();
        tick();
        fixture.detectChanges();

        expect(component.explorationValidationIssues).toContain(
          "Some chapters don't have exploration IDs provided."
        );
      })
    );

    it(
      'should validate story without any validation errors ' +
        'on initialization',
      () => {
        story = Story.createFromBackendDict(storyBackendDict);
        let mockStoryInitializedEventEmitter = new EventEmitter();

        spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
        spyOnProperty(
          storyEditorStateService,
          'onStoryInitialized'
        ).and.returnValue(mockStoryInitializedEventEmitter);

        component.ngOnInit();
        fixture.detectChanges();

        expect(component.validationIssues.length).toBe(0);

        mockStoryInitializedEventEmitter.emit();
        fixture.detectChanges();

        expect(component.validationIssues.length).toBe(0);
      }
    );

    it(
      'should validate story without any validation errors ' +
        'on reinitalization',
      () => {
        story = Story.createFromBackendDict(storyBackendDict);
        let mockStoryReinitializedEventEmitter = new EventEmitter();

        spyOnProperty(
          storyEditorStateService,
          'onStoryReinitialized'
        ).and.returnValue(mockStoryReinitializedEventEmitter);
        spyOn(storyEditorStateService, 'getStory').and.returnValue(story);

        component.ngOnInit();
        fixture.detectChanges();

        expect(component.validationIssues.length).toBe(0);

        mockStoryReinitializedEventEmitter.emit();
        fixture.detectChanges();

        expect(component.validationIssues.length).toBe(0);
      }
    );

    it(
      'should validate story without any validation errors ' +
        'when undo operation is performed',
      () => {
        story = Story.createFromBackendDict(storyBackendDict);
        let mockUndoRedoChangeEventEmitter = new EventEmitter();

        spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
        spyOn(undoRedoService, 'getUndoRedoChangeEventEmitter').and.returnValue(
          mockUndoRedoChangeEventEmitter
        );

        component.ngOnInit();
        fixture.detectChanges();

        expect(component.validationIssues.length).toBe(0);

        mockUndoRedoChangeEventEmitter.emit();
        fixture.detectChanges();

        expect(component.validationIssues.length).toBe(0);
      }
    );

    it('should get story node data when the tab is chapter editor', () => {
      story = Story.createFromBackendDict(storyBackendDict);
      let getStoryNodeSpy = spyOn(component, 'getStoryNodeData');
      let mockStoryInitializedEventEmitter = new EventEmitter();
      spyOnProperty(
        storyEditorStateService,
        'onStoryInitialized'
      ).and.returnValue(mockStoryInitializedEventEmitter);
      spyOn(storyEditorStateService, 'getStory').and.returnValue(story);

      component.ngOnInit();
      fixture.detectChanges();

      component.currentTab = 'chapter_editor';
      mockStoryInitializedEventEmitter.emit();
      fixture.detectChanges();

      expect(getStoryNodeSpy).toHaveBeenCalled();
    });
  });

  it('should unpublish story', fakeAsync(() => {
    story = Story.createFromBackendDict(storyBackendDict);
    let mockStoryInitializedEventEmitter = new EventEmitter();

    spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
    spyOnProperty(
      storyEditorStateService,
      'onStoryInitialized'
    ).and.returnValue(mockStoryInitializedEventEmitter);
    const modalSpy = spyOn(ngbModal, 'open').and.callFake(() => {
      return {
        result: Promise.resolve({mode: 'permanent'}),
      } as NgbModalRef;
    });

    spyOn(
      storyEditorStateService,
      'changeStoryPublicationStatus'
    ).and.callThrough();

    component.ngOnInit();
    mockStoryInitializedEventEmitter.emit();
    fixture.detectChanges();

    expect(component.storyIsPublished).toBe(false);

    storyEditorStateService.setStory(story);
    fixture.detectChanges();
    // This check will make sure that story is
    // loaded correctly before publishing it.
    expect(storyEditorStateService.hasLoadedStory()).toBe(true);

    // Publishing story will acts as pre-check here.
    component.publishStory();
    tick(1000);
    fixture.detectChanges();
    expect(component.storyIsPublished).toBe(true);

    component.unpublishStory();
    tick(1000);
    fixture.detectChanges();
    expect(modalSpy).toHaveBeenCalled();
    expect(component.storyIsPublished).toBe(false);
  }));

  it('should toggle warning text', () => {
    component.warningsAreShown = true;

    component.toggleWarningText();
    fixture.detectChanges();

    expect(component.warningsAreShown).toBe(false);
  });

  it('should toggle navigation options', () => {
    component.showNavigationOptions = true;

    component.toggleNavigationOptions();
    fixture.detectChanges();

    expect(component.showNavigationOptions).toBe(false);
  });

  it('should toggle edit options', () => {
    component.showStoryEditOptions = true;

    component.toggleStoryEditOptions();
    fixture.detectChanges();

    expect(component.showStoryEditOptions).toBe(false);
  });

  it('should return whether story is published', () => {
    storyEditorStateService._storyIsPublished = true;
    expect(component.isStoryPublished()).toBe(true);
    storyEditorStateService._storyIsPublished = false;
    expect(component.isStoryPublished()).toBe(false);
  });

  it('should get count of warnings', () => {
    component.validationIssues = ['issue 1', 'issue 2'];
    expect(component.getWarningsCount()).toBe(2);
  });

  it('should navigate to main tab in story editor page', () => {
    expect(component.activeTab).toBeUndefined();

    component.selectMainTab();

    expect(component.activeTab).toBe('Editor');
  });

  it('should navigate to preview tab in story editor page', () => {
    expect(component.activeTab).toBeUndefined();

    component.selectPreviewTab();

    expect(component.activeTab).toBe('Preview');
  });

  it('should discard changes', () => {
    story = Story.createFromBackendDict(storyBackendDict);
    spyOn(storyEditorStateService, 'getStory').and.returnValue(story);

    component.story = story;
    let clearChangesSpy = spyOn(
      undoRedoService,
      'clearChanges'
    ).and.callThrough();

    component.discardChanges();

    expect(clearChangesSpy).toHaveBeenCalled();
  });

  it('should set switch current tab', () => {
    let mockStoryInitializedEventEmitter = new EventEmitter<string>();
    spyOnProperty(
      storyEditorNavigationService,
      'onChangeActiveTab'
    ).and.returnValue(mockStoryInitializedEventEmitter);
    let getStoryNodeSpy = spyOn(component, 'getStoryNodeData');
    spyOn(storyEditorStateService, 'hasLoadedStory').and.returnValue(true);

    component.ngOnInit();
    fixture.detectChanges();
    mockStoryInitializedEventEmitter.emit('chapter_editor');
    fixture.detectChanges();

    expect(component.currentTab).toBe('chapter_editor');
    expect(getStoryNodeSpy).toHaveBeenCalled();

    mockStoryInitializedEventEmitter.emit('story_editor');
    fixture.detectChanges();

    expect(component.currentTab).toBe('story_editor');
  });

  it(
    'should not get story node data when switching to the chapter editor ' +
      'before the story has loaded',
    () => {
      let mockActiveTabChangedEventEmitter = new EventEmitter<string>();
      spyOnProperty(
        storyEditorNavigationService,
        'onChangeActiveTab'
      ).and.returnValue(mockActiveTabChangedEventEmitter);
      let getStoryNodeSpy = spyOn(component, 'getStoryNodeData');
      spyOn(storyEditorStateService, 'hasLoadedStory').and.returnValue(false);

      component.ngOnInit();
      mockActiveTabChangedEventEmitter.emit('chapter_editor');

      expect(component.currentTab).toBe('chapter_editor');
      expect(getStoryNodeSpy).not.toHaveBeenCalled();
    }
  );

  it('should get story node data', () => {
    story = Story.createFromBackendDict(storyBackendDict);
    component.story = story;
    spyOn(storyEditorNavigationService, 'getChapterId').and.returnValue(
      'node_1'
    );

    component.getStoryNodeData();

    expect(component.storyNode).toEqual(
      StoryNode.createFromBackendDict(storyBackendDict.story_contents.nodes[0])
    );
  });

  describe('open a confirmation modal for saving changes ', () => {
    it(
      'should save story successfully on' + 'clicking save draft button',
      fakeAsync(() => {
        const commitMessage = 'commitMessage';

        story = Story.createFromBackendDict(storyBackendDict);
        let mockStoryInitializedEventEmitter = new EventEmitter();

        spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
        const saveChangesSpy = spyOn(
          storyEditorStateService,
          'saveStory'
        ).and.callFake(
          (
            commitMessage: string,
            successCallback: () => void,
            errorCallback: (error: string) => void
          ) => {
            if (commitMessage !== null) {
              successCallback();
            } else {
              errorCallback('Expected a commit message but received none.');
            }
            return true;
          }
        );
        const modalSpy = spyOn(ngbModal, 'open').and.callFake(() => {
          return {
            componentInstance: MockNgbModalRef,
            result: Promise.resolve(commitMessage),
          } as NgbModalRef;
        });

        component.ngOnInit();
        mockStoryInitializedEventEmitter.emit();
        storyEditorStateService.setStory(story);
        fixture.detectChanges();

        expect(modalSpy).not.toHaveBeenCalled();
        expect(saveChangesSpy).not.toHaveBeenCalled();

        component.saveChanges();
        tick();
        fixture.detectChanges();

        expect(modalSpy).toHaveBeenCalled();
        expect(saveChangesSpy).toHaveBeenCalled();
      })
    );

    it(
      'should show error message if the story was not saved' +
        'on clicking save draft button',
      fakeAsync(() => {
        story = Story.createFromBackendDict(storyBackendDict);
        const commitMessage = null;
        let mockStoryInitializedEventEmitter = new EventEmitter();

        spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
        spyOnProperty(
          storyEditorStateService,
          'onStoryInitialized'
        ).and.returnValue(mockStoryInitializedEventEmitter);
        const alertsSpy = spyOn(
          alertsService,
          'addInfoMessage'
        ).and.callThrough();
        const saveChangesSpy = spyOn(
          storyEditorStateService,
          'saveStory'
        ).and.callFake(
          (
            commitMessage: string,
            successCallback: () => void,
            errorCallback: (error: string) => void
          ) => {
            if (commitMessage !== null) {
              successCallback();
            } else {
              errorCallback('Expected a commit message but received none.');
            }
            return true;
          }
        );
        const modalSpy = spyOn(ngbModal, 'open').and.callFake(() => {
          return {
            componentInstance: MockNgbModalRef,
            result: Promise.resolve(commitMessage),
          } as NgbModalRef;
        });

        component.ngOnInit();
        mockStoryInitializedEventEmitter.emit();
        storyEditorStateService.setStory(story);
        fixture.detectChanges();

        expect(modalSpy).not.toHaveBeenCalled();
        expect(saveChangesSpy).not.toHaveBeenCalled();

        component.commitMessage = '';
        component.saveChanges();
        tick();
        fixture.detectChanges();

        expect(modalSpy).toHaveBeenCalled();
        expect(saveChangesSpy).toHaveBeenCalled();
        expect(alertsSpy).toHaveBeenCalledWith(
          'Expected a commit message but received none.',
          5000
        );
      })
    );

    it('should not save story on clicking cancel button', fakeAsync(() => {
      story = Story.createFromBackendDict(storyBackendDict);
      let mockStoryInitializedEventEmitter = new EventEmitter();

      spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
      spyOnProperty(
        storyEditorStateService,
        'onStoryInitialized'
      ).and.returnValue(mockStoryInitializedEventEmitter);
      const saveChangesSpy = spyOn(
        storyEditorStateService,
        'saveStory'
      ).and.callFake(
        (
          commitMessage: string,
          successCallback: () => void,
          errorCallback: (error: string) => void
        ) => {
          if (commitMessage !== null) {
            successCallback();
          } else {
            errorCallback('Expected a commit message but received none.');
          }
          return true;
        }
      );
      const modalSpy = spyOn(ngbModal, 'open').and.callFake(() => {
        return {
          componentInstance: MockNgbModalRef,
          result: Promise.reject(),
        } as NgbModalRef;
      });

      component.ngOnInit();
      mockStoryInitializedEventEmitter.emit();
      storyEditorStateService.setStory(story);
      fixture.detectChanges();

      expect(modalSpy).not.toHaveBeenCalled();
      expect(saveChangesSpy).not.toHaveBeenCalled();

      component.saveChanges();
      tick();
      fixture.detectChanges();

      expect(modalSpy).toHaveBeenCalled();
      expect(saveChangesSpy).not.toHaveBeenCalled();
    }));
  });

  it('should change chapter status to Draft or Ready To Publish', () => {
    component.storyNode = StoryNode.createFromBackendDict(
      storyBackendDict.story_contents.nodes[1]
    );
    component.story = Story.createFromBackendDict(storyBackendDict);
    spyOn(storyEditorStateService, 'getStory').and.returnValue(component.story);
    let saveChapterSpy = spyOn(
      storyEditorStateService,
      'saveChapter'
    ).and.callThrough();
    let storyNodeStatusSpy = spyOn(storyUpdateService, 'setStoryNodeStatus');
    let chapterStatusChangingSpy = spyOn(
      storyEditorStateService,
      'setChapterStatusIsChanging'
    );
    const saveChangesSpy = spyOn(
      storyEditorStateService,
      'saveStory'
    ).and.callFake(
      (
        commitMessage: string,
        successCallback: () => void,
        errorCallback: (error: string) => void
      ) => {
        storyEditorStateService.setChapterStatusIsChanging(false);
        errorCallback(commitMessage);
        return true;
      }
    );

    component.changeChapterStatus('Draft');
    expect(saveChapterSpy).toHaveBeenCalled();
    expect(saveChangesSpy).toHaveBeenCalled();
    expect(chapterStatusChangingSpy).toHaveBeenCalledTimes(2);
    expect(storyNodeStatusSpy).toHaveBeenCalledTimes(2);
  });

  it('should save changes in Ready To Publish chapter', fakeAsync(() => {
    component.storyNode = StoryNode.createFromBackendDict(
      storyBackendDict.story_contents.nodes[1]
    );
    storyEditorStateService.isCurrentNodePublishable = jasmine
      .createSpy()
      .and.returnValue(true);
    let saveChangesSpy = spyOn(component, 'saveChanges');
    let storyNodeStatusSpy = spyOn(storyUpdateService, 'setStoryNodeStatus');
    const modalSpy = spyOn(ngbModal, 'open').and.callFake(() => {
      return {
        componentInstance: MockNgbModalRef,
        result: Promise.resolve('BAD_CONTENT'),
      } as NgbModalRef;
    });

    component.saveChangesInReadyToPublishChapter();
    expect(saveChangesSpy).toHaveBeenCalled();

    storyEditorStateService.isCurrentNodePublishable = jasmine
      .createSpy()
      .and.returnValue(false);
    component.saveChangesInReadyToPublishChapter();
    tick();
    expect(modalSpy).toHaveBeenCalled();
    expect(storyNodeStatusSpy).toHaveBeenCalled();
    expect(saveChangesSpy).toHaveBeenCalled();
  }));

  it('should publish chapters', () => {
    story = Story.createFromBackendDict(storyBackendDict);
    spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
    component.story = story;
    spyOn(
      storyEditorStateService,
      'getSelectedChapterIndexInPublishUptoDropdown'
    ).and.returnValue(1);
    let storyNodeFirstPublicationDateSpy = spyOn(
      storyUpdateService,
      'setStoryNodeFirstPublicationDateMsecs'
    );
    let chapterStatusChangingSpy = spyOn(
      storyEditorStateService,
      'setChapterStatusIsChanging'
    );
    let storyNodeStatusSpy = spyOn(storyUpdateService, 'setStoryNodeStatus');
    let storyNodeUnpublishingReasonSpy = spyOn(
      storyUpdateService,
      'setStoryNodeUnpublishingReason'
    );
    let publishStorySpy = spyOn(component, 'publishStory');
    let loadStorySpy = spyOn(
      storyEditorStateService,
      'loadStory'
    ).and.returnValue();
    let alertServiceSpy = spyOn(
      alertsService,
      'addInfoMessage'
    ).and.callThrough();
    let successCallbackFunctionIsCalled: boolean = false;
    let saveStorySpy = spyOn(storyEditorStateService, 'saveStory').and.callFake(
      (
        commitMessage: string,
        successCallback: () => void,
        errorCallback: (error: string) => void
      ) => {
        if (successCallbackFunctionIsCalled) {
          successCallback();
        } else {
          errorCallback('Error');
        }
        storyEditorStateService.setChapterStatusIsChanging(false);
        return true;
      }
    );

    component.changeChapterStatus('Published');
    expect(storyNodeStatusSpy).toHaveBeenCalledTimes(1);
    expect(storyNodeUnpublishingReasonSpy).toHaveBeenCalledTimes(1);
    expect(chapterStatusChangingSpy).toHaveBeenCalledTimes(2);
    expect(alertServiceSpy).toHaveBeenCalled();
    expect(saveStorySpy).toHaveBeenCalled();

    component.story
      .getStoryContents()
      .getNodes()[0]
      .setStatus('Ready To Publish');
    component.story
      .getStoryContents()
      .getNodes()[0]
      .setFirstPublicationDateMsecs(null);
    successCallbackFunctionIsCalled = true;

    component.changeChapterStatus('Published');
    expect(storyNodeStatusSpy).toHaveBeenCalledTimes(3);
    expect(storyNodeUnpublishingReasonSpy).toHaveBeenCalledTimes(3);
    expect(storyNodeFirstPublicationDateSpy).toHaveBeenCalledTimes(1);
    expect(chapterStatusChangingSpy).toHaveBeenCalledTimes(4);
    expect(saveStorySpy).toHaveBeenCalled();
    expect(publishStorySpy).toHaveBeenCalled();
    expect(loadStorySpy).toHaveBeenCalled();
  });

  it('should unpublish chapters', fakeAsync(() => {
    story = Story.createFromBackendDict(storyBackendDict);
    spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
    component.story = story;
    spyOn(
      storyEditorStateService,
      'getSelectedChapterIndexInPublishUptoDropdown'
    ).and.returnValue(0);
    let storyNodePlannedPublicationDateSpy = spyOn(
      storyUpdateService,
      'setStoryNodePlannedPublicationDateMsecs'
    );
    let chapterStatusChangingSpy = spyOn(
      storyEditorStateService,
      'setChapterStatusIsChanging'
    );
    let storyNodeStatusSpy = spyOn(storyUpdateService, 'setStoryNodeStatus');
    let storyNodeUnpublishingReasonSpy = spyOn(
      storyUpdateService,
      'setStoryNodeUnpublishingReason'
    );
    let changeStoryStatusSpy = spyOn(
      storyEditorStateService,
      'changeStoryPublicationStatus'
    ).and.callFake(
      (
        publicationAction: StoryPublicationAction,
        successCallback: (value?: Object) => void
      ) => {
        if (successCallback) {
          successCallback();
        }
        return true;
      }
    );
    let unpublishStorySpy = spyOn(component, 'unpublishStory');
    let loadStorySpy = spyOn(
      storyEditorStateService,
      'loadStory'
    ).and.returnValue();
    let alertServiceSpy = spyOn(
      alertsService,
      'addInfoMessage'
    ).and.callThrough();
    let successCallbackFunctionIsCalled: boolean = false;
    const saveStorySpy = spyOn(
      storyEditorStateService,
      'saveStory'
    ).and.callFake(
      (
        commitMessage: string,
        successCallback: () => void,
        errorCallback: (error: string) => void
      ) => {
        if (successCallbackFunctionIsCalled) {
          successCallback();
        } else {
          errorCallback('Error');
        }
        storyEditorStateService.setChapterStatusIsChanging(false);
        return true;
      }
    );
    const modalSpy = spyOn(ngbModal, 'open').and.callFake(() => {
      return {
        componentInstance: MockNgbModalRef,
        result: Promise.resolve('BAD_CONTENT'),
      } as NgbModalRef;
    });

    component.story.getStoryContents().getNodes()[1].setStatus('Published');

    component.changeChapterStatus('Published');
    tick();

    expect(modalSpy).toHaveBeenCalled();
    expect(storyNodeStatusSpy).toHaveBeenCalledTimes(1);
    expect(storyNodeUnpublishingReasonSpy).toHaveBeenCalledTimes(1);
    expect(storyNodePlannedPublicationDateSpy).toHaveBeenCalledTimes(1);
    expect(chapterStatusChangingSpy).toHaveBeenCalledTimes(2);
    expect(saveStorySpy).toHaveBeenCalled();
    expect(alertServiceSpy).toHaveBeenCalled();

    component.story.getStoryContents().getNodes()[1].setStatus('Published');
    component.story
      .getStoryContents()
      .getNodes()[1]
      .setPlannedPublicationDateMsecs(null);
    successCallbackFunctionIsCalled = true;

    component.changeChapterStatus('Published');
    tick();

    expect(modalSpy).toHaveBeenCalled();
    expect(storyNodeStatusSpy).toHaveBeenCalledTimes(2);
    expect(storyNodeUnpublishingReasonSpy).toHaveBeenCalledTimes(2);
    expect(storyNodePlannedPublicationDateSpy).toHaveBeenCalledTimes(1);
    expect(chapterStatusChangingSpy).toHaveBeenCalledTimes(4);
    expect(saveStorySpy).toHaveBeenCalled();
    expect(loadStorySpy).toHaveBeenCalled();

    storyEditorStateService.getSelectedChapterIndexInPublishUptoDropdown =
      jasmine.createSpy().and.returnValue(-1);
    component.story.getStoryContents().getNodes()[1].setStatus('Published');

    component.changeChapterStatus('Published');
    tick();

    expect(modalSpy).toHaveBeenCalled();
    expect(storyNodeStatusSpy).toHaveBeenCalledTimes(4);
    expect(storyNodeUnpublishingReasonSpy).toHaveBeenCalledTimes(4);
    expect(changeStoryStatusSpy).toHaveBeenCalled();
    expect(unpublishStorySpy).not.toHaveBeenCalled();
    expect(storyNodePlannedPublicationDateSpy).toHaveBeenCalledTimes(2);
    expect(chapterStatusChangingSpy).toHaveBeenCalledTimes(6);
    expect(saveStorySpy).toHaveBeenCalled();
  }));

  it('should return change list length', () => {
    spyOn(undoRedoService, 'getChangeCount').and.returnValue(10);
    expect(component.getChangeListLength()).toEqual(10);
  });

  describe('mobile publish and unpublish buttons', () => {
    beforeEach(() => {
      mockPlatformFeatureService.status.SerialChapterLaunchCurriculumAdminView.isEnabled =
        false;
      story = Story.createFromBackendDict(storyBackendDict);
      spyOn(storyEditorStateService, 'getStory').and.returnValue(story);
      fixture.detectChanges();
      component.showStoryEditOptions = true;
      component.validationIssues = [];
      component.explorationValidationIssues = [];
      component.prepublishValidationIssues = [];
    });

    it('should disable mobile Publish Story button when validationIssues exist and block clicks', () => {
      spyOn(storyEditorStateService, 'isStoryPublished').and.returnValue(false);
      spyOn(undoRedoService, 'getChangeCount').and.returnValue(0);
      component.validationIssues = ['Story title should not be empty'];
      const publishSpy = spyOn(component, 'publishStory');

      fixture.detectChanges();

      const publishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option.e2e-test-mobile-publish-button'
      ) as HTMLButtonElement;
      expect(publishButton.tagName).toBe('BUTTON');
      expect(publishButton.type).toBe('button');
      expect(publishButton.disabled).toBe(true);

      publishButton.click();
      expect(publishSpy).not.toHaveBeenCalled();
    });

    it('should disable mobile Publish Story button when explorationValidationIssues exist and block clicks', () => {
      spyOn(storyEditorStateService, 'isStoryPublished').and.returnValue(false);
      spyOn(undoRedoService, 'getChangeCount').and.returnValue(0);
      component.explorationValidationIssues = [
        "Some chapters don't have exploration IDs provided.",
      ];
      const publishSpy = spyOn(component, 'publishStory');

      fixture.detectChanges();

      const publishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option.e2e-test-mobile-publish-button'
      ) as HTMLButtonElement;
      expect(publishButton.tagName).toBe('BUTTON');
      expect(publishButton.type).toBe('button');
      expect(publishButton.disabled).toBe(true);

      publishButton.click();
      expect(publishSpy).not.toHaveBeenCalled();
      component.toggleWarningText();
      fixture.detectChanges();

      const warningBox = fixture.nativeElement.querySelector(
        '.warning-box'
      ) as HTMLElement;

      expect(warningBox).not.toBeNull();
      expect(warningBox.textContent).toContain(
        "Some chapters don't have exploration IDs provided."
      );
    });

    it('should disable mobile Publish Story button when prepublishValidationIssues exist and block clicks', () => {
      spyOn(storyEditorStateService, 'isStoryPublished').and.returnValue(false);
      spyOn(undoRedoService, 'getChangeCount').and.returnValue(0);
      component.prepublishValidationIssues = [
        'Story should have meta tag content.',
      ];
      const publishSpy = spyOn(component, 'publishStory');

      fixture.detectChanges();

      const publishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option.e2e-test-mobile-publish-button'
      ) as HTMLButtonElement;
      expect(publishButton.tagName).toBe('BUTTON');
      expect(publishButton.type).toBe('button');
      expect(publishButton.disabled).toBe(true);

      publishButton.click();
      expect(publishSpy).not.toHaveBeenCalled();
    });

    it('should disable mobile Publish Story button when unsaved changes exist and block clicks', () => {
      spyOn(storyEditorStateService, 'isStoryPublished').and.returnValue(false);
      spyOn(undoRedoService, 'getChangeCount').and.returnValue(1);
      const publishSpy = spyOn(component, 'publishStory');

      fixture.detectChanges();

      const publishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option.e2e-test-mobile-publish-button'
      ) as HTMLButtonElement;
      expect(publishButton.tagName).toBe('BUTTON');
      expect(publishButton.type).toBe('button');
      expect(publishButton.disabled).toBe(true);

      publishButton.click();
      expect(publishSpy).not.toHaveBeenCalled();
    });

    it('should disable mobile Unpublish Story button when unsaved changes exist and block clicks', () => {
      spyOn(storyEditorStateService, 'isStoryPublished').and.returnValue(true);
      spyOn(undoRedoService, 'getChangeCount').and.returnValue(1);
      const unpublishSpy = spyOn(component, 'unpublishStory');

      fixture.detectChanges();

      const unpublishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option'
      ) as HTMLButtonElement;
      expect(unpublishButton.tagName).toBe('BUTTON');
      expect(unpublishButton.type).toBe('button');
      expect(unpublishButton.disabled).toBe(true);

      unpublishButton.click();
      expect(unpublishSpy).not.toHaveBeenCalled();
    });

    it('should disable mobile Unpublish Story button when unsaved changes and validation warnings exist', () => {
      spyOn(storyEditorStateService, 'isStoryPublished').and.returnValue(true);
      spyOn(undoRedoService, 'getChangeCount').and.returnValue(1);
      component.validationIssues = ['Story title should not be empty'];
      const unpublishSpy = spyOn(component, 'unpublishStory');

      fixture.detectChanges();

      const unpublishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option'
      ) as HTMLButtonElement;
      expect(unpublishButton.tagName).toBe('BUTTON');
      expect(unpublishButton.type).toBe('button');
      expect(unpublishButton.disabled).toBe(true);

      unpublishButton.click();
      expect(unpublishSpy).not.toHaveBeenCalled();
    });

    it('should enable mobile Unpublish Story button when there are no pending changes', () => {
      spyOn(storyEditorStateService, 'isStoryPublished').and.returnValue(true);
      spyOn(undoRedoService, 'getChangeCount').and.returnValue(0);
      const unpublishSpy = spyOn(component, 'unpublishStory');

      fixture.detectChanges();

      const unpublishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option'
      ) as HTMLButtonElement;
      expect(unpublishButton.tagName).toBe('BUTTON');
      expect(unpublishButton.type).toBe('button');
      expect(unpublishButton.disabled).toBe(false);

      unpublishButton.click();
      expect(unpublishSpy).toHaveBeenCalled();
    });

    it('should ignore stale exploration validation responses after discarding changes', fakeAsync(() => {
      let resolveStaleValidation!: (issues: string[]) => void;
      const staleValidationPromise = new Promise<string[]>(resolve => {
        resolveStaleValidation = resolve;
      });
      const validateSpy =
        editableStoryBackendApiService.validateExplorationsAsync as jasmine.Spy;
      let callCount = 0;
      validateSpy.and.callFake(() => {
        callCount++;
        if (callCount === 1) {
          return staleValidationPromise;
        }
        return Promise.resolve([]);
      });

      spyOn(storyEditorStateService, 'isStoryPublished').and.returnValue(false);
      spyOn(storyEditorStateService, 'loadStory').and.returnValue();
      const changeCountSpy = spyOn(
        undoRedoService,
        'getChangeCount'
      ).and.returnValue(1);

      component.forceValidateExplorations = true;
      storyEditorStateService.onStoryInitialized.emit();

      changeCountSpy.and.returnValue(0);
      component.discardChanges();
      tick();

      resolveStaleValidation(['Exploration validation error from stale edit']);
      tick();

      expect(component.explorationValidationIssues).toEqual([]);

      const publishSpy = spyOn(component, 'publishStory');
      fixture.detectChanges();

      const publishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option.e2e-test-mobile-publish-button'
      ) as HTMLButtonElement;
      expect(publishButton.disabled).toBe(false);

      publishButton.click();
      expect(publishSpy).toHaveBeenCalled();
    }));
    it('should disable mobile Publish Story button after validation fails and enable it after successful retry', fakeAsync(() => {
      let rejectValidation!: (error: Error) => void;
      let resolveRetry!: (issues: string[]) => void;
      const failedValidationPromise = new Promise<string[]>((_, reject) => {
        rejectValidation = reject;
      });
      const retryValidationPromise = new Promise<string[]>(resolve => {
        resolveRetry = resolve;
      });
      const validateSpy =
        editableStoryBackendApiService.validateExplorationsAsync as jasmine.Spy;
      let callCount = 0;
      validateSpy.and.callFake(() => {
        callCount++;
        return callCount === 1
          ? failedValidationPromise
          : retryValidationPromise;
      });
      
      spyOn(storyEditorStateService, 'isStoryPublished').and.returnValue(false);
      spyOn(undoRedoService, 'getChangeCount').and.returnValue(0);
      
      const publishSpy = spyOn(component, 'publishStory');
      
      component.forceValidateExplorations = true;
      storyEditorStateService.onStoryInitialized.emit();
      
      expect(component.explorationValidationPending).toBe(true);
      
      fixture.detectChanges();
      
      let publishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option.e2e-test-mobile-publish-button'
      ) as HTMLButtonElement;
      
      expect(publishButton.disabled).toBe(true);
      rejectValidation(new Error('Validation failed'));
      
      tick();
      fixture.detectChanges();
      
      expect(component.explorationValidationPending).toBe(false);
      expect(component.explorationValidationFailed).toBe(true);
      
      component.toggleWarningText();
      fixture.detectChanges();
      
      const warningBox = fixture.nativeElement.querySelector(
        '.warning-box'
      ) as HTMLElement;
      
      expect(warningBox).not.toBeNull();
      expect(warningBox.textContent).toContain(
        'Exploration validation failed. Please try again.'
      );
      publishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option.e2e-test-mobile-publish-button'
      ) as HTMLButtonElement;
      
      expect(publishButton.disabled).toBe(true);
      publishButton.click();
      expect(publishSpy).not.toHaveBeenCalled();
      
      component.forceValidateExplorations = true;
      storyEditorStateService.onStoryInitialized.emit();
      
      expect(component.explorationValidationPending).toBe(true);
      
      resolveRetry([]);
      tick();
      fixture.detectChanges();
      
      expect(component.explorationValidationPending).toBe(false);
      expect(component.explorationValidationFailed).toBe(false);
      expect(component.explorationValidationIssues).toEqual([]);
      
      publishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option.e2e-test-mobile-publish-button'
      ) as HTMLButtonElement;
      
      expect(publishButton.disabled).toBe(false);
      
      publishButton.click();
      expect(publishSpy).toHaveBeenCalled();
    }));
    
    it('should ignore stale exploration validation rejections', fakeAsync(() => {
      let rejectStaleValidation!: (error: Error) => void;
      let resolveCurrentValidation!: (issues: string[]) => void;
      const staleValidationPromise = new Promise<string[]>(
        (_, reject) => {
          rejectStaleValidation = reject;
        }
      );
      const currentValidationPromise = new Promise<string[]>(resolve => {
        resolveCurrentValidation = resolve;
      });

      const validateSpy =
        editableStoryBackendApiService.validateExplorationsAsync as jasmine.Spy;

      let callCount = 0;
      validateSpy.and.callFake(() => {
        callCount++;
        return callCount === 1
          ? staleValidationPromise
          : currentValidationPromise;
      });

      component.forceValidateExplorations = true;
      storyEditorStateService.onStoryInitialized.emit();

      expect(component.explorationValidationPending).toBe(true);

      component.forceValidateExplorations = true;
      storyEditorStateService.onStoryInitialized.emit();

      expect(component.explorationValidationPending).toBe(true);
      expect(component.explorationValidationFailed).toBe(false);

      rejectStaleValidation(new Error('Stale validation failed'));
      tick();

      expect(component.explorationValidationPending).toBe(true);
      expect(component.explorationValidationFailed).toBe(false);
      expect(component.explorationValidationIssues).toEqual([]);

      resolveCurrentValidation([]);
      tick();

      expect(component.explorationValidationPending).toBe(false);
      expect(component.explorationValidationFailed).toBe(false);
    }));
    
    it('should enable mobile Publish Story button and allow publishing when valid and saved', () => {
      spyOn(storyEditorStateService, 'isStoryPublished').and.returnValue(false);
      spyOn(undoRedoService, 'getChangeCount').and.returnValue(0);
      const publishSpy = spyOn(component, 'publishStory');

      fixture.detectChanges();

      const publishButton = fixture.nativeElement.querySelector(
        'button.story-nav-dropdown-option.e2e-test-mobile-publish-button'
      ) as HTMLButtonElement;
      expect(publishButton.tagName).toBe('BUTTON');
      expect(publishButton.type).toBe('button');
      expect(publishButton.disabled).toBe(false);

      publishButton.click();
      expect(publishSpy).toHaveBeenCalled();
    });

  });
});
