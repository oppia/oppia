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
import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {MatCardModule} from '@angular/material/card';
import {
  NgbModal,
  NgbModalModule,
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

  [false, true].forEach(isEnabled => {
    describe(
      isEnabled ? 'with feature enabled' : 'with feature disabled',
      () => {
        it('should provide accessible table headers', () => {
          mockPlatformFeatureService.status.SerialChapterLaunchCurriculumAdminView.isEnabled =
            isEnabled;
          componentInstance.ngOnInit();
          fixture.detectChanges();

          const nativeElement: HTMLElement = fixture.nativeElement;
          const table = nativeElement.querySelector('table.dashboard-table');

          if (!table) {
            throw new Error('Expected dashboard table to exist.');
          }

          const headers = Array.from(table.querySelectorAll('th'));

          expect(headers.length).toBe(isEnabled ? 9 : 6);

          headers.forEach(header => {
            expect(header.getAttribute('scope')).toBe('col');
            expect(header.textContent?.trim()).toBeTruthy();
          });

          expect(headers[0].textContent?.trim()).toBe('Serial Number');

          if (isEnabled) {
            expect(headers[8].textContent?.trim()).toBe('Actions');
          }

          mockPlatformFeatureService.status.SerialChapterLaunchCurriculumAdminView.isEnabled =
            false;
        });
      }
    );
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
    componentInstance.selectedIndex = 'truth_string';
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
});
