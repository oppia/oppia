// Copyright 2022 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for the story node editor.
 */

import {
  ChangeDetectorRef,
  Component,
  Input,
  OnDestroy,
  OnInit,
} from '@angular/core';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {AppConstants} from 'app.constants';
import {SelectSkillModalComponent} from 'components/skill-selector/select-skill-modal.component';
import {CuratedExplorationValidationService} from 'domain/exploration/curated-exploration-validation.service';
import {SkillBackendApiService} from 'domain/skill/skill-backend-api.service';
import {StoryUpdateService} from 'domain/story/story-update.service';
import {Story} from 'domain/story/story.model';
import {
  CategorizedSkills,
  TopicsAndSkillsDashboardBackendApiService,
} from 'domain/topics_and_skills_dashboard/topics-and-skills-dashboard-backend-api.service';
import {SkillSummary} from 'domain/skill/skill-summary.model';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {Subscription} from 'rxjs';
import {AlertsService} from 'services/alerts.service';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {PageTitleService} from 'services/page-title.service';
import {FocusManagerService} from 'services/stateful/focus-manager.service';
import {StoryEditorStateService} from '../services/story-editor-state.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {SchemaDefaultValue} from 'services/schema-default-value.service';

interface StoryNodeEditorFormSchema {
  type: 'html';
  ui_config: object;
}

@Component({
  selector: 'oppia-story-node-editor',
  templateUrl: './story-node-editor.component.html',
  styleUrls: ['./story-node-editor.component.css'],
})
export class StoryNodeEditorComponent implements OnInit, OnDestroy {
  @Input() nodeId!: string;
  @Input() outline!: string;
  @Input() description!: string;
  @Input() explorationId!: string | null;
  @Input() thumbnailFilename!: string;
  @Input() thumbnailBgColor!: string;
  @Input() outlineIsFinalized!: boolean;
  @Input() destinationNodeIds!: string[];
  @Input() prerequisiteSkillIds!: string[];
  @Input() acquiredSkillIds!: string[];
  @Input() plannedPublicationDateMsecs!: number;

  MAX_CHARS_IN_EXPLORATION_TITLE = AppConstants.MAX_CHARS_IN_EXPLORATION_TITLE;
  MAX_CHARS_IN_CHAPTER_DESCRIPTION =
    AppConstants.MAX_CHARS_IN_CHAPTER_DESCRIPTION;
  chapterPreviewCardIsShown = false;
  mainChapterCardIsShown = true;
  // The exploration ID is shown as a view-only link to the exploration
  // editor, and the input field is only shown while it is being edited (or
  // when no exploration is linked yet), so that the link never shows an ID
  // that differs from the one in the input field.
  explorationIdEditorIsShown = false;
  chapterOutlineButtonsAreShown = false;
  acquiredSkillIdToSummaryMap: Record<string, string> = {};
  prerequisiteSkillIdToSummaryMap: Record<string, string> = {};
  chapterOutlineIsShown: boolean = false;
  chapterTodoCardIsShown: boolean = false;
  prerequisiteSkillIsShown: boolean = false;
  acquiredSkillIsShown = false;
  explorationIdPattern = /^[a-zA-Z0-9_-]+$/;
  expIdCanBeSaved = true;

  story!: Story;
  storyNodeIds!: string[];
  nodeIdToTitleMap!: Record<string, string>;
  skillInfoHasLoaded = false;
  allowedBgColors = AppConstants.ALLOWED_THUMBNAIL_BG_COLORS.chapter;
  currentTitle!: string;
  editableTitle!: string;
  currentDescription!: string;
  editableDescription!: string;
  editableThumbnailFilename!: string;
  editableThumbnailBgColor!: string;
  oldOutline!: string;
  editableOutline!: string;
  currentExplorationId!: string | null;
  expIdIsValid!: boolean;
  invalidExpErrorIsShown!: boolean;
  nodeTitleEditorIsShown!: boolean;
  plannedPublicationDate!: Date | null;
  editablePlannedPublicationDate!: Date | null;
  plannedPublicationDateIsInPast: boolean = false;

  OUTLINE_SCHEMA: StoryNodeEditorFormSchema = {
    type: 'html',
    ui_config: {
      rte_component_config_id: 'ALL_COMPONENTS',
      startupFocusEnabled: false,
      rows: 100,
    },
  };

