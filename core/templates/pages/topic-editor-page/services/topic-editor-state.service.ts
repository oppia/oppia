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
 * @fileoverview Service to maintain the state of a single topic shared
 * throughout the topic editor. This service provides functionality for
 * retrieving the topic, saving it, and listening for changes.
 */

import {EventEmitter, Injectable} from '@angular/core';
import {UndoRedoService} from 'domain/editor/undo_redo/undo-redo.service';
import {Rubric, RubricBackendDict} from 'domain/skill/rubric.model';
import {SkillSummaryBackendDict} from 'domain/skill/skill-summary.model';
import {EditableStoryBackendApiService} from 'domain/story/editable-story-backend-api.service';
import {
  StorySummary,
  StorySummaryBackendDict,
} from 'domain/story/story-summary.model';
import {EditableTopicBackendApiService} from 'domain/topic/editable-topic-backend-api.service';
import {
  SubtopicPage,
  SubtopicPageBackendDict,
} from 'domain/topic/subtopic-page.model';
import {SkillIdToDescriptionMap} from 'domain/topic/subtopic.model';
import {TopicRightsBackendApiService} from 'domain/topic/topic-rights-backend-api.service';
import {
  TopicRights,
  TopicRightsBackendDict,
} from 'domain/topic/topic-rights.model';
import {Topic, TopicBackendDict} from 'domain/topic/topic-object.model';
import cloneDeep from 'lodash/cloneDeep';
import {AlertsService} from 'services/alerts.service';
import {
  TopicDeleteCanonicalStoryChange,
  TopicDeleteAdditionalStoryChange,
} from 'domain/editor/undo_redo/change.model';
import {LoaderService} from 'services/loader.service';
import {
  SkillBackendApiService,
  FetchSkillResponse,
} from 'domain/skill/skill-backend-api.service';
import {SubtopicPageContents} from 'domain/topic/subtopic-page-contents.model';
import {ShortSkillSummary} from 'domain/skill/short-skill-summary.model';
import {
  StudyGuide,
  StudyGuideBackendDict,
} from 'domain/topic/study-guide.model';
import {StudyGuideSection} from 'domain/topic/study-guide-sections.model';

export interface GroupedSkillSummaryDict {
  current: SkillSummaryBackendDict[];
  others: SkillSummaryBackendDict[];
}

@Injectable({
  providedIn: 'root',
})
export class TopicEditorStateService {
  // These properties below are initialized using Angular lifecycle hooks
  // where we need to do non-null assertion. For more information see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  private _topic!: Topic;
  private _topicRights!: TopicRights;
  private _subtopicPage!: SubtopicPage;
  private _studyGuide!: StudyGuide;
  // The array that caches all the subtopic pages loaded by the user.
  private _cachedSubtopicPages: SubtopicPage[] = [];
  // The array that caches all the study guides loaded by the user.
  private _cachedStudyGuides: StudyGuide[] = [];
  // The array that stores all the ids of the subtopic pages that were not
  // loaded from the backend i.e those that correspond to newly created
  // subtopics (and not loaded from the backend).
  private _newSubtopicPageIds: string[] = [];
  // The array that stores all the ids of the study guides that were not
  // loaded from the backend i.e those that correspond to newly created
  // subtopics (and not loaded from the backend).
  private _newStudyGuideIds: string[] = [];
  private _topicIsInitialized: boolean = false;
  private _topicIsLoading: boolean = false;
  private _topicIsBeingSaved: boolean = false;
  private _topicWithNameExists: boolean = false;
  private _topicWithUrlFragmentExists: boolean = false;
  private _canonicalStorySummaries: StorySummary[] = [];
  private _skillIdToRubricsObject: Record<string, Rubric[]> = {};
  private _skillQuestionCountDict: Record<string, number> = {};
  private _groupedSkillSummaries: GroupedSkillSummaryDict = {
    current: [],
    others: [],
  };

  // Cache of skill data fetched from the backend, keyed by skill ID.
  // Used to avoid repeated backend calls during topic validation.
  private _cachedSkillsMap: Map<string, FetchSkillResponse> = new Map();
  // Tracks the in-progress prefetch promise so concurrent calls share
  // the same fetch rather than firing duplicate network requests.
  private _prefetchPromise: Promise<void> | null = null;

