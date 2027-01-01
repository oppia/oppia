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
 * @fileoverview Unit tests for the Topic List Component.
 */

import {CommonModule} from '@angular/common';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {MatCardModule} from '@angular/material/card';
import {
  NgbModal,
  NgbModalModule,
  NgbModalRef,
  NgbTooltipModule,
} from '@ng-bootstrap/ng-bootstrap';
import {EditableTopicBackendApiService} from 'domain/topic/editable-topic-backend-api.service';
import {TopicsAndSkillsDashboardBackendApiService} from 'domain/topics_and_skills_dashboard/topics-and-skills-dashboard-backend-api.service';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {AlertsService} from 'services/alerts.service';
import {DeleteTopicModalComponent} from '../modals/delete-topic-modal.component';
import {TopicsListComponent} from './topics-list.component';
import {PlatformFeatureService} from '../../../services/platform-feature.service';
import {CreatorTopicSummary} from 'domain/topic/creator-topic-summary.model';
import constants from 'assets/constants';

class MockPlatformFeatureService {
  status = {
    SerialChapterLaunchCurriculumAdminView: {
      isEnabled: false,
    },
  };
}

describe('Topics List Component', () => {
  let fixture: ComponentFixture<TopicsListComponent>;
  let componentInstance: TopicsListComponent;
  let urlInterpolationService: UrlInterpolationService;
  let alertsService: AlertsService;
  let editableTopicBackendApiService: MockEditableBackendApiService;
  let topicsAndSkillsDashboardBackendApiService: TopicsAndSkillsDashboardBackendApiService;
  let mockPlatformFeatureService = new MockPlatformFeatureService();
  let mockNgbModal: MockNgbModal;
  const topicId: string = 'topicId';
  const topicName: string = 'topic_name';

  class MockNgbRef {
    success: boolean = true;
    componentInstance = {
      topiceName: '',
    };

    result = {
      then: (successCallback: () => void, cancelCallback: () => void) => {
        if (this.success) {
          successCallback();
        } else {
          cancelCallback();
        }
      },
    };
  }

  class MockNgbModal {
    modalRef: MockNgbRef = new MockNgbRef();
    open(content: string, options: string[]): MockNgbRef {
      return this.modalRef;
    }
  }

  class MockEditableBackendApiService {
    success: boolean = true;
    message: string = '';
    deleteTopicAsync(topicId: string): object {
      return {
        then: (
          successCallback: (status: number) => void,
          errorCallback: (error: string) => void
        ) => {
          if (this.success) {
            successCallback(123);
          } else {
            errorCallback(this.message);
          }
        },
      };
    }
  }

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        NgbModalModule,
        NgbTooltipModule,
        HttpClientTestingModule,
        CommonModule,
        MatCardModule,
      ],
      declarations: [TopicsListComponent, DeleteTopicModalComponent],
      providers: [
        AlertsService,
        {
          provide: EditableTopicBackendApiService,
          useClass: MockEditableBackendApiService,
        },
        TopicsAndSkillsDashboardBackendApiService,
        UrlInterpolationService,
        {
          provide: NgbModal,
          useClass: MockNgbModal,
        },
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TopicsListComponent);
    componentInstance = fixture.componentInstance;
    fixture.detectChanges();
    urlInterpolationService = TestBed.inject(UrlInterpolationService);
    urlInterpolationService =
      urlInterpolationService as unknown as jasmine.SpyObj<UrlInterpolationService>;
    alertsService = TestBed.inject(AlertsService);
    alertsService = alertsService as unknown as jasmine.SpyObj<AlertsService>;
    editableTopicBackendApiService = TestBed.inject(
      EditableTopicBackendApiService
    ) as unknown as MockEditableBackendApiService;
    mockNgbModal = TestBed.inject(NgbModal) as unknown as MockNgbModal;
    topicsAndSkillsDashboardBackendApiService = TestBed.inject(
      TopicsAndSkillsDashboardBackendApiService
    );
    topicsAndSkillsDashboardBackendApiService =
      topicsAndSkillsDashboardBackendApiService as unknown as jasmine.SpyObj<TopicsAndSkillsDashboardBackendApiService>;
  });

  it('should get status of Serial Chapter Launch Feature flag', () => {
    mockPlatformFeatureService.status.SerialChapterLaunchCurriculumAdminView.isEnabled =
      false;
    expect(componentInstance.isSerialChapterLaunchFeatureEnabled()).toEqual(
      false
    );

    mockPlatformFeatureService.status.SerialChapterLaunchCurriculumAdminView.isEnabled =
      true;
    expect(componentInstance.isSerialChapterLaunchFeatureEnabled()).toEqual(
      true
    );
  });

  it('should get correct headings list based on feature flag', () => {
    mockPlatformFeatureService.status.SerialChapterLaunchCurriculumAdminView.isEnabled =
      true;
    componentInstance.ngOnInit();

    expect(componentInstance.TOPIC_HEADINGS.length).toBe(8);
    expect(componentInstance.TOPIC_HEADINGS).toEqual([
      'index',
      'name',
      'added_stories_count',
      'published_stories_count',
      'notifications',
      'subtopic_count',
      'skill_count',
      'topic_status',
    ]);

    mockPlatformFeatureService.status.SerialChapterLaunchCurriculumAdminView.isEnabled =
      false;
    componentInstance.ngOnInit();

    expect(componentInstance.TOPIC_HEADINGS.length).toBe(6);
    expect(componentInstance.TOPIC_HEADINGS).toEqual([
      'index',
      'name',
      'canonical_story_count',
      'subtopic_count',
      'skill_count',
      'topic_status',
    ]);
  });

  it('should create', () => {
    expect(componentInstance).toBeDefined();
  });

  it('should destory correctly', () => {
    spyOn(componentInstance.directiveSubscriptions, 'unsubscribe');
    componentInstance.ngOnDestroy();
    expect(
      componentInstance.directiveSubscriptions.unsubscribe
    ).toHaveBeenCalled();
  });

  it('should get topic editor url', () => {
    spyOn(urlInterpolationService, 'interpolateUrl').and.returnValue(
      'test_url'
    );
    expect(componentInstance.getTopicEditorUrl('')).toEqual('test_url');
  });

  it('should show edit options', () => {
    componentInstance.selectedIndex = 'testIndex';
    expect(componentInstance.showEditOptions('testIndex')).toBeTrue();
    componentInstance.selectedIndex = '';
    expect(componentInstance.showEditOptions('testIndex')).toBeFalse();
  });

  it('should change edit options', () => {
    let topicId: string = 'testId';
    componentInstance.changeEditOptions(topicId);
    expect(componentInstance.selectedIndex).toEqual(topicId);
    componentInstance.selectedIndex = 'other_id';
    componentInstance.changeEditOptions(topicId);
    expect(componentInstance.selectedIndex).toEqual(topicId);
    componentInstance.changeEditOptions(topicId);
    expect(componentInstance.selectedIndex).toBeNull();
  });

  it('should get serial number for topic', () => {
    let pageNumber: number = 1;
    let itemsPerPage: number = 5;
    componentInstance.pageNumber = pageNumber;
    componentInstance.itemsPerPage = itemsPerPage;
    let topicIndex: number = 3;
    let expectedSerialNumber: number =
      topicIndex + 1 + pageNumber * itemsPerPage;
    expect(componentInstance.getSerialNumberForTopic(topicIndex)).toEqual(
      expectedSerialNumber
    );
  });

  it('should delete topic', () => {
    spyOn(
      topicsAndSkillsDashboardBackendApiService.onTopicsAndSkillsDashboardReinitialized,
      'emit'
    );
    componentInstance.topicSummaries = [];
    componentInstance.deleteTopic(topicId, topicName);
    expect(
      topicsAndSkillsDashboardBackendApiService
        .onTopicsAndSkillsDashboardReinitialized.emit
    ).toHaveBeenCalled();
  });

  it('should not delete topic if it is assigned to a classroom', () => {
    let topic = CreatorTopicSummary.createFromBackendDict({
      topic_model_created_on: 1581839432987.596,
      uncategorized_skill_count: 0,
      canonical_story_count: 1,
      id: topicId,
      is_published: true,
      total_skill_count: 10,
      total_published_node_count: 6,
      can_edit_topic: true,
      can_edit_question: false,
      topic_model_last_updated: 1581839492500.852,
      additional_story_count: 0,
      name: topicName,
      classroom: 'Math',
      version: 1,
      description: 'Alpha description',
      subtopic_count: 0,
      language_code: 'en',
      url_fragment: 'alpha',
      thumbnail_filename: 'image.svg',
      thumbnail_bg_color: '#C6DCDA',
      total_upcoming_chapters_count: 1,
      total_overdue_chapters_count: 1,
      total_chapter_counts_for_each_story: [5, 4],
      published_chapter_counts_for_each_story: [3, 4],
    });
    spyOn(
      topicsAndSkillsDashboardBackendApiService.onTopicsAndSkillsDashboardReinitialized,
      'emit'
    );
    componentInstance.topicSummaries = [topic];
    spyOn(alertsService, 'addWarning');
    componentInstance.deleteTopic(topicId, topicName);
    expect(alertsService.addWarning).toHaveBeenCalledWith(
      'The topic is assigned to the Math classroom. Contact the curriculum admins to remove it from the classroom first.'
    );
    expect(
      topicsAndSkillsDashboardBackendApiService
        .onTopicsAndSkillsDashboardReinitialized.emit
    ).not.toHaveBeenCalled();
  });

  it('should handle modal cancel', () => {
    componentInstance.topicSummaries = [];
    mockNgbModal.modalRef.success = false;
    componentInstance.deleteTopic(topicId, topicName);
  });

  it('should handle error when deleting topic', () => {
    editableTopicBackendApiService.success = false;
    componentInstance.topicSummaries = [];
    spyOn(alertsService, 'addWarning');
    componentInstance.deleteTopic(topicId, topicName);
    expect(alertsService.addWarning).toHaveBeenCalledWith(
      'There was an error when deleting the topic.'
    );
  });

  it('should handle error when deleting topic and show error message', () => {
    componentInstance.topicSummaries = [];
    editableTopicBackendApiService.success = false;
    editableTopicBackendApiService.message = 'error_message';
    spyOn(alertsService, 'addWarning');
    componentInstance.deleteTopic(topicId, topicName);
    expect(alertsService.addWarning).toHaveBeenCalledWith('error_message');
  });

  it(
    'should update the chapter counts upon changing the input topic ' +
      'summaries',
    () => {
      let topic = CreatorTopicSummary.createFromBackendDict({
        topic_model_created_on: 1581839432987.596,
        uncategorized_skill_count: 0,
        canonical_story_count: 1,
        id: 'wbL5aAyTWfOH1',
        is_published: true,
        total_skill_count: 10,
        total_published_node_count: 6,
        can_edit_topic: true,
        can_edit_question: false,
        topic_model_last_updated: 1581839492500.852,
        additional_story_count: 0,
        name: 'Alpha',
        classroom: 'Math',
        version: 1,
        description: 'Alpha description',
        subtopic_count: 0,
        language_code: 'en',
        url_fragment: 'alpha',
        thumbnail_filename: 'image.svg',
        thumbnail_bg_color: '#C6DCDA',
        total_upcoming_chapters_count: 1,
        total_overdue_chapters_count: 1,
        total_chapter_counts_for_each_story: [5, 4],
        published_chapter_counts_for_each_story: [3, 4],
      });
      componentInstance.topicSummaries = [topic];

      componentInstance.ngOnChanges();

      expect(componentInstance.fullyPublishedStoriesCounts.length).toBe(1);
      expect(componentInstance.fullyPublishedStoriesCounts[0]).toBe(1);
      expect(componentInstance.partiallyPublishedStoriesCounts.length).toBe(1);
      expect(componentInstance.partiallyPublishedStoriesCounts[0]).toBe(1);
      expect(
        componentInstance.totalChaptersInPartiallyPublishedStories.length
      ).toBe(1);
      expect(
        componentInstance.totalChaptersInPartiallyPublishedStories[0]
      ).toBe(5);
      expect(
        componentInstance.publishedChaptersInPartiallyPublishedStories.length
      ).toBe(1);
      expect(
        componentInstance.publishedChaptersInPartiallyPublishedStories[0]
      ).toBe(3);
    }
  );

  it('should get text for upcoming chapter notifications', () => {
    let topic = CreatorTopicSummary.createFromBackendDict({
      topic_model_created_on: 1581839432987.596,
      uncategorized_skill_count: 0,
      canonical_story_count: 1,
      id: 'wbL5aAyTWfOH1',
      is_published: true,
      total_skill_count: 10,
      total_published_node_count: 6,
      can_edit_topic: true,
      can_edit_question: false,
      topic_model_last_updated: 1581839492500.852,
      additional_story_count: 0,
      name: 'Alpha',
      classroom: 'Math',
      version: 1,
      description: 'Alpha description',
      subtopic_count: 0,
      language_code: 'en',
      url_fragment: 'alpha',
      thumbnail_filename: 'image.svg',
      thumbnail_bg_color: '#C6DCDA',
      total_upcoming_chapters_count: 1,
      total_overdue_chapters_count: 1,
      total_chapter_counts_for_each_story: [5, 4],
      published_chapter_counts_for_each_story: [3, 4],
    });
    expect(componentInstance.getUpcomingChapterNotificationsText(topic)).toBe(
      '1 upcoming launch in the next ' +
        constants.CHAPTER_PUBLICATION_NOTICE_PERIOD_IN_DAYS +
        ' days'
    );

    topic.totalUpcomingChaptersCount = 2;
    expect(componentInstance.getUpcomingChapterNotificationsText(topic)).toBe(
      '2 upcoming launches in the next ' +
        constants.CHAPTER_PUBLICATION_NOTICE_PERIOD_IN_DAYS +
        ' days'
    );
  });

  it('should get text for upcoming chapter notifications', () => {
    let topic = CreatorTopicSummary.createFromBackendDict({
      topic_model_created_on: 1581839432987.596,
      uncategorized_skill_count: 0,
      canonical_story_count: 1,
      id: 'wbL5aAyTWfOH1',
      is_published: true,
      total_skill_count: 10,
      total_published_node_count: 6,
      can_edit_topic: true,
      can_edit_question: false,
      topic_model_last_updated: 1581839492500.852,
      additional_story_count: 0,
      name: 'Alpha',
      classroom: 'Math',
      version: 1,
      description: 'Alpha description',
      subtopic_count: 0,
      language_code: 'en',
      url_fragment: 'alpha',
      thumbnail_filename: 'image.svg',
      thumbnail_bg_color: '#C6DCDA',
      total_upcoming_chapters_count: 1,
      total_overdue_chapters_count: 1,
      total_chapter_counts_for_each_story: [5, 4],
      published_chapter_counts_for_each_story: [3, 4],
    });
    expect(componentInstance.getOverdueChapterNotificationsText(topic)).toBe(
      '1 launch behind schedule'
    );

    topic.totalOverdueChaptersCount = 2;
    expect(componentInstance.getOverdueChapterNotificationsText(topic)).toBe(
      '2 launches behind schedule'
    );
  });

  it('should return if all topic chapters are published', () => {
    let topic = CreatorTopicSummary.createFromBackendDict({
      topic_model_created_on: 1581839432987.596,
      uncategorized_skill_count: 0,
      canonical_story_count: 1,
      id: 'wbL5aAyTWfOH1',
      is_published: true,
      total_skill_count: 10,
      total_published_node_count: 6,
      can_edit_topic: true,
      can_edit_question: false,
      topic_model_last_updated: 1581839492500.852,
      additional_story_count: 0,
      name: 'Alpha',
      classroom: 'Math',
      version: 1,
      description: 'Alpha description',
      subtopic_count: 0,
      language_code: 'en',
      url_fragment: 'alpha',
      thumbnail_filename: 'image.svg',
      thumbnail_bg_color: '#C6DCDA',
      total_upcoming_chapters_count: 1,
      total_overdue_chapters_count: 1,
      total_chapter_counts_for_each_story: [5, 4],
      published_chapter_counts_for_each_story: [5, 4],
    });
    componentInstance.topicSummaries = [topic];
    componentInstance.ngOnChanges();

    expect(
      componentInstance.areTopicChaptersFullyPublished(topic, 0)
    ).toBeTrue();

    topic.totalChaptersCounts = [];
    topic.publishedChaptersCounts = [];

    componentInstance.topicSummaries = [topic];
    componentInstance.ngOnChanges();

    expect(
      componentInstance.areTopicChaptersFullyPublished(topic, 0)
    ).toBeFalse();
  });

  it('should support keyboard-accessible More options menus and return focus on Escape across desktop and compact views', () => {
    const baseDict = {
      topic_model_created_on: 1581839432987.596,
      uncategorized_skill_count: 0,
      canonical_story_count: 0,
      is_published: true,
      total_skill_count: 1,
      total_published_node_count: 0,
      can_edit_topic: true,
      can_edit_question: true,
      topic_model_last_updated: 1581839492500.852,
      additional_story_count: 0,
      classroom: 'math',
      version: 1,
      description: 'Desc',
      subtopic_count: 0,
      language_code: 'en',
      thumbnail_filename: 'image.svg',
      thumbnail_bg_color: '#C6DCDA',
      total_upcoming_chapters_count: 0,
      total_overdue_chapters_count: 0,
      total_chapter_counts_for_each_story: [],
      published_chapter_counts_for_each_story: [],
    };
    componentInstance.topicSummaries = [
      CreatorTopicSummary.createFromBackendDict({
        ...baseDict,
        id: 'topic_1',
        name: 'Alpha Topic',
        url_fragment: 'alpha',
      }),
      CreatorTopicSummary.createFromBackendDict({
        ...baseDict,
        id: 'topic_2',
        name: 'Beta Topic',
        url_fragment: 'beta',
      }),
    ];
    componentInstance.userCanDeleteTopic = true;
    componentInstance.pageNumber = 0;
    componentInstance.itemsPerPage = 10;
    fixture.detectChanges();

    const desktopTriggers: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.e2e-test-topic-edit-box');
    const mobileTriggers: NodeListOf<HTMLButtonElement> =
      fixture.nativeElement.querySelectorAll('.e2e-test-mobile-topic-edit-box');
    expect(desktopTriggers.length).toEqual(2);
    expect(mobileTriggers.length).toEqual(2);
    expect(desktopTriggers[0].getAttribute('aria-label')).toEqual(
      'More options for topic Alpha Topic'
    );
    expect(desktopTriggers[1].getAttribute('aria-label')).toEqual(
      'More options for topic Beta Topic'
    );
    expect(desktopTriggers[0].getAttribute('aria-expanded')).toEqual('false');

    const desktopTable = desktopTriggers[0].closest('table') as HTMLElement;
    const mobileList = mobileTriggers[0].closest(
      '.topics-list-mobile'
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

    // Activating topic B while topic A's options are open switches directly to B.
    desktopTriggers[1].click();
    fixture.detectChanges();
    expect(desktopTriggers[0].getAttribute('aria-expanded')).toEqual('false');
    expect(desktopTriggers[1].getAttribute('aria-expanded')).toEqual('true');

    const switchedMenu = fixture.nativeElement.querySelector(
      '.dashboard-table .topic-edit-options'
    );
    expect(switchedMenu.getAttribute('role')).toBeNull();
    switchedMenu.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
    fixture.detectChanges();
    expect(desktopTriggers[1].getAttribute('aria-expanded')).toEqual('false');
    expect(secondDesktopFocusSpy).toHaveBeenCalled();

    desktopTriggers[0].click();
    fixture.detectChanges();
    const desktopMenu = fixture.nativeElement.querySelector(
      '.dashboard-table .topic-edit-options'
    );
    const desktopEditLink = desktopMenu.querySelector('a');
    const desktopDeleteBtn = desktopMenu.querySelector('button');
    expect(desktopEditLink).not.toBeNull();
    expect(desktopDeleteBtn).not.toBeNull();
    desktopDeleteBtn.focus();
    desktopMenu.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
    fixture.detectChanges();
    expect(desktopTriggers[0].getAttribute('aria-expanded')).toEqual('false');
    expect(desktopFocusSpy).toHaveBeenCalled();

    desktopTable.style.display = 'none';
    mobileList.style.display = 'block';

    mobileTriggers[1].click();
    fixture.detectChanges();
    expect(mobileTriggers[1].getAttribute('aria-expanded')).toEqual('true');
    const mobileMenu = fixture.nativeElement.querySelector(
      '.topics-list-mobile .topic-edit-options'
    );
    const mobileDeleteBtn = mobileMenu.querySelector('button');
    expect(mobileDeleteBtn).not.toBeNull();
    mobileDeleteBtn.focus();
    mobileMenu.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
    fixture.detectChanges();
    expect(mobileTriggers[1].getAttribute('aria-expanded')).toEqual('false');
    expect(mobileFocusSpy).toHaveBeenCalled();
  });

  it('should restore focus to visible topic trigger when Delete Topic modal is dismissed', fakeAsync(() => {
    const topic = CreatorTopicSummary.createFromBackendDict({
      topic_model_created_on: 1581839432987.596,
      uncategorized_skill_count: 0,
      canonical_story_count: 0,
      id: 'topic_1',
      is_published: false,
      total_skill_count: 0,
      total_published_node_count: 0,
      can_edit_topic: true,
      can_edit_question: true,
      topic_model_last_updated: 1581839492500.852,
      additional_story_count: 0,
      name: 'Alpha Topic',
      classroom: '',
      version: 1,
      description: 'Desc',
      subtopic_count: 0,
      language_code: 'en',
      url_fragment: 'alpha',
      thumbnail_filename: 'image.svg',
      thumbnail_bg_color: '#C6DCDA',
      total_upcoming_chapters_count: 0,
      total_overdue_chapters_count: 0,
      total_chapter_counts_for_each_story: [],
      published_chapter_counts_for_each_story: [],
    });
    componentInstance.topicSummaries = [topic];
    componentInstance.userCanDeleteTopic = true;
    componentInstance.pageNumber = 0;
    componentInstance.itemsPerPage = 10;
    fixture.detectChanges();

    const desktopTrigger: HTMLButtonElement =
      fixture.nativeElement.querySelector('.e2e-test-topic-edit-box');
    const mobileTrigger: HTMLButtonElement =
      fixture.nativeElement.querySelector('.e2e-test-mobile-topic-edit-box');
    const desktopTable = desktopTrigger.closest('table') as HTMLElement;
    const mobileList = mobileTrigger.closest(
      '.topics-list-mobile'
    ) as HTMLElement;
    desktopTable.style.display = 'table';
    mobileList.style.display = 'none';

    const ngbModal = TestBed.inject(NgbModal);
    let rejectModal!: () => void;
    spyOn(ngbModal, 'open').and.callFake(() => {
      desktopTrigger.blur();
      return {
        componentInstance: {topicName: ''},
        result: new Promise((_resolve, reject) => {
          rejectModal = reject;
        }),
      } as NgbModalRef;
    });

    desktopTrigger.focus();
    desktopTrigger.click();
    fixture.detectChanges();
    const deleteBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.dashboard-table .topic-edit-options-delete'
    );
    deleteBtn.click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector(
        '.dashboard-table .topic-edit-options'
      )
    ).toBeNull();

    document.body.focus();
    rejectModal();
    tick();
    fixture.detectChanges();
    expect(document.activeElement).toBe(desktopTrigger);

    // Reopen disclosure and verify Escape still returns focus cleanly.
    desktopTrigger.click();
    fixture.detectChanges();
    expect(desktopTrigger.getAttribute('aria-expanded')).toEqual('true');
    const reopenedMenu: HTMLElement = fixture.nativeElement.querySelector(
      '.dashboard-table .topic-edit-options'
    );
    reopenedMenu.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
    fixture.detectChanges();
    expect(document.activeElement).toBe(desktopTrigger);

    // Simulate crossing the 768px breakpoint while Delete Topic is open.
    desktopTrigger.click();
    fixture.detectChanges();
    (
      fixture.nativeElement.querySelector(
        '.dashboard-table .topic-edit-options-delete'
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
});