  private _categorizedSkills: CategorizedSkills = {};
  private _untriagedSkillSummaries: SkillSummary[] = [];

  subscriptions = new Subscription();
  newNodeId!: string | null;
  availableNodes!: {id: string; text: string}[];

  constructor(
    private alertsService: AlertsService,
    private curatedExplorationValidationService: CuratedExplorationValidationService,
    private changeDetectorRef: ChangeDetectorRef,
    private focusManagerService: FocusManagerService,
    private ngbModal: NgbModal,
    private pageTitleService: PageTitleService,
    private skillBackendApiService: SkillBackendApiService,
    private storyEditorStateService: StoryEditorStateService,
    private storyUpdateService: StoryUpdateService,
    private topicsAndSkillsDashboardBackendApiService: TopicsAndSkillsDashboardBackendApiService,
    private windowDimensionsService: WindowDimensionsService,
    private platformFeatureService: PlatformFeatureService,
    private urlInterpolationService: UrlInterpolationService
  ) {}

  isSerialChapterFeatureFlagEnabled(): boolean {
    return this.platformFeatureService.status
      .SerialChapterLaunchCurriculumAdminView.isEnabled;
  }

  // This is a method (instead of a reference to the service method) so that
  // the service method is called on the service, since it reads the
  // publication status from the service instance.
  isStoryPublished(): boolean {
    return this.storyEditorStateService.isStoryPublished();
  }

  private _init(): void {
    this.story = this.storyEditorStateService.getStory();
    this.storyNodeIds = this.story.getStoryContents().getNodeIds();
    this.nodeIdToTitleMap = this.story
      .getStoryContents()
      .getNodeIdsToTitleMap(this.storyNodeIds);
    this.skillInfoHasLoaded = false;

    this._recalculateAvailableNodes();

    this.topicsAndSkillsDashboardBackendApiService
      .fetchDashboardDataAsync()
      .then(response => {
        this._categorizedSkills = response.categorizedSkillsDict;
        this._untriagedSkillSummaries = response.untriagedSkillSummaries;
        this.skillInfoHasLoaded = true;
      });

    this.getSkillsDescription(
      this.prerequisiteSkillIds,
      this.prerequisiteSkillIdToSummaryMap
    );
    this.getSkillsDescription(
      this.acquiredSkillIds,
      this.acquiredSkillIdToSummaryMap
    );

    this.currentTitle = this.nodeIdToTitleMap[this.nodeId];
    this.pageTitleService.setNavbarSubtitleForMobileView(this.currentTitle);
    this.editableTitle = this.currentTitle;
    this.currentDescription = this.description;
    this.editableDescription = this.currentDescription;
    this.editableThumbnailFilename = this.thumbnailFilename;
    this.editableThumbnailBgColor = this.thumbnailBgColor;
    this.oldOutline = this.outline;
    this.editableOutline = this.outline;
    this.currentExplorationId = this.explorationId;
    this.explorationIdEditorIsShown = !this.currentExplorationId;
    this.expIdIsValid = true;
    this.invalidExpErrorIsShown = false;
    this.nodeTitleEditorIsShown = false;
    this.plannedPublicationDate = this.plannedPublicationDateMsecs
      ? new Date(this.plannedPublicationDateMsecs)
      : null;
    this.editablePlannedPublicationDate = this.plannedPublicationDate;

    this.updateCurrentNodeIsPublishable();
  }

  getSkillEditorUrl(skillId: string): string {
    return '/skill_editor/' + skillId;
  }

  getExplorationEditorUrl(explorationId: string): string {
    return this.urlInterpolationService.interpolateUrl(
      '/create/<exploration_id>',
      {exploration_id: explorationId}
    );
  }

  getSkillsDescription(
    skillIds: string[],
    targetSkillIdToSummaryMap: {[key: string]: string}
  ): void {
    if (skillIds && skillIds.length > 0) {
      this.skillBackendApiService.fetchMultiSkillsAsync(skillIds).then(
        response => {
          for (let skill of response) {
            targetSkillIdToSummaryMap[skill._id] = skill._description;
          }
        },
        error => {
          this.alertsService.addWarning('');
        }
      );
    }
  }

