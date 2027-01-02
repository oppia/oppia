// Copyright 2026 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for ContributorDashboardStatsBackendApiService.
 */

import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import {TestBed, fakeAsync, flushMicrotasks} from '@angular/core/testing';
import {
  ContributorDashboardStatsBackendApiService,
  ContributorDashboardStatsBackendDict,
  ContributorDashboardStatsData,
} from './contributor-dashboard-stats-backend-api.service';

describe('Contributor Dashboard Stats Backend Api Service', () => {
  let statsApiService: ContributorDashboardStatsBackendApiService;
  let httpTestingController: HttpTestingController;

  const mockResponseBackendDict: ContributorDashboardStatsBackendDict = {
    topic_stats: [
      {
        topic_id: 'topic_1',
        topic_name: 'Fractions',
        total_chapters_count: 2,
        total_cards_count: 40,
        question_stats: {
          last_progress_date: '2026-11-20',
          is_stalled: false,
          total_skills_count: 2,
          total_questions_submitted: 18,
          total_questions_reviewed: 14,
          capped_questions_submitted: 18,
          capped_questions_reviewed: 14,
          pending_review_count: 4,
          target_questions_count: 20,
          skills_with_sufficient_questions_count: 1,
          completed_skills_count: 1,
          in_progress_skills_count: 1,
          unstarted_skills_count: 0,
          progress_percentage: 70.0,
          submission_progress_percentage: 90.0,
          is_topic_completed: false,
          skills: [
            {
              skill_id: 'skill_1',
              skill_description: 'Adding Fractions',
              submitted_questions_count: 10,
              reviewed_questions_count: 10,
              pending_review_count: 0,
              target_questions_count: 10,
              submission_percentage: 100.0,
              review_percentage: 100.0,
              status: 'Completed',
              last_activity_date: '2026-11-20',
            },
          ],
        },
        translation_stats_by_language: {
          hi: {
            last_progress_date: '2026-11-20',
            is_stalled: false,
            language_code: 'hi',
            language_name: 'Hindi',
            translated_cards_count: 14,
            submitted_cards_count: 27,
            pending_review_count: 13,
            total_cards_count: 30,
            completed_chapters_count: 0,
            in_progress_chapters_count: 1,
            unstarted_chapters_count: 0,
            total_chapters_count: 1,
            progress_percentage: 46.7,
            submission_progress_percentage: 90.0,
            is_topic_completed: false,
            chapters: [
              {
                chapter_title: 'Chapter 1',
                content_count: 30,
                submitted_count: 27,
                reviewed_count: 14,
                pending_review_count: 13,
                submission_percentage: 90.0,
                review_percentage: 46.7,
                status: 'In-Progress',
                last_activity_date: '2026-11-20',
              },
            ],
          },
        },
      },
    ],
    summary_stats: {
      total_topics_count: 1,
      total_chapters_count: 2,
      total_questions_count: 14,
      fully_translated_topics_count: 0,
    },
    selected_language_code: 'hi',
    classrooms: [{classroom_id: 'math', classroom_name: 'Math'}],
    supported_languages: [
      {
        language_code: 'hi',
        language_name: 'Hindi',
      },
    ],
  };

  const expectedResponseData: ContributorDashboardStatsData = {
    topicStats: [
      {
        topicId: 'topic_1',
        topicName: 'Fractions',
        totalChaptersCount: 2,
        totalCardsCount: 40,
        questionStats: {
          lastProgressDate: '2026-11-20',
          isStalled: false,
          totalSkillsCount: 2,
          totalQuestionsSubmitted: 18,
          totalQuestionsReviewed: 14,
          cappedQuestionsSubmitted: 18,
          cappedQuestionsReviewed: 14,
          pendingReviewCount: 4,
          targetQuestionsCount: 20,
          skillsWithSufficientQuestionsCount: 1,
          completedSkillsCount: 1,
          inProgressSkillsCount: 1,
          unstartedSkillsCount: 0,
          progressPercentage: 70.0,
          submissionProgressPercentage: 90.0,
          isTopicCompleted: false,
          skills: [
            {
              skillId: 'skill_1',
              skillDescription: 'Adding Fractions',
              submittedQuestionsCount: 10,
              reviewedQuestionsCount: 10,
              pendingReviewCount: 0,
              targetQuestionsCount: 10,
              submissionPercentage: 100.0,
              reviewPercentage: 100.0,
              status: 'Completed',
              lastActivityDate: '2026-11-20',
            },
          ],
        },
        translationStatsByLanguage: {
          hi: {
            lastProgressDate: '2026-11-20',
            isStalled: false,
            languageCode: 'hi',
            languageName: 'Hindi',
            translatedCardsCount: 14,
            submittedCardsCount: 27,
            pendingReviewCount: 13,
            totalCardsCount: 30,
            completedChaptersCount: 0,
            inProgressChaptersCount: 1,
            unstartedChaptersCount: 0,
            totalChaptersCount: 1,
            progressPercentage: 46.7,
            submissionProgressPercentage: 90.0,
            isTopicCompleted: false,
            chapters: [
              {
                chapterTitle: 'Chapter 1',
                contentCount: 30,
                submittedCount: 27,
                reviewedCount: 14,
                pendingReviewCount: 13,
                submissionPercentage: 90.0,
                reviewPercentage: 46.7,
                status: 'In-Progress',
                lastActivityDate: '2026-11-20',
              },
            ],
          },
        },
      },
    ],
    summaryStats: {
      totalTopicsCount: 1,
      totalChaptersCount: 2,
      totalQuestionsCount: 14,
      fullyTranslatedTopicsCount: 0,
    },
    selectedLanguageCode: 'hi',
    classrooms: [{classroomId: 'math', classroomName: 'Math'}],
    supportedLanguages: [
      {
        languageCode: 'hi',
        languageName: 'Hindi',
      },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ContributorDashboardStatsBackendApiService],
    });

    statsApiService = TestBed.inject(
      ContributorDashboardStatsBackendApiService
    );
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should successfully fetch contributor dashboard stats data', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    statsApiService.fetchStatsDataAsync().then(successHandler, failHandler);

    let req = httpTestingController.expectOne(
      '/contributordashboardstatshandler/data'
    );
    expect(req.request.method).toEqual('GET');
    req.flush(mockResponseBackendDict);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(expectedResponseData);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should request statistics for an explicit language', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    statsApiService.fetchStatsDataAsync('es').then(successHandler);
    const req = httpTestingController.expectOne(
      '/contributordashboardstatshandler/data?language_code=es'
    );
    expect(req.request.method).toEqual('GET');
    req.flush({...mockResponseBackendDict, selected_language_code: 'es'});
    flushMicrotasks();
    expect(successHandler).toHaveBeenCalledWith({
      ...expectedResponseData,
      selectedLanguageCode: 'es',
    });
  }));

  it('should request classroom-specific question statistics without a language', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    statsApiService.fetchQuestionStatsDataAsync('math').then(successHandler);
    const request = httpTestingController.expectOne(
      '/contributordashboardstatshandler/data?section=questions&classroom_id=math'
    );
    request.flush({
      ...mockResponseBackendDict,
      topic_stats: mockResponseBackendDict.topic_stats.map(topic => ({
        ...topic,
        translation_stats_by_language: {},
      })),
    });
    flushMicrotasks();
    expect(successHandler).toHaveBeenCalledWith({
      ...expectedResponseData,
      topicStats: expectedResponseData.topicStats.map(topic => ({
        ...topic,
        translationStatsByLanguage: {},
      })),
    });
  }));

  it('should convert a translations-only response without question stats', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    statsApiService
      .fetchStatsDataAsync('hi', 'translations')
      .then(successHandler);
    const request = httpTestingController.expectOne(
      '/contributordashboardstatshandler/data?language_code=hi&section=translations'
    );
    request.flush({
      ...mockResponseBackendDict,
      topic_stats: mockResponseBackendDict.topic_stats.map(topic => ({
        ...topic,
        question_stats: null,
      })),
    });
    flushMicrotasks();
    expect(successHandler).toHaveBeenCalledWith({
      ...expectedResponseData,
      topicStats: expectedResponseData.topicStats.map(topic => ({
        ...topic,
        questionStats: null,
      })),
    });
  }));

  it('should reject when request fails', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    statsApiService.fetchStatsDataAsync().then(successHandler, failHandler);

    let req = httpTestingController.expectOne(
      '/contributordashboardstatshandler/data'
    );
    expect(req.request.method).toEqual('GET');
    req.error(new ErrorEvent('Network error'));

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalled();
  }));
});
