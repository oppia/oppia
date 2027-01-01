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
 * @fileoverview Unit tests for the skills list component.
 */

import {EventEmitter} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {FormsModule} from '@angular/forms';
import {MatCardModule} from '@angular/material/card';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatRadioModule} from '@angular/material/radio';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {
  NgbModal,
  NgbModalOptions,
  NgbModalRef,
} from '@ng-bootstrap/ng-bootstrap';
import {MergeSkillModalComponent} from 'components/skill-selector/merge-skill-modal.component';
import {SkillSelectorComponent} from 'components/skill-selector/skill-selector.component';
import {
  AugmentedSkillSummary,
  AugmentedSkillSummaryBackendDict,
} from 'domain/skill/augmented-skill-summary.model';
import {SkillBackendApiService} from 'domain/skill/skill-backend-api.service';
import {EditableTopicBackendApiService} from 'domain/topic/editable-topic-backend-api.service';
import {CreatorTopicSummary} from 'domain/topic/creator-topic-summary.model';
import {TopicsAndSkillsDashboardBackendApiService} from 'domain/topics_and_skills_dashboard/topics-and-skills-dashboard-backend-api.service';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {AlertsService} from 'services/alerts.service';
import {AssignSkillToTopicModalComponent} from '../modals/assign-skill-to-topic-modal.component';
import {DeleteSkillModalComponent} from '../modals/delete-skill-modal.component';
import {
  TopicNameToTopicAssignments,
  UnassignSkillFromTopicsModalComponent,
} from '../modals/unassign-skill-from-topics-modal.component';
import {SelectTopicsComponent} from '../topic-selector/select-topics.component';
import {SkillsListComponent} from './skills-list.component';