  checkCanSaveExpId(): void {
    this.expIdCanBeSaved =
      (this.explorationId &&
        this.explorationIdPattern.test(this.explorationId)) ||
      !this.explorationId;
    this.invalidExpErrorIsShown = false;
  }

  updateTitle(newTitle: string): void {
    if (newTitle !== this.currentTitle) {
      let titleIsValid = true;

      for (let idx in this.story.getStoryContents().getNodes()) {
        let node = this.story.getStoryContents().getNodes()[idx];
        if (node.getTitle() === newTitle) {
          titleIsValid = false;
          this.alertsService.addInfoMessage(
            'A chapter already exists with given title.',
            5000
          );
        }
      }

      if (titleIsValid) {
        this.storyUpdateService.setStoryNodeTitle(
          this.story,
          this.nodeId,
          newTitle
        );
        this.currentTitle = newTitle;
        this.updateCurrentNodeIsPublishable();
      }
    }
  }

  updateDescription(newDescription: string): void {
    if (newDescription !== this.currentDescription) {
      this.storyUpdateService.setStoryNodeDescription(
        this.story,
        this.nodeId,
        newDescription
      );
      this.currentDescription = newDescription;
      this.updateCurrentNodeIsPublishable();
    }
  }

  setEditablePlannedPublicationDate(dateString: string): void {
    // The value accessor of a date input emits the raw 'yyyy-MM-dd' string
    // held by the DOM element, so it is converted here to keep the type of
    // 'editablePlannedPublicationDate' accurate.
    this.editablePlannedPublicationDate = dateString
      ? new Date(dateString)
      : null;
  }

  updatePlannedPublicationDate(newPlannedPublicationDate: Date | null): void {
    if (newPlannedPublicationDate !== this.plannedPublicationDate) {
      if (newPlannedPublicationDate) {
        let currentDateTime = new Date();
        if (newPlannedPublicationDate.getTime() < currentDateTime.getTime()) {
          this.plannedPublicationDateIsInPast = true;
          if (this.plannedPublicationDate) {
            this.storyUpdateService.setStoryNodePlannedPublicationDateMsecs(
              this.story,
              this.nodeId,
              null
            );
          }
          this.plannedPublicationDate = null;
          this.editablePlannedPublicationDate = null;
          return;
        } else if (
          this.plannedPublicationDate === null ||
          this.plannedPublicationDate.getTime() !==
            newPlannedPublicationDate.getTime()
        ) {
          this.storyUpdateService.setStoryNodePlannedPublicationDateMsecs(
            this.story,
            this.nodeId,
            newPlannedPublicationDate.getTime()
          );
          this.plannedPublicationDate = newPlannedPublicationDate;
          this.plannedPublicationDateIsInPast = false;
        }
      } else {
        this.storyUpdateService.setStoryNodePlannedPublicationDateMsecs(
          this.story,
          this.nodeId,
          null
        );
        this.plannedPublicationDate = null;
        this.plannedPublicationDateIsInPast = false;
      }
    }

    this.updateCurrentNodeIsPublishable();
  }

  updateThumbnailFilename(newThumbnailFilename: string): void {
    if (newThumbnailFilename !== this.editableThumbnailFilename) {
      this.storyUpdateService.setStoryNodeThumbnailFilename(
        this.story,
        this.nodeId,
        newThumbnailFilename
      );
      this.updateCurrentNodeIsPublishable();
    }
  }

  updateThumbnailBgColor(newThumbnailBgColor: string): void {
    if (newThumbnailBgColor !== this.editableThumbnailBgColor) {
      this.storyUpdateService.setStoryNodeThumbnailBgColor(
        this.story,
        this.nodeId,
        newThumbnailBgColor
      );
      this.editableThumbnailBgColor = newThumbnailBgColor;
      this.updateCurrentNodeIsPublishable();
    }
  }

  updateCurrentNodeIsPublishable(): void {
    if (
      this.currentTitle &&
      this.currentDescription &&
      this.explorationId &&
      (this.editableThumbnailBgColor || this.editableThumbnailFilename) &&
      this.outlineIsFinalized &&
      this.plannedPublicationDate &&
      this.acquiredSkillIds &&
      this.acquiredSkillIds.length > 0
    ) {
      this.storyEditorStateService.setCurrentNodeAsPublishable(true);
    } else {
      this.storyEditorStateService.setCurrentNodeAsPublishable(false);
    }
  }