  private _skillCreationIsAllowed: boolean = false;
  private _classroomUrlFragment: string | null = null;
  private _curriculumAdminUsernames: string[] = [];
  private _classroomName: string | null = null;
  private _questionEditorOpened: boolean = false;
  private _newQuestionEditor: boolean = false;
  private _storySummariesInitializedEventEmitter: EventEmitter<void> =
    new EventEmitter();

  private _subtopicPageLoadedEventEmitter: EventEmitter<void> =
    new EventEmitter();

  private __studyGuideLoadedEventEmitter: EventEmitter<void> =
    new EventEmitter();

  private _topicInitializedEventEmitter: EventEmitter<void> =
    new EventEmitter();

  private _topicReinitializedEventEmitter: EventEmitter<void> =
    new EventEmitter();

  private _questionEditorOpenedEventEmitter: EventEmitter<boolean> =
    new EventEmitter<boolean>();

  constructor(
    private alertsService: AlertsService,
    private editableStoryBackendApiService: EditableStoryBackendApiService,
    private editableTopicBackendApiService: EditableTopicBackendApiService,
    private topicRightsBackendApiService: TopicRightsBackendApiService,
    private loaderService: LoaderService,
    private skillBackendApiService: SkillBackendApiService,
    private undoRedoService: UndoRedoService
  ) {
    this._topicRights = new TopicRights(false, false, false, false);
    this._subtopicPage = new SubtopicPage(
      'id',
      'topic_id',
      SubtopicPageContents.createDefault(),
      'en'
    );
    let sections: StudyGuideSection[] = [
      StudyGuideSection.createDefault('section_heading_0', 'section_content_1'),
    ];
    this._studyGuide = new StudyGuide('id', 'topic_id', sections, 2, 'en');
  }

  // Rename this to _getStudyGuideId once Subtopic Pages are deprecated.
  private _getSubtopicPageId(topicId: string, subtopicId: number): string {
    if (topicId !== null && subtopicId !== null) {
      return topicId.toString() + '-' + subtopicId.toString();
    }
    return '';
  }

  private _updateGroupedSkillSummaries(groupedSkillSummaries: {
    [topicName: string]: SkillSummaryBackendDict[];
  }): void {
    this._groupedSkillSummaries.current = [];
    this._groupedSkillSummaries.others = [];

    for (let idx in groupedSkillSummaries[this._topic.getName()]) {
      this._groupedSkillSummaries.current.push(
        groupedSkillSummaries[this._topic.getName()][idx]
      );
    }
    for (let name in groupedSkillSummaries) {
      if (name === this._topic.getName()) {
        continue;
      }
      let skillSummaries = groupedSkillSummaries[name];
      for (let idx in skillSummaries) {
        this._groupedSkillSummaries.others.push(skillSummaries[idx]);
      }
    }
  }

  private _getSubtopicIdFromSubtopicPageId(subtopicPageId: string): number {
    // The subtopic page id consists of the topic id of length 12, a hyphen
    // and a subtopic id (which is a number).
    return parseInt(subtopicPageId.slice(13));
  }

  private _getSubtopicIdFromStudyGuideId(studyGuideId: string): number {
    // The study guide id consists of the topic id of length 12, a hyphen
    // and a subtopic id (which is a number).
    return parseInt(studyGuideId.slice(13));
  }

  private _setTopic(topic: Topic): void {
    this._topic = topic.createCopyFromTopic();
    // Reset the subtopic pages list after setting new topic.
    this._cachedSubtopicPages.length = 0;
    // Reset the study guides list after setting new topic.
    this._cachedStudyGuides.length = 0;
    // We need this if block as without it, the subtopic
    // editor page does not load as expected. Might be worth
    // looking into if we can remove it.
    if (this._topicIsInitialized) {
      this._topicIsInitialized = true;
      this._topicReinitializedEventEmitter.emit();
    } else {
      this._topicIsInitialized = true;
      this._topicInitializedEventEmitter.emit();
    }
  }

  private _getSubtopicPageIndex(subtopicPageId: string): number | null {
    for (let i = 0; i < this._cachedSubtopicPages.length; i++) {
      if (this._cachedSubtopicPages[i].getId() === subtopicPageId) {
        return i;
      }
    }
    return null;
  }

  private _getStudyGuideIndex(studyGuideId: string): number | null {
    const index = this._cachedStudyGuides.findIndex(
      guide => guide.getId() === studyGuideId
    );
    return index !== -1 ? index : null;
  }

