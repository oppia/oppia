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
 * @fileoverview Unit tests for contributor dashboard stats page component.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {
  ContributorDashboardStatsBackendApiService,
  ContributorDashboardStatsData,
  TopicStat,
} from './contributor-dashboard-stats-backend-api.service';
import {MockTranslatePipe} from 'tests/unit-test-utils';
import {LocalStorageService} from 'services/local-storage.service';
import {ContributorDashboardStatsPageComponent} from './contributor-dashboard-stats-page.component';
import {SkillDescriptionComponent} from './skill-description.component';

describe('ContributorDashboardStatsPageComponent', () => {
  let component: ContributorDashboardStatsPageComponent;
  let fixture: ComponentFixture<ContributorDashboardStatsPageComponent>;
  let statsApiService: ContributorDashboardStatsBackendApiService;
  let localStorageService: LocalStorageService;

  const mockStatsData: ContributorDashboardStatsData = {
    topicStats: [
      {
        topicId: 'fractions_topic',
        topicName: 'Fractions',
        totalChaptersCount: 2,
        totalCardsCount: 40,
        questionStats: {
          lastProgressDate: '2026-11-20',
          isStalled: false,
          totalSkillsCount: 2,
          totalQuestionsSubmitted: 18,
          totalQuestionsReviewed: 15,
          cappedQuestionsSubmitted: 18,
          cappedQuestionsReviewed: 15,
          pendingReviewCount: 3,
          targetQuestionsCount: 20,
          skillsWithSufficientQuestionsCount: 1,
          completedSkillsCount: 1,
          inProgressSkillsCount: 1,
          unstartedSkillsCount: 0,
          progressPercentage: 75.0,
          submissionProgressPercentage: 90.0,
          isTopicCompleted: false,
          skills: [],
        },
        translationStatsByLanguage: {
          hi: {
            lastProgressDate: '2026-11-20',
            isStalled: false,
            languageCode: 'hi',
            languageName: 'Hindi',
            translatedCardsCount: 32,
            submittedCardsCount: 36,
            pendingReviewCount: 4,
            totalCardsCount: 40,
            completedChaptersCount: 1,
            inProgressChaptersCount: 1,
            unstartedChaptersCount: 0,
            totalChaptersCount: 2,
            progressPercentage: 80.0,
            submissionProgressPercentage: 90.0,
            isTopicCompleted: false,
            chapters: [],
          },
        },
      },
      {
        topicId: 'addition_topic',
        topicName: 'Basic Addition',
        totalChaptersCount: 1,
        totalCardsCount: 20,
        questionStats: {
          lastProgressDate: '2026-11-20',
          isStalled: false,
          totalSkillsCount: 1,
          totalQuestionsSubmitted: 10,
          totalQuestionsReviewed: 10,
          cappedQuestionsSubmitted: 10,
          cappedQuestionsReviewed: 10,
          pendingReviewCount: 0,
          targetQuestionsCount: 10,
          skillsWithSufficientQuestionsCount: 1,
          completedSkillsCount: 1,
          inProgressSkillsCount: 0,
          unstartedSkillsCount: 0,
          progressPercentage: 100.0,
          submissionProgressPercentage: 100.0,
          isTopicCompleted: true,
          skills: [],
        },
        translationStatsByLanguage: {
          hi: {
            lastProgressDate: '2026-11-20',
            isStalled: false,
            languageCode: 'hi',
            languageName: 'Hindi',
            translatedCardsCount: 20,
            submittedCardsCount: 20,
            pendingReviewCount: 0,
            totalCardsCount: 20,
            completedChaptersCount: 1,
            inProgressChaptersCount: 0,
            unstartedChaptersCount: 0,
            totalChaptersCount: 1,
            progressPercentage: 100.0,
            submissionProgressPercentage: 100.0,
            isTopicCompleted: true,
            chapters: [],
          },
        },
      },
      {
        topicId: 'stalled_topic',
        topicName: 'Stalled Geometry',
        totalChaptersCount: 1,
        totalCardsCount: 15,
        questionStats: {
          lastProgressDate: '2026-10-01',
          isStalled: true,
          totalSkillsCount: 1,
          totalQuestionsSubmitted: 5,
          totalQuestionsReviewed: 5,
          cappedQuestionsSubmitted: 5,
          cappedQuestionsReviewed: 5,
          pendingReviewCount: 0,
          targetQuestionsCount: 10,
          skillsWithSufficientQuestionsCount: 0,
          completedSkillsCount: 0,
          inProgressSkillsCount: 1,
          unstartedSkillsCount: 0,
          progressPercentage: 50.0,
          submissionProgressPercentage: 50.0,
          isTopicCompleted: false,
          skills: [],
        },
        translationStatsByLanguage: {
          hi: {
            lastProgressDate: '2026-10-01',
            isStalled: true,
            languageCode: 'hi',
            languageName: 'Hindi',
            translatedCardsCount: 5,
            submittedCardsCount: 5,
            pendingReviewCount: 0,
            totalCardsCount: 15,
            completedChaptersCount: 0,
            inProgressChaptersCount: 1,
            unstartedChaptersCount: 0,
            totalChaptersCount: 1,
            progressPercentage: 33.3,
            submissionProgressPercentage: 33.3,
            isTopicCompleted: false,
            chapters: [],
          },
        },
      },
      {
        topicId: 'unstarted_topic',
        topicName: 'Negative Numbers',
        totalChaptersCount: 1,
        totalCardsCount: 25,
        questionStats: {
          lastProgressDate: '2026-10-01',
          isStalled: false,
          totalSkillsCount: 1,
          totalQuestionsSubmitted: 0,
          totalQuestionsReviewed: 0,
          cappedQuestionsSubmitted: 0,
          cappedQuestionsReviewed: 0,
          pendingReviewCount: 0,
          targetQuestionsCount: 10,
          skillsWithSufficientQuestionsCount: 0,
          completedSkillsCount: 0,
          inProgressSkillsCount: 0,
          unstartedSkillsCount: 1,
          progressPercentage: 0.0,
          submissionProgressPercentage: 0.0,
          isTopicCompleted: false,
          skills: [],
        },
        translationStatsByLanguage: {
          hi: {
            lastProgressDate: '2026-10-01',
            isStalled: false,
            languageCode: 'hi',
            languageName: 'Hindi',
            translatedCardsCount: 0,
            submittedCardsCount: 0,
            pendingReviewCount: 0,
            totalCardsCount: 25,
            completedChaptersCount: 0,
            inProgressChaptersCount: 0,
            unstartedChaptersCount: 1,
            totalChaptersCount: 1,
            progressPercentage: 0.0,
            submissionProgressPercentage: 0.0,
            isTopicCompleted: false,
            chapters: [],
          },
        },
      },
    ],
    summaryStats: {
      totalTopicsCount: 4,
      totalChaptersCount: 5,
      totalQuestionsCount: 33,
      fullyTranslatedTopicsCount: 1,
    },
    selectedLanguageCode: 'hi',
    classrooms: [{classroomId: 'math', classroomName: 'Math'}],
    supportedLanguages: [
      {languageCode: 'en', languageName: 'English'},
      {languageCode: 'hi', languageName: 'Hindi'},
      {languageCode: 'es', languageName: 'Spanish'},
    ],
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, FormsModule],
      declarations: [
        ContributorDashboardStatsPageComponent,
        MockTranslatePipe,
        SkillDescriptionComponent,
      ],
      providers: [ContributorDashboardStatsBackendApiService],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    localStorageService = TestBed.inject(LocalStorageService);
    localStorage.removeItem(
      localStorageService.LAST_SELECTED_STATS_LANGUAGE_KEY
    );
    fixture = TestBed.createComponent(ContributorDashboardStatsPageComponent);
    component = fixture.componentInstance;
    statsApiService = TestBed.inject(
      ContributorDashboardStatsBackendApiService
    );
    spyOn(statsApiService, 'fetchQuestionStatsDataAsync').and.returnValue(
      Promise.resolve(mockStatsData)
    );
    spyOn(statsApiService, 'fetchStatsDataAsync').and.returnValue(
      Promise.resolve(mockStatsData)
    );
  });

  afterEach(() => {
    localStorage.removeItem(
      localStorageService.LAST_SELECTED_STATS_LANGUAGE_KEY
    );
  });

  it('should restore the selected language when a new dashboard instance opens', async () => {
    const fetchSpy = statsApiService.fetchStatsDataAsync as jasmine.Spy;
    fetchSpy.and.callFake((languageCode?: string) =>
      Promise.resolve({
        ...mockStatsData,
        selectedLanguageCode: languageCode ?? 'hi',
      })
    );
    await component.ngOnInit();
    const loadSpy = spyOn(component, 'loadStatsData').and.callThrough();
    component.onLanguageChange('es');
    await loadSpy.calls.mostRecent().returnValue;
    await fixture.whenStable();
    expect(localStorageService.getLastSelectedStatsLanguageCode()).toBe('es');

    fixture.destroy();
    fixture = TestBed.createComponent(ContributorDashboardStatsPageComponent);
    component = fixture.componentInstance;
    await component.ngOnInit();
    expect(fetchSpy).toHaveBeenCalledWith('es', 'translations', '');
    expect(component.selectedLanguageCode).toBe('es');
  });

  it('should fall back to the default when a saved language is unsupported', async () => {
    localStorageService.updateLastSelectedStatsLanguageCode('invalid');
    await component.ngOnInit();
    expect(statsApiService.fetchStatsDataAsync).toHaveBeenCalledWith(
      undefined,
      'translations',
      ''
    );
    expect(component.selectedLanguageCode).toBe('hi');
    expect(localStorageService.getLastSelectedStatsLanguageCode()).toBe('hi');
  });

  it('should associate filter labels with their controls', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const labels = element.querySelectorAll<HTMLLabelElement>('.filter-label');
    expect(labels.length).toBe(4);
    expect(labels[0].control?.id).toBe('stats-target-language');
    expect(labels[1].control?.id).toBe('stats-classroom');
    expect(labels[2].control?.id).toBe('stats-topic-search');
    expect(labels[3].control?.id).toBe('stats-progress-status');
  });

  it('should announce a loading message in the status region', () => {
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const loadingStatus = element.querySelector('[role="status"]');
    expect(loadingStatus?.textContent?.trim()).toBe(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_LOADING'
    );
    expect(
      loadingStatus
        ?.querySelector('.spinner-border')
        ?.getAttribute('aria-hidden')
    ).toBe('true');
  });

  it('should initialize and load stats data successfully', async () => {
    await component.ngOnInit();
    expect(component.isLoading).toBeFalse();
    expect(component.topicStats.length).toBe(4);
    expect(component.selectedLanguageCode).toBe('hi');
    expect(component.getSelectedLanguageName()).toBe('Hindi');
  });

  it('should handle API failure gracefully in loadStatsData', async () => {
    (statsApiService.fetchStatsDataAsync as jasmine.Spy).and.returnValue(
      Promise.reject(new Error('Network error'))
    );
    await component.loadStatsData();
    expect(component.isLoading).toBeFalse();
    expect(component.hasError).toBeTrue();
  });

  it('should reuse the question data across language changes', async () => {
    await component.loadStatsData();
    await component.loadStatsData('es');
    expect(statsApiService.fetchQuestionStatsDataAsync).toHaveBeenCalledTimes(
      1
    );
    expect(statsApiService.fetchStatsDataAsync).toHaveBeenCalledWith(
      'es',
      'translations',
      ''
    );
    expect(component.topicStats[0].questionStats).toEqual(
      mockStatsData.topicStats[0].questionStats
    );
  });

  it('should request classroom-scoped statistics and reuse the classroom question response', async () => {
    await component.loadStatsData();
    component.selectedClassroomId = 'math';
    await component.loadStatsData('hi');
    await component.loadStatsData('es');
    expect(statsApiService.fetchQuestionStatsDataAsync).toHaveBeenCalledTimes(
      2
    );
    expect(statsApiService.fetchQuestionStatsDataAsync).toHaveBeenCalledWith(
      'math'
    );
    expect(statsApiService.fetchStatsDataAsync).toHaveBeenCalledWith(
      'es',
      'translations',
      'math'
    );
    expect(component.completedQuestionTopicsCount).toBe(1);
  });

  it('should select the language returned by the API', async () => {
    const data: ContributorDashboardStatsData = {
      ...mockStatsData,
      selectedLanguageCode: 'es',
    };
    (statsApiService.fetchStatsDataAsync as jasmine.Spy).and.returnValue(
      Promise.resolve(data)
    );
    await component.loadStatsData('es');
    expect(component.selectedLanguageCode).toBe('es');
  });

  it('should retain rendered filter selections when the API returns new options', async () => {
    fixture.detectChanges();
    await component.loadStatsData();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    const languageSelect = element.querySelector<HTMLSelectElement>(
      '#stats-target-language'
    );
    const classroomSelect =
      element.querySelector<HTMLSelectElement>('#stats-classroom');
    if (!languageSelect || !classroomSelect) {
      fail('Expected both filter controls');
      return;
    }
    expect(languageSelect.selectedOptions[0]?.textContent?.trim()).toBe(
      'Hindi'
    );
    (statsApiService.fetchStatsDataAsync as jasmine.Spy).and.callFake(() =>
      Promise.resolve({
        ...mockStatsData,
        selectedLanguageCode: 'es',
        supportedLanguages: mockStatsData.supportedLanguages.map(language => ({
          ...language,
        })),
        classrooms: mockStatsData.classrooms.map(classroom => ({...classroom})),
      })
    );

    languageSelect.selectedIndex = Array.from(languageSelect.options).findIndex(
      option => option.textContent?.trim() === 'Spanish'
    );
    languageSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.selectedLanguageCode).toBe('es');
    expect(languageSelect.selectedOptions[0]?.textContent?.trim()).toBe(
      'Spanish'
    );
    classroomSelect.selectedIndex = Array.from(
      classroomSelect.options
    ).findIndex(option => option.textContent?.trim() === 'Math');
    classroomSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.selectedClassroomId).toBe('math');
    expect(classroomSelect.selectedOptions[0]?.textContent?.trim()).toBe(
      'Math'
    );
    expect(languageSelect.selectedOptions[0]?.textContent?.trim()).toBe(
      'Spanish'
    );
  });

  it('should ignore an older successful response', async () => {
    let resolveOlder: (data: ContributorDashboardStatsData) => void = () => {
      throw new Error('The promise resolver is not initialized.');
    };
    const older = new Promise<ContributorDashboardStatsData>(resolve => {
      resolveOlder = resolve;
    });
    const latestData = {...mockStatsData, selectedLanguageCode: 'es'};
    (statsApiService.fetchStatsDataAsync as jasmine.Spy).and.returnValues(
      older,
      Promise.resolve(latestData)
    );
    const olderRequest = component.loadStatsData('hi');
    await component.loadStatsData('es');
    resolveOlder(mockStatsData);
    await olderRequest;
    expect(component.selectedLanguageCode).toBe('es');
    expect(component.hasError).toBeFalse();
    expect(component.isLoading).toBeFalse();
  });

  it('should ignore an older failure while the newest request is pending', async () => {
    let rejectOlder: (reason: Error) => void = () => {
      throw new Error('The promise rejecter is not initialized.');
    };
    let resolveLatest: (data: ContributorDashboardStatsData) => void = () => {
      throw new Error('The promise resolver is not initialized.');
    };
    const older = new Promise<ContributorDashboardStatsData>(
      (resolve, reject) => {
        rejectOlder = reject;
      }
    );
    const latest = new Promise<ContributorDashboardStatsData>(resolve => {
      resolveLatest = resolve;
    });
    (statsApiService.fetchStatsDataAsync as jasmine.Spy).and.returnValues(
      older,
      latest
    );
    const olderRequest = component.loadStatsData('hi');
    const latestRequest = component.loadStatsData('es');
    rejectOlder(new Error('Stale network error'));
    await olderRequest;
    expect(component.hasError).toBeFalse();
    expect(component.isLoading).toBeTrue();
    resolveLatest({...mockStatsData, selectedLanguageCode: 'es'});
    await latestRequest;
    expect(component.selectedLanguageCode).toBe('es');
    expect(component.isLoading).toBeFalse();
  });

  it('should toggle active tab and reset filters and collapse states', () => {
    component.expandedTopicIds.add('fractions_topic');
    component.showCompletedAccordion = true;
    component.activeFilter = 'near-complete';

    component.setActiveTab('questions');
    expect(component.activeTab).toBe('questions');
    expect(component.activeFilter).toBe('all');
    expect(component.expandedTopicIds.size).toBe(0);
    expect(component.showCompletedAccordion).toBeFalse();

    component.setActiveTab('translations');
    expect(component.activeTab).toBe('translations');

    // Setting same tab should not reset filters.
    component.activeFilter = 'near-complete';
    component.setActiveTab('translations');
    expect(component.activeFilter).toBe('near-complete');
  });

  it('should reset classroom and topic search when switching tabs', () => {
    const loadSpy = spyOn(component, 'loadStatsData').and.returnValue(
      Promise.resolve()
    );
    component.selectedLanguageCode = 'es';

    for (const tab of ['questions', 'translations'] as const) {
      component.selectedClassroomId = 'math';
      component.searchQuery = 'fractions';
      component.setActiveTab(tab);

      expect(component.selectedClassroomId).toBe('');
      expect(component.searchQuery).toBe('');
      expect(component.selectedLanguageCode).toBe('es');
      expect(loadSpy).toHaveBeenCalledWith('es');
    }

    component.searchQuery = 'fractions';
    component.setActiveTab('translations');
    expect(component.searchQuery).toBe('fractions');
  });

  it('should handle language change and search input changes', () => {
    component.expandedTopicIds.add('fractions_topic');
    component.showCompletedAccordion = true;

    component.onLanguageChange('es');
    expect(component.selectedLanguageCode).toBe('es');
    expect(component.expandedTopicIds.size).toBe(0);
    expect(component.showCompletedAccordion).toBeFalse();

    component.expandedTopicIds.add('fractions_topic');
    component.onSearchChange();
    expect(component.expandedTopicIds.size).toBe(0);
  });

  it('should toggle topic details breakdown accordion', () => {
    expect(component.isTopicExpanded('fractions_topic')).toBeFalse();
    component.toggleTopicDetails('fractions_topic');
    expect(component.isTopicExpanded('fractions_topic')).toBeTrue();
    component.toggleTopicDetails('fractions_topic');
    expect(component.isTopicExpanded('fractions_topic')).toBeFalse();
  });

  it('should toggle completed accordion', () => {
    expect(component.showCompletedAccordion).toBeFalse();
    component.toggleCompletedAccordion();
    expect(component.showCompletedAccordion).toBeTrue();
    component.toggleCompletedAccordion();
    expect(component.showCompletedAccordion).toBeFalse();
  });

  it('should determine correct topic status for all states', async () => {
    await component.ngOnInit();
    const fractions = component.topicStats[0];
    const addition = component.topicStats[1];
    const stalled = component.topicStats[2];
    const unstarted = component.topicStats[3];

    // Completed.
    expect(component.getTopicStatus(addition)).toBe('completed');
    // Needs review (subPct 90 > revPct 80).
    expect(component.getTopicStatus(fractions)).toBe('needs-review');
    // Stalled.
    expect(component.getTopicStatus(stalled)).toBe('stalled');
    // Not started.
    expect(component.getTopicStatus(unstarted)).toBe('not-started');

    // In-progress test where sub == rev and not stalled.
    const inProgressTopic: TopicStat = {
      ...stalled,
      translationStatsByLanguage: {
        hi: {...stalled.translationStatsByLanguage.hi, isStalled: false},
      },
    };
    expect(component.getTopicStatus(inProgressTopic)).toBe('in-progress');
  });

  it('should hide topics without chapters eligible for translation', async () => {
    await component.loadStatsData();
    const topic = component.topicStats[0];
    component.topicStats = [
      {
        ...topic,
        translationStatsByLanguage: {
          hi: {...topic.translationStatsByLanguage.hi, totalChaptersCount: 0},
        },
      },
    ];
    expect(component.getActionableTopics()).toEqual([]);
    expect(component.getCompletedTopics()).toEqual([]);
    component.setActiveTab('questions');
    expect(component.getActionableTopics().length).toBe(1);
  });

  it('should filter and sort topics correctly across all filter chips', async () => {
    await component.ngOnInit();

    // Default 'all'.
    let actionable = component.getActionableTopics();
    expect(actionable.length).toBe(3);
    let completed = component.getCompletedTopics();
    expect(completed.length).toBe(1);
    expect(completed[0].topicId).toBe('addition_topic');

    // Filter 'near-complete'.
    component.setFilter('near-complete');
    actionable = component.getActionableTopics();
    expect(actionable.length).toBe(1);
    expect(actionable[0].topicId).toBe('fractions_topic');

    // Filter 'needs-review'.
    component.setFilter('needs-review');
    actionable = component.getActionableTopics();
    expect(actionable.length).toBe(1);
    expect(actionable[0].topicId).toBe('fractions_topic');

    // Filter 'needs-contributor'.
    component.setFilter('needs-contributor');
    actionable = component.getActionableTopics();
    expect(actionable.length).toBe(2);

    // Filter 'completed'.
    component.setFilter('completed');
    completed = component.getCompletedTopics();
    expect(completed.length).toBe(1);

    // Search query filter.
    component.setFilter('all');
    component.searchQuery = 'stalled';
    actionable = component.getActionableTopics();
    expect(actionable.length).toBe(1);
    expect(actionable[0].topicId).toBe('stalled_topic');
  });

  it('should correctly sort topics across near-complete comparisons', async () => {
    await component.ngOnInit();
    const topicA: TopicStat = {
      ...component.topicStats[2],
      topicId: 'topic_a',
      topicName: 'Topic A',
    };
    const topicB: TopicStat = {
      ...component.topicStats[0],
      topicId: 'topic_b',
      topicName: 'Topic B',
      translationStatsByLanguage: {
        hi: {
          ...component.topicStats[0].translationStatsByLanguage.hi,
          submissionProgressPercentage: 85.0,
          progressPercentage: 50.0,
        },
      },
    };
    component.topicStats = [topicA, topicB];
    component.setFilter('all');
    const actionable = component.getActionableTopics();
    expect(actionable[0].topicId).toBe('topic_b');
    expect(actionable[1].topicId).toBe('topic_a');
  });

  it('should match near-complete filter when review percentage is near complete', async () => {
    await component.ngOnInit();
    const topicWithHighReview: TopicStat = {
      ...component.topicStats[2],
      translationStatsByLanguage: {
        hi: {
          ...component.topicStats[2].translationStatsByLanguage.hi,
          submissionProgressPercentage: 50.0,
          progressPercentage: 85.0,
        },
      },
    };
    component.topicStats = [topicWithHighReview];
    component.setFilter('near-complete');
    expect(component.getActionableTopics().length).toBe(1);
  });

  it('should sort near-complete topics by reviewed progress', async () => {
    await component.loadStatsData();
    const topic = component.topicStats[0];
    const makeTopic = (
      id: string,
      submitted: number,
      reviewed: number
    ): TopicStat => ({
      ...topic,
      topicId: id,
      translationStatsByLanguage: {
        hi: {
          ...topic.translationStatsByLanguage.hi,
          submissionProgressPercentage: submitted,
          progressPercentage: reviewed,
        },
      },
    });
    component.topicStats = [
      makeTopic('less-reviewed', 70, 0),
      makeTopic('almost-reviewed', 100, 99),
    ];
    component.setFilter('near-complete');
    expect(component.getActionableTopics().map(topic => topic.topicId)).toEqual(
      ['almost-reviewed', 'less-reviewed']
    );
  });

  it('should identify pending questions even when both coverage percentages match', async () => {
    await component.loadStatsData();
    const topic = component.topicStats[0];
    const questionStats = topic.questionStats;
    if (!questionStats) {
      fail('Expected question stats');
      return;
    }
    const pendingTopic = {
      ...topic,
      questionStats: {
        ...questionStats,
        submissionProgressPercentage: 90,
        progressPercentage: 90,
        pendingReviewCount: 2,
      },
    };
    component.topicStats = [pendingTopic];
    component.setActiveTab('questions');
    component.setFilter('needs-review');
    expect(component.getActionableTopics()).toEqual([pendingTopic]);
    expect(component.getTopicStatus(pendingTopic)).toBe('needs-review');
  });

  it('should link to the selected topic and language on the translation tab', async () => {
    await component.loadStatsData();
    component.selectedLanguageCode = 'es';
    const url = new URL(
      component.getTranslationTopicUrl(component.topicStats[0]),
      'https://www.oppia.org'
    );
    expect(url.pathname).toBe('/contributor-dashboard');
    expect(url.searchParams.get('active_tab')).toBe('translate-text');
    expect(url.searchParams.get('language_code')).toBe('es');
    expect(url.searchParams.get('topic_id')).toBe('fractions_topic');
  });

  it('should translate all breakdown statuses and clamp remaining counts', () => {
    expect(component.getBreakdownStatusKey('Completed', 0)).toBe(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_COMPLETED'
    );
    expect(component.getBreakdownStatusKey('Completed', 2)).toBe(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_SKILL_NEEDS_REVIEW'
    );
    expect(component.getBreakdownStatusKey('In-Progress', 4)).toBe(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_SKILL_NEEDS_REVIEW'
    );
    expect(component.getBreakdownStatusKey('In-Progress', 0)).toBe(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_IN_PROGRESS'
    );
    expect(component.getBreakdownStatusKey('Not Started', 0)).toBe(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_NOT_STARTED'
    );
    expect(component.getRemainingCount(10, 12)).toBe(0);
    expect(component.getRemainingCount(10, 8)).toBe(2);
  });

  it('should render a translated chapter status and a topic-specific details button', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    const topic = component.topicStats[0];
    component.topicStats = [
      {
        ...topic,
        translationStatsByLanguage: {
          hi: {
            ...topic.translationStatsByLanguage.hi,
            chapters: [
              {
                chapterTitle: 'Chapter',
                contentCount: 10,
                submittedCount: 4,
                reviewedCount: 2,
                pendingReviewCount: 2,
                submissionPercentage: 40,
                reviewPercentage: 20,
                status: 'In-Progress',
                lastActivityDate: '',
              },
            ],
          },
        },
      },
    ];
    component.toggleTopicDetails(topic.topicId);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(
      element
        .querySelector('.oppia-details-table .breakdown-status-badge')
        ?.textContent?.trim()
    ).toBe('I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_SKILL_NEEDS_REVIEW');
    expect(
      element
        .querySelector('.topic-drilldown-toggle')
        ?.getAttribute('aria-label')
    ).toBe('I18N_CONTRIBUTOR_DASHBOARD_STATS_HIDE_DETAILS_FOR_TOPIC');
  });

  it('should keep long breakdown names scrollable and align progress tracks in RTL', async () => {
    spyOn(MockTranslatePipe.prototype, 'transform').and.callFake(
      (key: string) =>
        key === 'I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_SKILL_NEEDS_REVIEW'
          ? 'بحاجة إلى مراجعة'
          : key
    );
    fixture.detectChanges();
    await fixture.whenStable();
    const container: HTMLElement = fixture.nativeElement;
    container.style.width = '360px';
    container.setAttribute('dir', 'rtl');
    const topic = component.topicStats[0];
    const questionStats = topic.questionStats;
    if (!questionStats) {
      fail('Expected question stats');
      return;
    }
    const longName =
      'A long content name for the dashboard statistics breakdown table';
    component.topicStats = [
      {
        ...topic,
        questionStats: {
          ...questionStats,
          skills: [
            {
              skillId: 'skill1',
              skillDescription: longName,
              submittedQuestionsCount: 8,
              reviewedQuestionsCount: 4,
              pendingReviewCount: 4,
              targetQuestionsCount: 10,
              submissionPercentage: 80,
              reviewPercentage: 40,
              status: 'In-Progress',
              lastActivityDate: '',
            },
          ],
        },
        translationStatsByLanguage: {
          hi: {
            ...topic.translationStatsByLanguage.hi,
            chapters: [
              {
                chapterTitle: longName,
                contentCount: 10,
                submittedCount: 8,
                reviewedCount: 4,
                pendingReviewCount: 4,
                submissionPercentage: 80,
                reviewPercentage: 40,
                status: 'In-Progress',
                lastActivityDate: '',
              },
            ],
          },
        },
      },
    ];
    for (const tab of ['translations', 'questions'] as const) {
      component.setActiveTab(tab);
      component.expandedTopicIds.add(topic.topicId);
      fixture.detectChanges();
      const tracks = container.querySelectorAll<HTMLElement>(
        '.topic-progress-card .progress-track'
      );
      expect(tracks.length).toBe(2);
      expect(tracks[0].clientWidth).toBe(tracks[1].clientWidth);
      const tableRegion = container.querySelector<HTMLElement>(
        '.topic-expanded-details'
      );
      expect(tableRegion).not.toBeNull();
      if (tableRegion) {
        expect(tableRegion.scrollWidth).toBeGreaterThan(
          tableRegion.clientWidth
        );
        expect(tableRegion.textContent).toContain(longName);
        expect(tableRegion.textContent).toContain('بحاجة إلى مراجعة');
      }
    }
  });

  it('should retain translation topics when the cached questions response has no matching topic', async () => {
    (
      statsApiService.fetchQuestionStatsDataAsync as jasmine.Spy
    ).and.returnValue(Promise.resolve({...mockStatsData, topicStats: []}));
    await component.loadStatsData();
    expect(component.topicStats[0].questionStats).toBeNull();
    expect(component.getActionableTopics().length).toBeGreaterThan(0);
    expect(component.completedQuestionTopicsCount).toBe(0);
  });

  it('should reveal completed results when explicitly filtered or searched', async () => {
    await component.loadStatsData();
    component.setFilter('completed');
    expect(component.showCompletedAccordion).toBeTrue();
    component.setFilter('all');
    expect(component.showCompletedAccordion).toBeFalse();
    component.searchQuery = 'Basic Addition';
    component.onSearchChange();
    expect(component.showCompletedAccordion).toBeTrue();
  });

  it('should correctly evaluate topic completion and stats in questions tab', async () => {
    await component.ngOnInit();
    component.setActiveTab('questions');

    const fractions = component.topicStats[0];
    const addition = component.topicStats[1];

    expect(component.isTopicComplete(addition)).toBeTrue();
    expect(component.isTopicComplete(fractions)).toBeFalse();

    expect(component.getTopicSubmissionPct(fractions)).toBe(90.0);
    expect(component.getTopicReviewPct(fractions)).toBe(75.0);
  });

  it('should handle a topic with unavailable statistics on either tab', async () => {
    await component.loadStatsData();
    const topic: TopicStat = {
      ...component.topicStats[0],
      questionStats: null,
      translationStatsByLanguage: {},
    };
    for (const tab of ['translations', 'questions'] as const) {
      component.setActiveTab(tab);
      expect(component.isTopicComplete(topic)).toBeFalse();
      expect(component.isTopicStalled(topic)).toBeFalse();
      expect(component.getTopicPendingReviewCount(topic)).toBe(0);
      expect(component.getTopicLastProgressDate(topic)).toBe('—');
      expect(component.getTopicSubmissionPct(topic)).toBe(0);
      expect(component.getTopicReviewPct(topic)).toBe(0);
    }
  });

  it('should retry a failed question request and use the selected classroom', async () => {
    const questionSpy =
      statsApiService.fetchQuestionStatsDataAsync as jasmine.Spy;
    questionSpy.and.returnValue(Promise.reject(new Error('Failed')));
    await component.loadStatsData();
    expect(component.hasError).toBeTrue();
    questionSpy.and.returnValue(Promise.resolve(mockStatsData));
    await component.loadStatsData();
    expect(component.hasError).toBeFalse();
    expect(questionSpy).toHaveBeenCalledTimes(2);
    component.expandedTopicIds.add('fractions_topic');
    component.onClassroomChange('math');
    expect(component.selectedClassroomId).toBe('math');
    expect(component.expandedTopicIds.size).toBe(0);
    expect(questionSpy).toHaveBeenCalledWith('math');
  });

  it('should show a completed topic with pending work in the review filter', async () => {
    await component.loadStatsData();
    const topic = component.topicStats[1];
    const questionStats = topic.questionStats;
    if (!questionStats) {
      fail('Expected question stats');
      return;
    }
    const pendingTopic = {
      ...topic,
      questionStats: {...questionStats, pendingReviewCount: 2},
    };
    component.topicStats = [pendingTopic];
    component.setActiveTab('questions');
    component.setFilter('needs-review');
    expect(component.getActionableTopics()).toEqual([pendingTopic]);
    expect(component.getCompletedTopics()).toEqual([]);
    expect(component.getTopicStatus(pendingTopic)).toBe('needs-review');
  });

  it('should handle missing language or null topic when checking translation stats', async () => {
    await component.loadStatsData();
    component.activeTab = 'translations';
    component.selectedLanguageCode = 'non_existent';
    const fractions = component.topicStats[0];
    expect(component.isTopicComplete(fractions)).toBeFalse();
    expect(component.getTranslationStatsForTopic(null)).toBeNull();
  });

  it('should fallback to languageCode when language name is missing', async () => {
    await component.ngOnInit();
    component.selectedLanguageCode = 'unknown_code';
    expect(component.getSelectedLanguageName()).toBe('unknown_code');
  });

  it('should clear stale summary stats on language change failure and recover on retry', async () => {
    const fetchSpy = statsApiService.fetchStatsDataAsync as jasmine.Spy;
    const questionSpy =
      statsApiService.fetchQuestionStatsDataAsync as jasmine.Spy;
    const hindiData: ContributorDashboardStatsData = {
      ...mockStatsData,
      summaryStats: {
        ...mockStatsData.summaryStats,
        fullyTranslatedTopicsCount: 987,
      },
    };
    fetchSpy.and.returnValue(Promise.resolve(hindiData));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('987');

    fetchSpy.and.returnValue(Promise.reject(new Error('Network error')));
    component.onLanguageChange('es');
    fixture.detectChanges();
    const pendingKpiText = fixture.nativeElement.querySelector(
      '.oppia-stats-kpi-card'
    )?.textContent;
    expect(pendingKpiText).toContain('-');
    expect(pendingKpiText).not.toContain('987');

    await (
      fetchSpy.calls.mostRecent()
        .returnValue as Promise<ContributorDashboardStatsData>
    ).catch(() => {});
    await Promise.resolve();
    fixture.detectChanges();

    expect(component.hasError).toBeTrue();
    expect(component.summaryStats).toBeNull();
    const failedKpiText = fixture.nativeElement.querySelector(
      '.oppia-stats-kpi-card'
    )?.textContent;
    expect(failedKpiText).toContain('-');
    expect(failedKpiText).not.toContain('987');

    const spanishData: ContributorDashboardStatsData = {
      ...mockStatsData,
      selectedLanguageCode: 'es',
      summaryStats: {
        ...mockStatsData.summaryStats,
        fullyTranslatedTopicsCount: 42,
      },
    };
    fetchSpy.and.returnValue(Promise.resolve(spanishData));
    await component.loadStatsData('es');
    fixture.detectChanges();

    expect(component.hasError).toBeFalse();
    expect(component.summaryStats?.fullyTranslatedTopicsCount).toBe(42);
    expect(fixture.nativeElement.textContent).toContain('42');
    expect(questionSpy).toHaveBeenCalledTimes(1);
  });

  it('should ignore stale out-of-order language responses', async () => {
    let resolveEs!: (value: ContributorDashboardStatsData) => void;
    let resolveFr!: (value: ContributorDashboardStatsData) => void;
    const fetchSpy = statsApiService.fetchStatsDataAsync as jasmine.Spy;
    fetchSpy.and.returnValues(
      new Promise(resolve => {
        resolveEs = resolve;
      }),
      new Promise(resolve => {
        resolveFr = resolve;
      })
    );

    const esPromise = component.loadStatsData('es');
    const frPromise = component.loadStatsData('fr');

    resolveFr({
      ...mockStatsData,
      selectedLanguageCode: 'fr',
      summaryStats: {
        ...mockStatsData.summaryStats,
        fullyTranslatedTopicsCount: 77,
      },
    });
    await frPromise;

    resolveEs({
      ...mockStatsData,
      selectedLanguageCode: 'es',
      summaryStats: {
        ...mockStatsData.summaryStats,
        fullyTranslatedTopicsCount: 11,
      },
    });
    await esPromise;

    expect(component.selectedLanguageCode).toBe('fr');
    expect(component.summaryStats?.fullyTranslatedTopicsCount).toBe(77);
  });

  it('should show translate link for 2000/2001 cards and hide for 2001/2001', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    const baseTopic = component.topicStats[0];
    const baseLangStat = baseTopic.translationStatsByLanguage.hi;
    const almostDoneTopic: TopicStat = {
      ...baseTopic,
      topicId: 'almost_done',
      topicName: 'Almost Done',
      totalCardsCount: 2001,
      translationStatsByLanguage: {
        hi: {
          ...baseLangStat,
          totalCardsCount: 2001,
          submittedCardsCount: 2000,
          translatedCardsCount: 1999,
          pendingReviewCount: 1,
          submissionProgressPercentage: 100,
          progressPercentage: 99.9,
          isTopicCompleted: false,
        },
      },
    };
    const fullyDoneTopic: TopicStat = {
      ...baseTopic,
      topicId: 'fully_done',
      topicName: 'Fully Done',
      totalCardsCount: 2001,
      translationStatsByLanguage: {
        hi: {
          ...baseLangStat,
          totalCardsCount: 2001,
          submittedCardsCount: 2001,
          translatedCardsCount: 2000,
          pendingReviewCount: 1,
          submissionProgressPercentage: 100,
          progressPercentage: 99.9,
          isTopicCompleted: false,
        },
      },
    };
    component.topicStats = [almostDoneTopic, fullyDoneTopic];
    component.activeTab = 'translations';
    fixture.detectChanges();

    expect(component.hasRemainingTranslations(almostDoneTopic)).toBeTrue();
    expect(component.hasRemainingTranslations(fullyDoneTopic)).toBeFalse();
    const links = fixture.nativeElement.querySelectorAll(
      '.topic-translate-link'
    );
    expect(links.length).toBe(1);
    expect(links[0].getAttribute('href')).toContain('topic_id=almost_done');
  });

  it('should render singular, plural, and hidden remaining counts for chapters and skills', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    const baseTopic = component.topicStats[0];
    const baseLangStat = baseTopic.translationStatsByLanguage.hi;
    const baseQStats = baseTopic.questionStats;
    if (!baseQStats) {
      fail('Expected question stats');
      return;
    }
    const testTopic: TopicStat = {
      ...baseTopic,
      translationStatsByLanguage: {
        hi: {
          ...baseLangStat,
          chapters: [
            {
              chapterTitle: 'Ch1',
              contentCount: 10,
              submittedCount: 9,
              reviewedCount: 9,
              pendingReviewCount: 0,
              submissionPercentage: 90,
              reviewPercentage: 90,
              status: 'In-Progress',
              lastActivityDate: '2026-11-20',
            },
            {
              chapterTitle: 'Ch2',
              contentCount: 10,
              submittedCount: 8,
              reviewedCount: 6,
              pendingReviewCount: 2,
              submissionPercentage: 80,
              reviewPercentage: 60,
              status: 'In-Progress',
              lastActivityDate: '2026-11-20',
            },
            {
              chapterTitle: 'Ch3',
              contentCount: 10,
              submittedCount: 10,
              reviewedCount: 10,
              pendingReviewCount: 0,
              submissionPercentage: 100,
              reviewPercentage: 100,
              status: 'Completed',
              lastActivityDate: '2026-11-20',
            },
          ],
        },
      },
      questionStats: {
        ...baseQStats,
        skills: [
          {
            skillId: 's1',
            skillDescription: 'Skill 1',
            targetQuestionsCount: 10,
            submittedQuestionsCount: 9,
            reviewedQuestionsCount: 9,
            pendingReviewCount: 0,
            submissionPercentage: 90,
            reviewPercentage: 90,
            status: 'In-Progress',
            lastActivityDate: '2026-11-20',
          },
          {
            skillId: 's2',
            skillDescription: 'Skill 2',
            targetQuestionsCount: 10,
            submittedQuestionsCount: 8,
            reviewedQuestionsCount: 6,
            pendingReviewCount: 2,
            submissionPercentage: 80,
            reviewPercentage: 60,
            status: 'In-Progress',
            lastActivityDate: '2026-11-20',
          },
          {
            skillId: 's3',
            skillDescription: 'Skill 3',
            targetQuestionsCount: 10,
            submittedQuestionsCount: 10,
            reviewedQuestionsCount: 10,
            pendingReviewCount: 0,
            submissionPercentage: 100,
            reviewPercentage: 100,
            status: 'Completed',
            lastActivityDate: '2026-11-20',
          },
        ],
      },
    };
    const translateSpy = spyOn(
      MockTranslatePipe.prototype,
      'transform'
    ).and.callThrough() as jasmine.Spy;
    component.topicStats = [testTopic];
    component.expandedTopicIds.add(testTopic.topicId);
    component.activeTab = 'translations';
    fixture.detectChanges();

    const chapterRows = fixture.nativeElement.querySelectorAll(
      '.oppia-details-table tbody tr'
    );
    expect(
      chapterRows[0].querySelector('.breakdown-status-separator')
    ).toBeNull();
    expect(
      chapterRows[1].querySelector('.breakdown-status-counts')?.textContent
    ).toContain('I18N_CONTRIBUTOR_DASHBOARD_STATS_AWAITING_REVIEW');
    expect(
      chapterRows[1].querySelector('.breakdown-status-separator')?.textContent
    ).toBe('·');
    expect(chapterRows[2].querySelector('.breakdown-status-counts')).toBeNull();
    expect(chapterRows[0].textContent).toContain(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_MORE_TRANSLATIONS_NEEDED'
    );
    expect(chapterRows[1].textContent).toContain(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_MORE_TRANSLATIONS_NEEDED'
    );
    expect(chapterRows[2].textContent).not.toContain('MORE_TRANSLATION');
    expect(translateSpy).toHaveBeenCalledWith(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_MORE_TRANSLATIONS_NEEDED',
      {count: 1, messageFormat: true}
    );
    expect(translateSpy).toHaveBeenCalledWith(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_MORE_TRANSLATIONS_NEEDED',
      {count: 2, messageFormat: true}
    );
    expect(translateSpy).not.toHaveBeenCalledWith(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_MORE_TRANSLATIONS_NEEDED',
      {count: 0, messageFormat: true}
    );

    translateSpy.calls.reset();
    component.activeTab = 'questions';
    fixture.detectChanges();

    const skillRows = fixture.nativeElement.querySelectorAll(
      '.oppia-details-table tbody tr'
    );
    expect(
      skillRows[0].querySelector('.breakdown-status-separator')
    ).toBeNull();
    expect(
      skillRows[1].querySelector('.breakdown-status-counts')?.textContent
    ).toContain('I18N_CONTRIBUTOR_DASHBOARD_STATS_AWAITING_REVIEW');
    expect(
      skillRows[1].querySelector('.breakdown-status-separator')?.textContent
    ).toBe('·');
    expect(skillRows[2].querySelector('.breakdown-status-counts')).toBeNull();
    expect(skillRows[0].textContent).toContain(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_MORE_QUESTIONS_NEEDED'
    );
    expect(skillRows[1].textContent).toContain(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_MORE_QUESTIONS_NEEDED'
    );
    expect(skillRows[2].textContent).not.toContain('MORE_QUESTION');
    expect(translateSpy).toHaveBeenCalledWith(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_MORE_QUESTIONS_NEEDED',
      {count: 1, messageFormat: true}
    );
    expect(translateSpy).toHaveBeenCalledWith(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_MORE_QUESTIONS_NEEDED',
      {count: 2, messageFormat: true}
    );
    expect(translateSpy).not.toHaveBeenCalledWith(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_MORE_QUESTIONS_NEEDED',
      {count: 0, messageFormat: true}
    );
  });

  it('should still fetch stats when localStorage setItem throws on language change', async () => {
    spyOn(localStorageService, 'isStorageAvailable').and.returnValue(true);
    spyOn(localStorage, 'setItem').and.throwError('QuotaExceededError');
    const fetchSpy = statsApiService.fetchStatsDataAsync as jasmine.Spy;
    fetchSpy.calls.reset();
    fetchSpy.and.returnValue(
      Promise.resolve({
        ...mockStatsData,
        selectedLanguageCode: 'es',
      })
    );

    const loadSpy = spyOn(component, 'loadStatsData').and.callThrough();
    component.onLanguageChange('es');
    await loadSpy.calls.mostRecent().returnValue;

    expect(component.selectedLanguageCode).toBe('es');
    expect(component.hasError).toBe(false);
    expect(component.isLoading).toBe(false);
    expect(fetchSpy).toHaveBeenCalledWith(
      'es',
      jasmine.anything(),
      jasmine.anything()
    );
  });
});