  viewNodeEditor(nodeId: string): void {
    this.storyEditorStateService.onViewStoryNodeEditor.emit(nodeId);
  }

  canFinalize(): boolean {
    return this.editableOutline?.trim().length > 0;
  }

  finalizeOutline(): void {
    if (!this.editableOutline || this.editableOutline.trim().length === 0) {
      this.storyUpdateService.unfinalizeStoryNodeOutline(
        this.story,
        this.nodeId
      );
      this.outlineIsFinalized = false;
    } else {
      this.storyUpdateService.finalizeStoryNodeOutline(this.story, this.nodeId);
      this.outlineIsFinalized = true;
    }
    this.updateCurrentNodeIsPublishable();
  }

  // The input field stays open when the new ID is rejected, so that the user
  // can fix it. Otherwise, the exploration is shown as a link again (or the
  // empty input field is kept, if the exploration was removed).
  updateExplorationId(explorationId: string | null): void {
    if (this.storyEditorStateService.isStoryPublished()) {
      if (explorationId === '' || explorationId === null) {
        this.alertsService.addInfoMessage(
          'You cannot remove an exploration from a published story.',
          5000
        );
        return;
      }

      this.curatedExplorationValidationService
        .isExpPublishedAsync(explorationId)
        .then(expIdIsValid => {
          this.expIdIsValid = expIdIsValid;

          if (this.expIdIsValid) {
            this.storyUpdateService.setStoryNodeExplorationId(
              this.story,
              this.nodeId,
              explorationId
            );
            this.currentExplorationId = explorationId;
            this.explorationIdEditorIsShown = false;
            this.restoreExplorationIdFocus();
          } else {
            this.invalidExpErrorIsShown = true;
          }
        });
    } else {
      if (explorationId === '') {
        this.alertsService.addInfoMessage(
          'Please click the delete icon to remove an exploration ' +
            'from the story.',
          5000
        );
        return;
      }

      this.storyUpdateService.setStoryNodeExplorationId(
        this.story,
        this.nodeId,
        explorationId
      );
      this.currentExplorationId = explorationId;
      this.explorationIdEditorIsShown = explorationId === null;
      this.restoreExplorationIdFocus();
      if (explorationId === null) {
        // Like Cancel, clear the validation state of the discarded draft, so
        // that the empty input field doesn't show a stale error.
        this.explorationId = null;
        this.expIdCanBeSaved = true;
        this.invalidExpErrorIsShown = false;
      }
    }
  }

  removePrerequisiteSkillId(skillId: string): void {
    this.storyUpdateService.removePrerequisiteSkillIdFromNode(
      this.story,
      this.nodeId,
      skillId
    );
  }

  addPrerequisiteSkillId(): void {
    let sortedSkillSummaries = this.storyEditorStateService.getSkillSummaries();
    let allowSkillsFromOtherTopics = true;
    let skillsInSameTopicCount = 0;
    let modalRef: NgbModalRef = this.ngbModal.open(SelectSkillModalComponent, {
      backdrop: 'static',
      windowClass: 'skill-select-modal',
      size: 'xl',
    });

    modalRef.componentInstance.skillSummaries = sortedSkillSummaries;
    modalRef.componentInstance.skillsInSameTopicCount = skillsInSameTopicCount;
    modalRef.componentInstance.categorizedSkills = this._categorizedSkills;
    modalRef.componentInstance.allowSkillsFromOtherTopics =
      allowSkillsFromOtherTopics;
    modalRef.componentInstance.untriagedSkillSummaries =
      this._untriagedSkillSummaries;
    modalRef.componentInstance.activeTopicId =
      this.story.getCorrespondingTopicId();

    modalRef.result.then(
      summary => {
        try {
          this.prerequisiteSkillIdToSummaryMap[summary.id] =
            summary.description;
          this.storyUpdateService.addPrerequisiteSkillIdToNode(
            this.story,
            this.nodeId,
            summary.id
          );
          // The catch parameter type can only be any or unknown. The type
          // 'unknown' is safer than type 'any' because it reminds us
          // that we need to performsome sorts of type-checks before
          // operating on our values.
        } catch (err: unknown) {
          if (err instanceof Error) {
            this.alertsService.addInfoMessage(err.message, 5000);
          }
        }
      },
      () => {
        // Note to developers:
        // This callback is triggered when the Cancel button is clicked.
        // No further action is needed.
      }
    );
  }