  private _updateClassroomUrlFragment(
    classroomUrlFragment: string | null
  ): void {
    this._classroomUrlFragment = classroomUrlFragment;
  }

  private _updateClassroomName(classroomName: string | null): void {
    this._classroomName = classroomName;
  }

  private _updateCurriculumAdminUsernames(
    curriculumAdminUsernames: string[]
  ): void {
    this._curriculumAdminUsernames = curriculumAdminUsernames;
  }

  private _updateTopic(
    newBackendTopicDict: TopicBackendDict,
    skillIdToDescriptionDict: SkillIdToDescriptionMap
  ): void {
    this._setTopic(Topic.create(newBackendTopicDict, skillIdToDescriptionDict));
  }

  private _updateSkillIdToRubricsObject(
    skillIdToRubricsObject: Record<string, RubricBackendDict[]>
  ): void {
    for (let skillId in skillIdToRubricsObject) {
      // Skips deleted skills.
      if (skillIdToRubricsObject[skillId]) {
        let rubrics = skillIdToRubricsObject[skillId].map(
          (rubric: RubricBackendDict) => {
            return Rubric.createFromBackendDict(rubric);
          }
        );
        this._skillIdToRubricsObject[skillId] = rubrics;
      }
    }
  }

  private _setSubtopicPage(subtopicPage: SubtopicPage): void {
    this._subtopicPage.copyFromSubtopicPage(subtopicPage);
    this._cachedSubtopicPages.push(cloneDeep(subtopicPage));
    this._subtopicPageLoadedEventEmitter.emit();
  }

  private _setStudyGuide(studyGuide: StudyGuide): void {
    this._studyGuide.copyFromStudyGuide(studyGuide);
    this._cachedStudyGuides.push(cloneDeep(studyGuide));
    this.__studyGuideLoadedEventEmitter.emit();
  }

  private _updateSubtopicPage(
    newBackendSubtopicPageObject: SubtopicPageBackendDict
  ): void {
    this._setSubtopicPage(
      SubtopicPage.createFromBackendDict(newBackendSubtopicPageObject)
    );
  }

  private _updateStudyGuide(
    newBackendStudyGuideObject: StudyGuideBackendDict
  ): void {
    this._setStudyGuide(
      StudyGuide.createFromBackendDict(newBackendStudyGuideObject)
    );
  }

  private _setTopicRights(topicRights: TopicRights): void {
    this._topicRights.copyFromTopicRights(topicRights);
  }

  private _updateTopicRights(
    newBackendTopicRightsObject: TopicRightsBackendDict
  ): void {
    this._setTopicRights(
      TopicRights.createFromBackendDict(newBackendTopicRightsObject)
    );
  }

  private _setCanonicalStorySummaries(
    canonicalStorySummaries: StorySummaryBackendDict[]
  ): void {
    this._canonicalStorySummaries = canonicalStorySummaries.map(
      storySummaryDict => {
        return StorySummary.createFromBackendDict(storySummaryDict);
      }
    );
    this._storySummariesInitializedEventEmitter.emit();
  }

  private _setTopicWithNameExists(topicWithNameExists: boolean): void {
    this._topicWithNameExists = topicWithNameExists;
  }

  private _setTopicWithUrlFragmentExists(
    topicWithUrlFragmentExists: boolean
  ): void {
    this._topicWithUrlFragmentExists = topicWithUrlFragmentExists;
  }