describe('Skills List Component', () => {
  let fixture: ComponentFixture<SkillsListComponent>;
  let componentInstance: SkillsListComponent;
  let topicsAndSkillsDashboardBackendApiService: MockTopicsAndSkillsDashboardBackendApiService;
  let alertsService: AlertsService;
  let mockNgbModal: MockNgbModal;
  let mockSkillBackendApiService: MockSkillBackendApiService;
  let augmentedSkillSummaryBackendDict: AugmentedSkillSummaryBackendDict = {
    id: 'test_id',
    description: 'description',
    language_code: 'sadf',
    version: 10,
    misconception_count: 0,
    skill_model_created_on: 2,
    skill_model_last_updated: 3,
    topic_names: ['a'],
    classroom_names: ['a'],
  };
  let topicAssignmentsSummary: TopicNameToTopicAssignments = {
    topic1: {
      subtopicId: 12,
      topicVersion: 7,
      topicId: 'topic_id',
    },
  };

  class MockNgbModal {
    // Avoiding non-null assertion for modal below by suffixing '!' symbol.
    // It was done as the value of modal is not being initialized right away.
    // The modal is initialized to different values to test various components.
    modal!: string;
    success: boolean = true;
    cancelCallbackTopics: string[] | undefined = ['test_id', 'b', 'c'];
    open(
      content:
        | AssignSkillToTopicModalComponent
        | DeleteSkillModalComponent
        | MergeSkillModalComponent
        | UnassignSkillFromTopicsModalComponent,
      options: NgbModalOptions
    ) {
      if (this.modal === 'delete_skill') {
        return {
          componentInstance: {
            skillId: '',
          },
          result: {
            then: (successCallback: () => void, errorCallback: () => void) => {
              if (this.success) {
                successCallback();
              } else {
                errorCallback();
              }
              return {
                then: (callback: () => void) => {
                  callback();
                },
              };
            },
          },
        };
      } else if (this.modal === 'merge_skill') {
        return {
          componentInstance: {
            skillSummaries: null,
            skill: null,
            categorizedSkills: null,
            allowSkillsFromOtherTopics: null,
            untriagedSkillSummaries: null,
          },
          result: {
            then: (
              successCallback: (result: {
                skill: {};
                supersedingSkillId: string;
              }) => void,
              cancelCallback: () => void
            ) => {
              if (this.success) {
                successCallback({
                  skill: {},
                  supersedingSkillId: 'test_id',
                });
              } else {
                cancelCallback();
              }
            },
          },
        };
      } else if (this.modal === 'unassign_skill') {
        return {
          componentInstance: {
            skillId: '',
          },
          result: {
            then: (
              successCallback: (
                topicsToUnassign: TopicNameToTopicAssignments
              ) => void,
              cancelCallback: () => void
            ) => {
              if (this.success) {
                successCallback(topicAssignmentsSummary);
              } else {
                cancelCallback();
              }
            },
          },
        };
      } else if (this.modal === 'assign_skill_to_topic') {
        return {
          componentInstance: {
            topicSummaries: null,
          },
          result: {
            then: (
              successCallback: (skillsToAssign: string[]) => void,
              cancelCallback: (skillsToAssign?: string[]) => void
            ) => {
              if (this.success) {
                successCallback(['test_id', 'b', 'c']);
              } else {
                cancelCallback(this.cancelCallbackTopics);
              }
            },
          },
        };
      }
    }
  }

  class MockSkillBackendApiService {
    doesNotHaveSkillLinked: boolean = false;
    deleteSkillAsync(skillId: string) {
      return {
        then: (callb: () => void) => {
          callb();
          return {
            catch: (callback: (errorMessage: string) => void) => {
              if (this.doesNotHaveSkillLinked) {
                callback('does not have any skills linked');
              } else {
                callback('');
              }
            },
          };
        },
      };
    }
  }

  class MockTopicsAndSkillsDashboardBackendApiService {
    error: boolean = false;
    onTopicsAndSkillsDashboardReinitialized: EventEmitter<boolean> =
      new EventEmitter();

    mergeSkillsAsync(skillId: string, supersedingSkillId: string) {
      return {
        then: (
          successCallback: () => void,
          errorCallback: (errorMessage: {error: {error: string}}) => void
        ) => {
          if (this.error) {
            errorCallback({
              error: {
                error: 'error',
              },
            });
          } else {
            successCallback();
          }
        },
      };
    }
  }

  class MockEditableBackendApiService {
    updateTopicAsync(
      topicId: string,
      topicVersion: number,
      msg: string,
      changeList: []
    ) {
      return {
        then: (successCallback: () => void) => {
          successCallback();
          return {
            then: (successCallback: () => void) => {
              successCallback();
            },
          };
        },
      };
    }
  }

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        MatCardModule,
        MatCheckboxModule,
        MatRadioModule,
        MatProgressSpinnerModule,
        FormsModule,
      ],
      declarations: [
        SkillsListComponent,
        DeleteSkillModalComponent,
        UnassignSkillFromTopicsModalComponent,
        AssignSkillToTopicModalComponent,
        MergeSkillModalComponent,
        SelectTopicsComponent,
        SkillSelectorComponent,
      ],
      providers: [
        AlertsService,
        UrlInterpolationService,
        {
          provide: NgbModal,
          useClass: MockNgbModal,
        },
        {
          provide: EditableTopicBackendApiService,
          useClass: MockEditableBackendApiService,
        },
        {
          provide: SkillBackendApiService,
          useClass: MockSkillBackendApiService,
        },
        {
          provide: TopicsAndSkillsDashboardBackendApiService,
          useClass: MockTopicsAndSkillsDashboardBackendApiService,
        },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SkillsListComponent);
    componentInstance = fixture.componentInstance;
    componentInstance.skillSummaries = [];
    componentInstance.pageNumber = 0;
    componentInstance.itemsPerPage = 5;
    componentInstance.editableTopicSummaries = [];
    componentInstance.mergeableSkillSummaries = [];
    componentInstance.untriagedSkillSummaries = [];

    topicsAndSkillsDashboardBackendApiService = TestBed.inject(
      TopicsAndSkillsDashboardBackendApiService
    ) as unknown as jasmine.SpyObj<MockTopicsAndSkillsDashboardBackendApiService>;
    alertsService = TestBed.inject(AlertsService);
    alertsService = alertsService as unknown as jasmine.SpyObj<AlertsService>;
    mockNgbModal = TestBed.inject(
      NgbModal
    ) as unknown as jasmine.SpyObj<MockNgbModal>;
    mockSkillBackendApiService = TestBed.inject(
      SkillBackendApiService
    ) as unknown as jasmine.SpyObj<MockSkillBackendApiService>;
  });

  it('should create', () => {
    expect(componentInstance).toBeDefined();
  });

  it('should destroy', () => {
    spyOn(componentInstance.directiveSubscriptions, 'unsubscribe');
    componentInstance.ngOnDestroy();
    expect(
      componentInstance.directiveSubscriptions.unsubscribe
    ).toHaveBeenCalled();
  });

  it('should show edit options', () => {
    componentInstance.selectedIndex = 'test_index';
    expect(componentInstance.showEditOptions('test_index')).toBe(true);
    expect(componentInstance.showEditOptions('test')).toBe(false);
  });

  it('should change edit options', () => {
    componentInstance.selectedIndex = '';
    let skillId: string = 'test_id';
    componentInstance.changeEditOptions(skillId);
    expect(componentInstance.selectedIndex).toEqual(skillId);
    componentInstance.selectedIndex = 'other_id';
    componentInstance.changeEditOptions(skillId);
    expect(componentInstance.selectedIndex).toEqual(skillId);
    componentInstance.changeEditOptions(skillId);
    expect(componentInstance.selectedIndex).toEqual('');
    componentInstance.selectedIndex = skillId;
    componentInstance.changeEditOptions(null);
    expect(componentInstance.selectedIndex).toEqual('');
  });

  it('should get serial number for skill', () => {
    expect(componentInstance.getSerialNumberForSkill(5)).toEqual(6);
  });

  it('should get skill editor url', () => {
    expect(componentInstance.getSkillEditorUrl('test_id')).toEqual(
      '/skill_editor/test_id#/'
    );
  });

  it('should delete skill', fakeAsync(() => {
    mockNgbModal.modal = 'delete_skill';
    spyOn(
      topicsAndSkillsDashboardBackendApiService.onTopicsAndSkillsDashboardReinitialized,
      'emit'
    );
    spyOn(alertsService, 'addSuccessMessage');
    componentInstance.deleteSkill('skill_id');
    tick(500);
    expect(
      topicsAndSkillsDashboardBackendApiService
        .onTopicsAndSkillsDashboardReinitialized.emit
    ).toHaveBeenCalled();
    expect(alertsService.addSuccessMessage).toHaveBeenCalledWith(
      'The skill has been deleted.',
      1000
    );
    mockSkillBackendApiService.doesNotHaveSkillLinked = true;
    componentInstance.deleteSkill('skill_id');
    tick(500);
  }));

  it('should cancel delete skill modal', () => {
    mockNgbModal.modal = 'delete_skill';
    mockNgbModal.success = false;
    componentInstance.deleteSkill('test_skill');
  });

  it('should merge skill', fakeAsync(() => {
    mockNgbModal.modal = 'merge_skill';
    spyOn(
      topicsAndSkillsDashboardBackendApiService.onTopicsAndSkillsDashboardReinitialized,
      'emit'
    );
    spyOn(alertsService, 'addSuccessMessage');
    componentInstance.mergeSkill(
      AugmentedSkillSummary.createFromBackendDict(
        augmentedSkillSummaryBackendDict
      )
    );
    tick(300);
    expect(
      topicsAndSkillsDashboardBackendApiService
        .onTopicsAndSkillsDashboardReinitialized.emit
    ).toHaveBeenCalled();
    expect(alertsService.addSuccessMessage).toHaveBeenCalled();
    topicsAndSkillsDashboardBackendApiService.error = true;
    componentInstance.mergeSkill(
      AugmentedSkillSummary.createFromBackendDict(
        augmentedSkillSummaryBackendDict
      )
    );
  }));

  it('should handle cancel on merge skill modal', fakeAsync(() => {
    mockNgbModal.modal = 'merge_skill';
    mockNgbModal.success = false;
    componentInstance.mergeSkill(
      AugmentedSkillSummary.createFromBackendDict(
        augmentedSkillSummaryBackendDict
      )
    );
    tick();
  }));

  it('should unassign skill', fakeAsync(() => {
    mockNgbModal.modal = 'unassign_skill';
    let skillId: string = 'test_skill';
    spyOn(
      topicsAndSkillsDashboardBackendApiService.onTopicsAndSkillsDashboardReinitialized,
      'emit'
    );
    spyOn(alertsService, 'addSuccessMessage');
    componentInstance.unassignSkill(skillId);
    tick(500);
    expect(
      topicsAndSkillsDashboardBackendApiService
        .onTopicsAndSkillsDashboardReinitialized.emit
    ).toHaveBeenCalledWith(true);
    expect(alertsService.addSuccessMessage).toHaveBeenCalledWith(
      'The skill has been unassigned to the topic.',
      1000
    );
    mockNgbModal.success = false;
    componentInstance.unassignSkill('skill_id');
    tick();
  }));

  it('should assign skill to topic', fakeAsync(() => {
    mockNgbModal.modal = 'assign_skill_to_topic';
    componentInstance.editableTopicSummaries = [
      new CreatorTopicSummary(
        'test_id',
        'asd',
        1,
        2,
        3,
        4,
        23,
        'sadf',
        'asdf',
        12,
        21,
        123,
        23,
        true,
        true,
        false,
        'sad',
        'asdf',
        'asdf',
        'sdf',
        1,
        1,
        [5, 4],
        [3, 4]
      ),
    ];
    spyOn(
      topicsAndSkillsDashboardBackendApiService.onTopicsAndSkillsDashboardReinitialized,
      'emit'
    );
    spyOn(alertsService, 'addSuccessMessage');

    mockNgbModal.success = false;
    componentInstance.assignSkillToTopic(
      AugmentedSkillSummary.createFromBackendDict(
        augmentedSkillSummaryBackendDict
      )
    );

    tick(500);
    expect(
      (
        componentInstance.editableTopicSummaries[0] as CreatorTopicSummary & {
          isSelected: boolean;
        }
      ).isSelected
    ).toBe(false);
    mockNgbModal.cancelCallbackTopics = undefined;
    componentInstance.assignSkillToTopic(
      AugmentedSkillSummary.createFromBackendDict(
        augmentedSkillSummaryBackendDict
      )
    );
    tick(500);
    expect(alertsService.addSuccessMessage).not.toHaveBeenCalled();

    mockNgbModal.success = true;
    componentInstance.assignSkillToTopic(
      AugmentedSkillSummary.createFromBackendDict(
        augmentedSkillSummaryBackendDict
      )
    );
    tick(500);
    expect(
      topicsAndSkillsDashboardBackendApiService
        .onTopicsAndSkillsDashboardReinitialized.emit
    ).toHaveBeenCalledWith(true);
    expect(alertsService.addSuccessMessage).toHaveBeenCalledWith(
      'The skill has been assigned to the topic.'
    );
  }));

  it('should support keyboard-accessible More options menus and return focus on Escape across desktop and compact views', () => {
    const skillOne = AugmentedSkillSummary.createFromBackendDict({
      ...augmentedSkillSummaryBackendDict,
      id: 'skill_1',
      description: 'Add fractions',
      topic_names: [],
    });
    const skillTwo = AugmentedSkillSummary.createFromBackendDict({
      ...augmentedSkillSummaryBackendDict,
      id: 'skill_2',
      description: 'Multiply decimals',
      topic_names: ['Math'],
    });
    componentInstance.skillSummaries = [skillOne, skillTwo];
    componentInstance.editableTopicSummaries = [
      CreatorTopicSummary.createFromBackendDict({
        topic_model_created_on: 1,
        uncategorized_skill_count: 0,
        canonical_story_count: 0,
        id: 'topic_1',
        is_published: true,
        total_skill_count: 1,
        total_published_node_count: 0,
        can_edit_topic: true,
        can_edit_question: true,
        topic_model_last_updated: 1,
        additional_story_count: 0,
        name: 'Math',
        classroom: 'math',
        version: 1,
        description: 'Desc',
        subtopic_count: 0,
        language_code: 'en',
        url_fragment: 'math',
        thumbnail_filename: 'img.svg',
        thumbnail_bg_color: '#C6DCDA',
        total_upcoming_chapters_count: 0,
        total_overdue_chapters_count: 0,
        total_chapter_counts_for_each_story: [],
        published_chapter_counts_for_each_story: [],
      }),
    ];
    componentInstance.mergeableSkillSummaries = [skillTwo];
    componentInstance.userCanDeleteSkill = true;
    fixture.detectChanges();

    const unassignedBtn: HTMLButtonElement =
      fixture.nativeElement.querySelector('.skill-topic-unassigned');
    expect(unassignedBtn.tagName).toEqual('BUTTON');

    const desktopTriggers: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll(
        '.e2e-test-skill-edit-box button.skill-edit-box-icon'
      );
    const mobileTriggers: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll(
        '.e2e-test-mobile-skills-option button.skill-edit-box-icon'
      );
    expect(desktopTriggers.length).toEqual(2);
    expect(mobileTriggers.length).toEqual(2);
    expect(desktopTriggers[0].getAttribute('aria-label')).toEqual(
      'More options for skill Add fractions'
    );
    expect(desktopTriggers[1].getAttribute('aria-label')).toEqual(
      'More options for skill Multiply decimals'
    );
    expect(desktopTriggers[0].getAttribute('aria-expanded')).toEqual('false');

    const desktopTable = desktopTriggers[0].closest('table') as HTMLElement;
    const mobileList = mobileTriggers[0].closest(
      '.skills-list-mobile'
    ) as HTMLElement;
    desktopTable.style.display = 'table';
    mobileList.style.display = 'none';

    const desktopFocusSpy = spyOn(
      desktopTriggers[0],
      'focus'
    ).and.callThrough();
    const mobileFocusSpy = spyOn(mobileTriggers[1], 'focus').and.callThrough();

    desktopTriggers[0].click();
    fixture.detectChanges();
    expect(desktopTriggers[0].getAttribute('aria-expanded')).toEqual('true');
    expect(desktopTriggers[1].getAttribute('aria-expanded')).toEqual('false');

    expect(desktopTriggers[0].hasAttribute('aria-haspopup')).toBeFalse();
    const secondDesktopFocusSpy = spyOn(
      desktopTriggers[1],
      'focus'
    ).and.callThrough();

    // Activating skill B while skill A's options are open switches directly to B.
    desktopTriggers[1].click();
    fixture.detectChanges();
    expect(desktopTriggers[0].getAttribute('aria-expanded')).toEqual('false');
    expect(desktopTriggers[1].getAttribute('aria-expanded')).toEqual('true');

    const switchedMenu = fixture.nativeElement.querySelector(
      '.e2e-test-skill-edit-box .skill-edit-options'
    );
    expect(switchedMenu.getAttribute('role')).toBeNull();
    const switchedItems = switchedMenu.querySelectorAll('button');
    expect(switchedItems.length).toEqual(4);
    switchedItems[0].focus();
    expect(document.activeElement).toBe(switchedItems[0]);
    switchedItems[0].dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})
    );
    fixture.detectChanges();
    expect(desktopTriggers[1].getAttribute('aria-expanded')).toEqual('false');
    expect(secondDesktopFocusSpy).toHaveBeenCalled();
    expect(document.activeElement).toBe(desktopTriggers[1]);

    desktopTriggers[0].click();
    fixture.detectChanges();
    const desktopMenu = fixture.nativeElement.querySelector(
      '.e2e-test-skill-edit-box .skill-edit-options'
    );
    const desktopFirstAction = desktopMenu.querySelector(
      'button'
    ) as HTMLButtonElement;
    desktopFirstAction.focus();
    expect(document.activeElement).toBe(desktopFirstAction);
    desktopFirstAction.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})
    );
    fixture.detectChanges();
    expect(desktopFocusSpy).toHaveBeenCalled();
    expect(document.activeElement).toBe(desktopTriggers[0]);

    // Mouseleave restores focus when an action inside the menu has focus.
    desktopTriggers[0].click();
    fixture.detectChanges();
    const menuForHover = fixture.nativeElement.querySelector(
      '.e2e-test-skill-edit-box .skill-edit-options'
    ) as HTMLElement;
    const hoverAction = menuForHover.querySelector(
      'button'
    ) as HTMLButtonElement;
    hoverAction.focus();
    expect(document.activeElement).toBe(hoverAction);
    menuForHover.dispatchEvent(new MouseEvent('mouseleave'));
    fixture.detectChanges();
    expect(desktopTriggers[0].getAttribute('aria-expanded')).toEqual('false');
    expect(document.activeElement).toBe(desktopTriggers[0]);

    // Mouseleave does not steal focus when focus is already outside the menu.
    desktopTriggers[0].click();
    fixture.detectChanges();
    const menuForOutsideHover = fixture.nativeElement.querySelector(
      '.e2e-test-skill-edit-box .skill-edit-options'
    ) as HTMLElement;
    unassignedBtn.focus();
    expect(document.activeElement).toBe(unassignedBtn);
    menuForOutsideHover.dispatchEvent(new MouseEvent('mouseleave'));
    fixture.detectChanges();
    expect(desktopTriggers[0].getAttribute('aria-expanded')).toEqual('false');
    expect(document.activeElement).toBe(unassignedBtn);

    desktopTable.style.display = 'none';
    mobileList.style.display = 'block';

    mobileTriggers[1].click();
    fixture.detectChanges();
    expect(mobileTriggers[1].getAttribute('aria-expanded')).toEqual('true');
    const mobileMenu = fixture.nativeElement.querySelector(
      '.e2e-test-mobile-skills-option .skill-edit-options'
    );
    const mobileItems = mobileMenu.querySelectorAll('button');
    expect(mobileItems.length).toEqual(4);
    mobileItems[3].focus();
    expect(document.activeElement).toBe(mobileItems[3]);
    mobileItems[3].dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})
    );
    fixture.detectChanges();
    expect(mobileTriggers[1].getAttribute('aria-expanded')).toEqual('false');
    expect(mobileFocusSpy).toHaveBeenCalled();
    expect(document.activeElement).toBe(mobileTriggers[1]);
  });

  it('should restore focus to visible trigger when Delete Skill modal is dismissed', fakeAsync(() => {
    const skillOne = AugmentedSkillSummary.createFromBackendDict({
      ...augmentedSkillSummaryBackendDict,
      id: 'skill_1',
      description: 'Add fractions',
      topic_names: [],
    });
    componentInstance.skillSummaries = [skillOne];
    componentInstance.userCanDeleteSkill = true;
    fixture.detectChanges();

    const desktopTrigger: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.e2e-test-skill-edit-box button.skill-edit-box-icon'
      );
    const mobileTrigger: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.e2e-test-mobile-skills-option button.skill-edit-box-icon'
      );
    const desktopTable = desktopTrigger.closest('table') as HTMLElement;
    const mobileList = mobileTrigger.closest(
      '.skills-list-mobile'
    ) as HTMLElement;
    desktopTable.style.display = 'table';
    mobileList.style.display = 'none';

    const ngbModal = TestBed.inject(NgbModal);
    let rejectModal!: () => void;
    spyOn(ngbModal, 'open').and.callFake(() => {
      desktopTrigger.blur();
      return {
        componentInstance: {skillId: ''},
        result: new Promise((_resolve, reject) => {
          rejectModal = reject;
        }),
      } as NgbModalRef;
    });

    desktopTrigger.focus();
    desktopTrigger.click();
    fixture.detectChanges();
    const deleteBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.e2e-test-delete-skill-button'
    );
    deleteBtn.click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector(
        '.e2e-test-skill-edit-box .skill-edit-options'
      )
    ).toBeNull();

    // Simulate modal restoring focus to body before our dismissal handler runs.
    document.body.focus();
    rejectModal();
    tick();
    fixture.detectChanges();
    expect(document.activeElement).toBe(desktopTrigger);

    // Reopen and verify Escape still closes and keeps focus on the visible trigger.
    desktopTrigger.click();
    fixture.detectChanges();
    expect(desktopTrigger.getAttribute('aria-expanded')).toEqual('true');
    const reopenedMenu: HTMLElement = fixture.nativeElement.querySelector(
      '.e2e-test-skill-edit-box .skill-edit-options'
    );
    reopenedMenu.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
    fixture.detectChanges();
    expect(document.activeElement).toBe(desktopTrigger);

    // Simulate crossing the 768px breakpoint while Delete Skill is open.
    desktopTrigger.click();
    fixture.detectChanges();
    (
      fixture.nativeElement.querySelector(
        '.e2e-test-delete-skill-button'
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    desktopTable.style.display = 'none';
    mobileList.style.display = 'block';
    rejectModal();
    tick();
    fixture.detectChanges();
    expect(document.activeElement).toBe(mobileTrigger);
  }));

  it('should restore focus to visible skill control when Assign, Unassign, or Merge modals are dismissed across layouts', fakeAsync(() => {
    const skillOne = AugmentedSkillSummary.createFromBackendDict({
      ...augmentedSkillSummaryBackendDict,
      id: 'skill_1',
      description: 'Add fractions',
      topic_names: [],
    });
    const skillTwo = AugmentedSkillSummary.createFromBackendDict({
      ...augmentedSkillSummaryBackendDict,
      id: 'skill_2',
      description: 'Multiply decimals',
      topic_names: ['Math'],
    });
    componentInstance.skillSummaries = [skillOne, skillTwo];
    componentInstance.editableTopicSummaries = [
      CreatorTopicSummary.createFromBackendDict({
        topic_model_created_on: 1,
        uncategorized_skill_count: 0,
        canonical_story_count: 0,
        id: 'topic_1',
        is_published: true,
        total_skill_count: 1,
        total_published_node_count: 0,
        can_edit_topic: true,
        can_edit_question: true,
        topic_model_last_updated: 1,
        additional_story_count: 0,
        name: 'Math',
        classroom: 'math',
        version: 1,
        description: 'Desc',
        subtopic_count: 0,
        language_code: 'en',
        url_fragment: 'math',
        thumbnail_filename: 'img.svg',
        thumbnail_bg_color: '#C6DCDA',
        total_upcoming_chapters_count: 0,
        total_overdue_chapters_count: 0,
        total_chapter_counts_for_each_story: [],
        published_chapter_counts_for_each_story: [],
      }),
    ];
    componentInstance.mergeableSkillSummaries = [skillTwo];
    fixture.detectChanges();

    const desktopTriggers: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll(
        '.e2e-test-skill-edit-box button.skill-edit-box-icon'
      );
    const mobileTriggers: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll(
        '.e2e-test-mobile-skills-option button.skill-edit-box-icon'
      );
    const desktopTable = desktopTriggers[0].closest('table') as HTMLElement;
    const mobileList = mobileTriggers[0].closest(
      '.skills-list-mobile'
    ) as HTMLElement;
    const ngbModal = TestBed.inject(NgbModal);
    let rejectModal!: () => void;
    spyOn(ngbModal, 'open').and.callFake(() => {
      desktopTriggers[0].focus();
      return {
        componentInstance: {},
        result: new Promise((_resolve, reject) => {
          rejectModal = reject;
        }),
      } as NgbModalRef;
    });

    // Assign opened from UNASSIGNED button, viewport crosses <= 768px while open.
    desktopTable.style.display = 'table';
    mobileList.style.display = 'none';
    const unassignedBtn: HTMLButtonElement =
      fixture.nativeElement.querySelector('.skill-topic-unassigned');
    unassignedBtn.focus();
    unassignedBtn.click();
    expect(document.activeElement).toBe(desktopTriggers[0]);
    desktopTable.style.display = 'none';
    mobileList.style.display = 'block';
    rejectModal();
    tick();
    expect(document.activeElement).toBe(mobileTriggers[0]);

    // Unassign opened from visible menu item stays on opener when layout unchanged.
    desktopTable.style.display = 'table';
    mobileList.style.display = 'none';
    desktopTriggers[1].click();
    fixture.detectChanges();
    const unassignBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.e2e-test-unassign-skill-button'
    );
    unassignBtn.focus();
    unassignBtn.click();
    expect(document.activeElement).toBe(desktopTriggers[0]);
    rejectModal();
    tick();
    expect(document.activeElement).toBe(unassignBtn);

    // Merge crosses <= 768px while open and restores focus to mobile skill trigger.
    const mergeBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.e2e-test-merge-skills-button'
    );
    mergeBtn.focus();
    mergeBtn.click();
    desktopTable.style.display = 'none';
    mobileList.style.display = 'block';
    rejectModal();
    tick();
    expect(document.activeElement).toBe(mobileTriggers[1]);
  }));
});