  addAcquiredSkillId(): void {
    let sortedSkillSummaries = this.storyEditorStateService.getSkillSummaries();
    let allowSkillsFromOtherTopics = false;
    let skillsInSameTopicCount = 0;
    let topicName = this.storyEditorStateService.getTopicName();
    let categorizedSkillsInTopic: {
      [key: string]: CategorizedSkills[string];
    } = {};
    if (this._categorizedSkills[topicName]) {
      categorizedSkillsInTopic[topicName] = this._categorizedSkills[topicName];
    }
    let modalRef: NgbModalRef = this.ngbModal.open(SelectSkillModalComponent, {
      backdrop: 'static',
      windowClass: 'skill-select-modal',
      size: 'xl',
    });

    modalRef.componentInstance.skillSummaries = sortedSkillSummaries;
    modalRef.componentInstance.skillsInSameTopicCount = skillsInSameTopicCount;
    modalRef.componentInstance.categorizedSkills = categorizedSkillsInTopic;
    modalRef.componentInstance.allowSkillsFromOtherTopics =
      allowSkillsFromOtherTopics;
    modalRef.componentInstance.untriagedSkillSummaries =
      this._untriagedSkillSummaries;
    modalRef.componentInstance.activeTopicId =
      this.story.getCorrespondingTopicId();

    modalRef.result.then(
      summary => {
        try {
          this.acquiredSkillIdToSummaryMap[summary.id] = summary.description;
          this.storyUpdateService.addAcquiredSkillIdToNode(
            this.story,
            this.nodeId,
            summary.id
          );
        } catch (err) {
          this.alertsService.addInfoMessage(
            'Given skill is already an acquired skill',
            5000
          );
        }
      },
      () => {
        // Note to developers:
        // This callback is triggered when the Cancel button is clicked.
        // No further action is needed.
      }
    );
  }

  removeAcquiredSkillId(skillId: string): void {
    this.storyUpdateService.removeAcquiredSkillIdFromNode(
      this.story,
      this.nodeId,
      skillId
    );
  }

  unfinalizeOutline(): void {
    this.storyUpdateService.unfinalizeStoryNodeOutline(this.story, this.nodeId);
    this.outlineIsFinalized = false;
    this.updateCurrentNodeIsPublishable();
  }

  openNodeTitleEditor(): void {
    this.nodeTitleEditorIsShown = true;
  }

  closeNodeTitleEditor(): void {
    this.nodeTitleEditorIsShown = false;
  }

  isOutlineModified(outline: string): boolean {
    return this.oldOutline !== outline;
  }

  updateOutline(newOutline: string): void {
    if (this.isOutlineModified(newOutline)) {
      this.storyUpdateService.setStoryNodeOutline(
        this.story,
        this.nodeId,
        newOutline
      );
      this.oldOutline = newOutline;
    }
  }

  togglePreview(): void {
    this.chapterPreviewCardIsShown = !this.chapterPreviewCardIsShown;
  }

  togglePrerequisiteSkillsList(): void {
    if (this.windowDimensionsService.isWindowNarrow()) {
      this.prerequisiteSkillIsShown = !this.prerequisiteSkillIsShown;
    }
  }

  toggleChapterOutline(): void {
    if (this.windowDimensionsService.isWindowNarrow()) {
      this.chapterOutlineIsShown = !this.chapterOutlineButtonsAreShown;
    }
  }

  toggleAcquiredSkillsList(): void {
    if (this.windowDimensionsService.isWindowNarrow()) {
      this.acquiredSkillIsShown = !this.acquiredSkillIsShown;
    }
  }

  toggleChapterCard(): void {
    if (this.windowDimensionsService.isWindowNarrow()) {
      this.mainChapterCardIsShown = !this.mainChapterCardIsShown;
    }
  }

  toggleChapterTodoCard(): void {
    if (this.windowDimensionsService.isWindowNarrow()) {
      this.chapterTodoCardIsShown = !this.chapterTodoCardIsShown;
    }
  }

  // An empty input field counts as "no exploration".
  isExplorationIdChanged(): boolean {
    return (this.explorationId || null) !== (this.currentExplorationId || null);
  }