  /**
   * Loads, or reloads, the topic stored by this service given a
   * specified topic ID. See setTopic() for more information on
   * additional behavior of this function.
   */
  loadTopic(topicId: string): void {
    this._topicIsLoading = true;
    this.loaderService.showLoadingScreen('Loading Topic Editor');
    let topicDataPromise =
      this.editableTopicBackendApiService.fetchTopicAsync(topicId);
    let storyDataPromise =
      this.editableTopicBackendApiService.fetchStoriesAsync(topicId);
    let topicRightsPromise =
      this.topicRightsBackendApiService.fetchTopicRightsAsync(topicId);
    Promise.all([topicDataPromise, storyDataPromise, topicRightsPromise]).then(
      ([
        newBackendTopicObject,
        canonicalStorySummaries,
        newBackendTopicRightsObject,
      ]) => {
        this._updateTopic(
          newBackendTopicObject.topicDict,
          newBackendTopicObject.skillIdToDescriptionDict
        );
        this._skillCreationIsAllowed =
          newBackendTopicObject.skillCreationIsAllowed;
        this._skillQuestionCountDict =
          newBackendTopicObject.skillQuestionCountDict;
        this._updateGroupedSkillSummaries(
          newBackendTopicObject.groupedSkillSummaries
        );
        this._updateGroupedSkillSummaries(
          newBackendTopicObject.groupedSkillSummaries
        );
        this._updateSkillIdToRubricsObject(
          newBackendTopicObject.skillIdToRubricsDict
        );
        this._updateClassroomUrlFragment(
          newBackendTopicObject.classroomUrlFragment
        );
        this._updateClassroomName(newBackendTopicObject.classroomName);
        this._updateCurriculumAdminUsernames(
          newBackendTopicObject.curriculumAdminUsernames
        );
        this._updateTopicRights(newBackendTopicRightsObject);
        this._setCanonicalStorySummaries(canonicalStorySummaries);
        this._topicIsLoading = false;
        this.loaderService.hideLoadingScreen();
      },
      error => {
        this.alertsService.addWarning(
          error || 'There was an error when loading the topic editor.'
        );
        this._topicIsLoading = false;
      }
    );
  }

  isQuestionEditorOpened(): boolean {
    return this._questionEditorOpened;
  }

  isNewQuestionEditor(): boolean {
    return this._newQuestionEditor;
  }

  getGroupedSkillSummaries(): GroupedSkillSummaryDict {
    return cloneDeep(this._groupedSkillSummaries);
  }

  getSkillQuestionCountDict(): object {
    return this._skillQuestionCountDict;
  }

  /**
   * Returns whether the topic name already exists on the server.
   */
  getTopicWithNameExists(): boolean {
    return this._topicWithNameExists;
  }

  /**
   * Returns whether the topic URL fragment already exists on the server.
   */
  getTopicWithUrlFragmentExists(): boolean {
    return this._topicWithUrlFragmentExists;
  }

  /**
   * Loads, or reloads, the subtopic page stored by this service given a
   * specified topic ID and subtopic ID.
   */
  loadSubtopicPage(topicId: string, subtopicId: number): void {
    let subtopicPageId = this._getSubtopicPageId(topicId, subtopicId);
    let pageIndex = this._getSubtopicPageIndex(subtopicPageId);
    if (pageIndex !== null) {
      this._subtopicPage = cloneDeep(this._cachedSubtopicPages[pageIndex]);
      this._subtopicPageLoadedEventEmitter.emit();
      return;
    }
    this.loaderService.showLoadingScreen('Loading Subtopic Editor');
    this.editableTopicBackendApiService
      .fetchSubtopicPageAsync(topicId, subtopicId)
      .then(
        newBackendSubtopicPageObject => {
          this._updateSubtopicPage(newBackendSubtopicPageObject);
          this.loaderService.hideLoadingScreen();
        },
        error => {
          this.alertsService.addWarning(
            error || 'There was an error when loading the topic.'
          );
        }
      );
  }

  /**
   * Loads, or reloads, the study guide stored by this service given a
   * specified topic ID and subtopic ID.
   */
  loadStudyGuide(topicId: string, subtopicId: number): void {
    let studyGuideId = this._getSubtopicPageId(topicId, subtopicId);
    let pageIndex = this._getStudyGuideIndex(studyGuideId);
    if (pageIndex !== null) {
      this._studyGuide = cloneDeep(this._cachedStudyGuides[pageIndex]);
      this.__studyGuideLoadedEventEmitter.emit();
      return;
    }
    this.loaderService.showLoadingScreen('Loading Subtopic Editor');
    this.editableTopicBackendApiService
      .fetchStudyGuideAsync(topicId, subtopicId)
      .then(
        newBackendStudyGuideObject => {
          this._updateStudyGuide(newBackendStudyGuideObject);
          this.loaderService.hideLoadingScreen();
        },
        error => {
          this.alertsService.addWarning(
            error || 'There was an error when loading the topic.'
          );
        }
      );
  }

  /**
   * Returns whether this service is currently attempting to load the
   * topic maintained by this service.
   */
  isLoadingTopic(): boolean {
    return this._topicIsLoading;
  }

  /**
   * Returns whether a topic has yet been loaded using either
   * loadTopic() or setTopic().
   */
  hasLoadedTopic(): boolean {
    return this._topicIsInitialized;
  }

  getSkillIdToRubricsObject(): Record<string, Rubric[]> {
    return this._skillIdToRubricsObject;
  }

  /**
   * Returns the current topic to be shared among the topic
   * editor. Please note any changes to this topic will be propogated
   * to all bindings to it. This topic object will be retained for the
   * lifetime of the editor. This function never returns null, though it may
   * return an empty topic object if the topic has not yet been
   * loaded for this editor instance.
   */
  getTopic(): Topic {
    return this._topic;
  }

  /**
   * Returns whether the user can create a skill via the topic editor.
   */
  isSkillCreationAllowed(): boolean {
    return this._skillCreationIsAllowed;
  }

  getCanonicalStorySummaries(): StorySummary[] {
    return this._canonicalStorySummaries;
  }

  /**
   * Returns the current subtopic page to be shared among the topic
   * editor. Please note any changes to this subtopic page will be
   * propogated to all bindings to it. This subtopic page object will be
   * retained for the lifetime of the editor. This function never returns
   * null, though it may return an empty subtopic page object if the topic
   * has not yet been loaded for this editor instance.
   */
  getSubtopicPage(): SubtopicPage {
    return this._subtopicPage;
  }

  /**
   * Returns the current study guide to be shared among the topic
   * editor. Please note any changes to this study guide will be
   * propogated to all bindings to it. This study guide object will be
   * retained for the lifetime of the editor. This function never returns
   * null, though it may return an empty study guide object if the topic
   * has not yet been loaded for this editor instance.
   */
  getStudyGuide(): StudyGuide {
    return this._studyGuide;
  }

  getCachedSubtopicPages(): SubtopicPage[] {
    return this._cachedSubtopicPages;
  }

  getCachedStudyGuides(): StudyGuide[] {
    return this._cachedStudyGuides;
  }

  /**
   * Returns the current topic rights to be shared among the topic
   * editor. Please note any changes to this topic rights will be
   * propogated to all bindings to it. This topic rights object will
   * be retained for the lifetime of the editor. This function never returns
   * null, though it may return an empty topic rights object if the
   * topic rights has not yet been loaded for this editor instance.
   */
  getTopicRights(): TopicRights {
    return this._topicRights;
  }

  /**
   * Sets the topic stored within this service, propogating changes to
   * all bindings to the topic returned by getTopic(). The first
   * time this is called it will fire a global event based on
   * onTopicInitialized. All subsequent
   * calls will similarly fire a onTopicReinitialized event.
   */
  setTopic(topic: Topic): void {
    this._setTopic(topic);
  }

  /**
   * Sets the updated subtopic page object in the correct position in the
   * _cachedSubtopicPages list.
   */
  setSubtopicPage(subtopicPage: SubtopicPage): void {
    let pageIndex = this._getSubtopicPageIndex(subtopicPage.getId());
    if (pageIndex !== null) {
      this._cachedSubtopicPages[pageIndex] = cloneDeep(subtopicPage);
      this._subtopicPage.copyFromSubtopicPage(subtopicPage);
    } else {
      this._setSubtopicPage(subtopicPage);
      this._newSubtopicPageIds.push(subtopicPage.getId());
    }
  }

  /**
   * Sets the updated study guide object in the correct position in the
   * _cachedStudyGuides list.
   */
  setStudyGuide(studyGuide: StudyGuide): void {
    let pageIndex = this._getStudyGuideIndex(studyGuide.getId());
    if (pageIndex !== null) {
      this._cachedStudyGuides[pageIndex] = cloneDeep(studyGuide);
      this._studyGuide.copyFromStudyGuide(studyGuide);
    } else {
      this._setStudyGuide(studyGuide);
      this._newStudyGuideIds.push(studyGuide.getId());
    }
  }

  /**
   * When the editor is opened (editorOpened is true),
   * assign the value of newQuestion to _newQuestionEditor,
   * and set _questionEditorOpened to true.
   * When the editor is closed (editorOpened is false),
   * both flags are set to false.
   */
  toggleQuestionEditor(
    editorOpened: boolean,
    newQuestion: boolean = false
  ): void {
    if (editorOpened) {
      this._newQuestionEditor = newQuestion;
      this._questionEditorOpened = true;
    } else {
      this._newQuestionEditor = false;
      this._questionEditorOpened = false;
    }

    this._questionEditorOpenedEventEmitter.emit();
  }