  // The ID is checked again here because pressing Enter can submit the form
  // before the Save button's disabled state is updated on (change).
  submitExplorationId(): void {
    this.checkCanSaveExpId();
    if (!this.expIdCanBeSaved) {
      this.invalidExpErrorIsShown = true;
      return;
    }
    // The input field gives an empty string (not null) when it is cleared,
    // since an exploration is only removed with the delete button.
    if (this.explorationId === null || !this.isExplorationIdChanged()) {
      return;
    }
    this.updateExplorationId(this.explorationId);
  }

  openExplorationIdEditor(): void {
    this.explorationIdEditorIsShown = true;
    this.focusManagerService.setFocus('storyNodeExplorationId');
  }

  // Discards the unsaved changes in the input field, and shows the linked
  // exploration again. If no exploration is linked, the (now empty) input
  // field is kept, since there is no link to show.
  cancelExplorationIdEdit(): void {
    this.explorationId = this.currentExplorationId;
    this.expIdCanBeSaved = true;
    this.invalidExpErrorIsShown = false;
    this.explorationIdEditorIsShown = !this.currentExplorationId;
    this.restoreExplorationIdFocus();
  }

  // Called when the form closes after Save or Cancel, and after delete (which
  // keeps the form open but removes the delete button). The used button is no
  // longer in the DOM, so the focus moves to the edit button, or to the input
  // field if it is still shown, instead of falling back to the document.
  restoreExplorationIdFocus(): void {
    this.focusManagerService.setFocus(
      this.explorationIdEditorIsShown
        ? 'storyNodeExplorationId'
        : 'storyNodeExplorationIdEditButton'
    );
  }

  updateLocalEditableOutline($event: SchemaDefaultValue): void {
    // The schema type of the outline editor is 'html', so the emitted
    // value is always a string.
    if (typeof $event === 'string' && this.editableOutline !== $event) {
      this.editableOutline = $event;
      if (!this.chapterOutlineButtonsAreShown && $event) {
        this.toggleChapterOutlineButtons();
      }
      this.changeDetectorRef.detectChanges();
    }
  }

  toggleChapterOutlineButtons(): void {
    this.chapterOutlineButtonsAreShown = !this.chapterOutlineButtonsAreShown;
  }

  _recalculateAvailableNodes(): void {
    this.newNodeId = null;
    this.availableNodes = [];
    let linearNodesList = this.story.getStoryContents().getLinearNodesList();

    let linearNodeIds = linearNodesList.map(node => node.getId());

    for (let i = 0; i < this.storyNodeIds.length; i++) {
      if (this.storyNodeIds[i] === this.nodeId) {
        continue;
      }

      if (this.destinationNodeIds.indexOf(this.storyNodeIds[i])) {
        continue;
      }

      if (linearNodeIds.indexOf(this.storyNodeIds[i]) === -1) {
        this.availableNodes.push({
          id: this.storyNodeIds[i],
          text: this.nodeIdToTitleMap[this.storyNodeIds[i]],
        });
      }
    }
  }

  ngOnInit(): void {
    this.pageTitleService.setNavbarTitleForMobileView('Chapter Editor');
    this.chapterOutlineIsShown = !this.windowDimensionsService.isWindowNarrow();
    this.chapterTodoCardIsShown =
      !this.windowDimensionsService.isWindowNarrow();
    this.prerequisiteSkillIsShown =
      !this.windowDimensionsService.isWindowNarrow();
    this.acquiredSkillIsShown = !this.windowDimensionsService.isWindowNarrow();

    this.subscriptions.add(
      this.storyEditorStateService.onStoryInitialized.subscribe(() =>
        this._init()
      )
    );

    this.subscriptions.add(
      this.storyEditorStateService.onStoryReinitialized.subscribe(() =>
        this._init()
      )
    );

    this.subscriptions.add(
      this.storyEditorStateService.onRecalculateAvailableNodes.subscribe(() =>
        this._recalculateAvailableNodes()
      )
    );

    this._init();

    // The setTimeout is required because at execution time,
    // the element may not be present in the DOM yet.Thus it ensure
    // that the element is visible before focussing.
    setTimeout(() => {
      this.focusManagerService.setFocusWithoutScroll('storyNodeDesc');
    }, 0);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }
}