  deleteSubtopicPage(topicId: string, subtopicId: number): void {
    let subtopicPageId = this._getSubtopicPageId(topicId, subtopicId);
    let index = this._getSubtopicPageIndex(subtopicPageId);
    let newIndex = this._newSubtopicPageIds.indexOf(subtopicPageId);
    // If index is null, that means the corresponding subtopic page was
    // never loaded from the backend and not that the subtopic page doesn't
    // exist at all. So, not required to throw an error here.
    // Also, since newSubtopicPageIds will only have the ids of a subset of
    // the pages in the _subtopicPages array, the former need not be edited
    // either, in this case.
    if (index === null) {
      if (newIndex === -1) {
        return;
      }
    } else {
      this._cachedSubtopicPages.splice(index, 1);
    }
    // If the deleted subtopic page corresponded to a newly created
    // subtopic, then the 'subtopicId' part of the id of all subsequent
    // subtopic pages should be decremented to make it in sync with the
    // their corresponding subtopic ids.
    if (newIndex !== -1) {
      this._newSubtopicPageIds.splice(newIndex, 1);
      for (let i = 0; i < this._cachedSubtopicPages.length; i++) {
        let newSubtopicId = this._getSubtopicIdFromSubtopicPageId(
          this._cachedSubtopicPages[i].getId()
        );
        if (newSubtopicId > subtopicId) {
          newSubtopicId--;
          this._cachedSubtopicPages[i].setId(
            this._getSubtopicPageId(topicId, newSubtopicId)
          );
        }
      }
      for (let i = 0; i < this._newSubtopicPageIds.length; i++) {
        let newSubtopicId = this._getSubtopicIdFromSubtopicPageId(
          this._newSubtopicPageIds[i]
        );
        if (newSubtopicId > subtopicId) {
          newSubtopicId--;
          this._newSubtopicPageIds[i] = this._getSubtopicPageId(
            topicId,
            newSubtopicId
          );
        }
      }
    }
  }

  deleteStudyGuide(topicId: string, subtopicId: number): void {
    let studyGuideId = this._getSubtopicPageId(topicId, subtopicId);
    let index = this._getStudyGuideIndex(studyGuideId);
    let newIndex = this._newStudyGuideIds.indexOf(studyGuideId);
    // If index is null, that means the corresponding study guide was
    // never loaded from the backend and not that the study guide doesn't
    // exist at all. So, not required to throw an error here.
    // Also, since newStudyGuideIds will only have the ids of a subset of
    // the pages in the _studyGuides array, the former need not be edited
    // either, in this case.
    if (index === null) {
      if (newIndex === -1) {
        return;
      }
    } else {
      this._cachedStudyGuides.splice(index, 1);
    }
    // If the deleted study guide corresponded to a newly created
    // subtopic, then the 'subtopicId' part of the id of all subsequent
    // study guide should be decremented to make it in sync with the
    // their corresponding subtopic ids.
    if (newIndex !== -1) {
      this._newStudyGuideIds.splice(newIndex, 1);
      for (let i = 0; i < this._cachedStudyGuides.length; i++) {
        let newSubtopicId = this._getSubtopicIdFromStudyGuideId(
          this._cachedStudyGuides[i].getId()
        );
        if (newSubtopicId > subtopicId) {
          newSubtopicId--;
          this._cachedStudyGuides[i].setId(
            this._getSubtopicPageId(topicId, newSubtopicId)
          );
        }
      }
      for (let i = 0; i < this._newStudyGuideIds.length; i++) {
        let newSubtopicId = this._getSubtopicIdFromStudyGuideId(
          this._newStudyGuideIds[i]
        );
        if (newSubtopicId > subtopicId) {
          newSubtopicId--;
          this._newStudyGuideIds[i] = this._getSubtopicPageId(
            topicId,
            newSubtopicId
          );
        }
      }
    }
  }

  /**
   * Sets the topic rights stored within this service, propogating
   * changes to all bindings to the topic returned by
   * getTopicRights().
   */
  setTopicRights(topicRights: TopicRights): void {
    this._setTopicRights(topicRights);
  }

  /**
   * Attempts to save the current topic given a commit message. This
   * function cannot be called until after a topic has been initialized
   * in this service. Returns false if a save is not performed due to no
   * changes pending, or true if otherwise. This function, upon success,
   * will clear the UndoRedoService of pending changes. This function also
   * shares behavior with setTopic(), when it succeeds.
   */
  saveTopic(commitMessage: string, successCallback: () => void): boolean {
    if (!this._topicIsInitialized) {
      this.alertsService.fatalWarning(
        'Cannot save a topic before one is loaded.'
      );
    }

    // Don't attempt to save the topic if there are no changes pending.
    if (!this.undoRedoService.hasChanges()) {
      return false;
    }
    this._topicIsBeingSaved = true;
    this.editableTopicBackendApiService
      .updateTopicAsync(
        this._topic.getId(),
        this._topic.getVersion(),
        commitMessage,
        this.undoRedoService.getCommittableChangeList()
      )
      .then(
        topicBackendObject => {
          this._updateTopic(
            topicBackendObject.topicDict,
            topicBackendObject.skillIdToDescriptionDict
          );
          this._updateSkillIdToRubricsObject(
            topicBackendObject.skillIdToRubricsDict
          );
          let changeList = this.undoRedoService.getCommittableChangeList();
          for (let i = 0; i < changeList.length; i++) {
            if (
              changeList[i].cmd === 'delete_canonical_story' ||
              changeList[i].cmd === 'delete_additional_story'
            ) {
              this.editableStoryBackendApiService.deleteStoryAsync(
                (
                  changeList[i] as
                    | TopicDeleteAdditionalStoryChange
                    | TopicDeleteCanonicalStoryChange
                ).story_id
              );
            }
          }
          this.undoRedoService.clearChanges();
          // Saved guides must no longer be treated as newly created when
          // subsequent subtopics are deleted and their IDs are renumbered.
          this._newStudyGuideIds.length = 0;
          this._topicIsBeingSaved = false;
          if (successCallback) {
            successCallback();
          }
        },
        error => {
          this.alertsService.addWarning(
            error || 'There was an error when saving the topic.'
          );
          this._topicIsBeingSaved = false;
        }
      );
    return true;
  }

  /**
   * Returns whether this service is currently attempting to save the
   * topic maintained by this service.
   */
  isSavingTopic(): boolean {
    return this._topicIsBeingSaved;
  }

  get onTopicInitialized(): EventEmitter<void> {
    return this._topicInitializedEventEmitter;
  }

  get onTopicReinitialized(): EventEmitter<void> {
    return this._topicReinitializedEventEmitter;
  }

  get onQuestionEditorOpened(): EventEmitter<boolean> {
    return this._questionEditorOpenedEventEmitter;
  }

  /**
   * Returns the classroom url fragment if the topic is assigned to any
   * classroom, else null.
   */
  getClassroomUrlFragment(): string | null {
    return this._classroomUrlFragment;
  }

  /**
   * Returns the classroom name if the topic is assigned to any
   * classroom, else null.
   */
  getClassroomName(): string | null {
    return this._classroomName;
  }

  getCurriculumAdminUsernames(): string[] {
    return this._curriculumAdminUsernames;
  }

  /**
   * Retrieves the name of the skill associated with the given skill ID,
   * typically the skill whose question is currently being edited.
   * The skill description will always be present in allSkillSummaries,
   * but to ensure robustness, the skill ID will be displayed in case of a failure.
   */
  getSelectedSkillName(
    skillId: string,
    allSkillSummaries: ShortSkillSummary[]
  ): string {
    return (
      allSkillSummaries?.find(skill => skill.id === skillId)?.description ||
      skillId
    );
  }

  /**
   * Attempts to set the boolean variable _topicWithNameExists based
   * on the value returned by doesTopicWithNameExistAsync and
   * executes the success callback provided. No arguments are passed to the
   * success callback. Execution of the success callback indicates that the
   * async backend call was successful and that _topicWithNameExists
   * has been successfully updated.
   */
  updateExistenceOfTopicName(
    topicName: string,
    successCallback: () => void
  ): void {
    this.editableTopicBackendApiService
      .doesTopicWithNameExistAsync(topicName)
      .then(
        topicNameExists => {
          this._setTopicWithNameExists(topicNameExists);
          if (successCallback) {
            successCallback();
          }
        },
        error => {
          this.alertsService.addWarning(
            error ||
              'There was an error when checking if the topic name ' +
                'exists for another topic.'
          );
        }
      );
  }

  /**
   * Attempts to set the boolean variable _topicWithUrlFragmentExists based
   * on the value returned by doesTopicWithUrlFragmentExistAsync and
   * executes the success callback provided. No arguments are passed to the
   * success callback. Execution of the success callback indicates that the
   * async backend call was successful and that _topicWithUrlFragmentExists
   * has been successfully updated.
   */
  updateExistenceOfTopicUrlFragment(
    topicUrlFragment: string,
    successCallback: () => void,
    errorCallback: () => void
  ): void {
    this.editableTopicBackendApiService
      .doesTopicWithUrlFragmentExistAsync(topicUrlFragment)
      .then(
        topicUrlFragmentExists => {
          this._setTopicWithUrlFragmentExists(topicUrlFragmentExists);
          if (successCallback) {
            successCallback();
          }
        },
        errorResponse => {
          if (errorCallback) {
            errorCallback();
          }
          /**
           * This backend api service uses a HTTP link which is generated with
           * the help of inputted url fragment. So, whenever a url fragment is
           * entered against the specified reg-ex(or rules) wrong HTTP link is
           * generated and causes server to respond with 400 error. Because
           * server also checks for reg-ex match.
           */
          if (errorResponse.status !== 400) {
            this.alertsService.addWarning(
              errorResponse.message ||
                'There was an error when checking if the topic url fragment ' +
                  'exists for another topic.'
            );
          }
        }
      );
  }

  /**
   * Fetches all skills for the given skill IDs from the backend and
   * populates the cache. Should be called once when the topic is first
   * loaded. Validation can then be performed synchronously from the cache.
   */
  async prefetchSkills(skillIds: string[]): Promise<void> {
    if (this._prefetchPromise) {
      return this._prefetchPromise.then(() => this.prefetchSkills(skillIds));
    }
    this._prefetchPromise = (async () => {
      const toFetch = skillIds.filter(id => !this._cachedSkillsMap.has(id));
      const results = await Promise.all(
        toFetch.map(id =>
          this.skillBackendApiService.fetchSkillAsync(id).catch(() => null)
        )
      );
      toFetch.forEach((id, i) => {
        const result = results[i];
        if (result) {
          this._cachedSkillsMap.set(id, result);
        }
      });
      this._prefetchPromise = null;
    })();
    return this._prefetchPromise;
  }

  /**
   * Updates the skill cache incrementally when skills are added or removed
   * from the topic. Evicts skills no longer in the topic and fetches only
   * newly added skills. Should be called when an undo/redo change affects
   * the topic's skill list.
   */
  async updateSkillCache(skillIds: string[]): Promise<void> {
    for (const id of this._cachedSkillsMap.keys()) {
      if (!skillIds.includes(id)) {
        this._cachedSkillsMap.delete(id);
      }
    }
    const toFetch = skillIds.filter(id => !this._cachedSkillsMap.has(id));
    await Promise.all(
      toFetch.map(id =>
        this.skillBackendApiService
          .fetchSkillAsync(id)
          .then(data => this._cachedSkillsMap.set(id, data))
          .catch(() => null)
      )
    );
  }

  /**
   * Returns a list of validation issue strings for any skills in the topic
   * that have been superseded by another skill. Reads synchronously from
   * the cache populated by prefetchSkills() or updateSkillCache().
   */
  getSupersedingSkillIssues(skillIds: string[]): string[] {
    const issues: string[] = [];
    for (const skillId of skillIds) {
      const skillData = this._cachedSkillsMap.get(skillId);
      if (!skillData) {
        continue;
      }
      const supersedingSkillId = skillData.skill.getSupersedingSkillId();
      if (supersedingSkillId !== null) {
        issues.push(
          `The skill with id ${skillId} has superseding skill ${supersedingSkillId}`
        );
      }
    }
    return issues;
  }

  get onStorySummariesInitialized(): EventEmitter<void> {
    return this._storySummariesInitializedEventEmitter;
  }

  get onSubtopicPageLoaded(): EventEmitter<void> {
    return this._subtopicPageLoadedEventEmitter;
  }
  get onStudyGuideLoaded(): EventEmitter<void> {
    return this.__studyGuideLoadedEventEmitter;
  }
}
