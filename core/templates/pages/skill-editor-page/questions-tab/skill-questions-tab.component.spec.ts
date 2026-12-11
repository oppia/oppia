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
 * @fileoverview Unit tests for the Skill question tab Component.
 */

import {
  ComponentFixture,
  TestBed,
  fakeAsync,
  tick,
} from '@angular/core/testing';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import {SkillEditorStateService} from '../services/skill-editor-state.service';
import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {Skill} from 'domain/skill/skill.model';
import {SkillQuestionsTabComponent} from './skill-questions-tab.component';
import {TopicsAndSkillsDashboardBackendApiService} from 'domain/topics_and_skills_dashboard/topics-and-skills-dashboard-backend-api.service';
import {ShortSkillSummary} from 'domain/skill/short-skill-summary.model';
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';

describe('Skill question tab component', () => {
  let component: SkillQuestionsTabComponent;
  let fixture: ComponentFixture<SkillQuestionsTabComponent>;
  let skillEditorStateService: SkillEditorStateService;
  let topicsAndSkillsDashboardBackendApiService: TopicsAndSkillsDashboardBackendApiService;
  let initEventEmitter = new EventEmitter();
  let sampleSkill: Skill;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SkillQuestionsTabComponent],
      providers: [
        SkillEditorStateService,
        TopicsAndSkillsDashboardBackendApiService,
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    })
      .overrideComponent(SkillQuestionsTabComponent, {
        set: {imports: [], schemas: [NO_ERRORS_SCHEMA]},
      })
      .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(SkillQuestionsTabComponent);
    component = fixture.componentInstance;
    skillEditorStateService = TestBed.inject(SkillEditorStateService);
    topicsAndSkillsDashboardBackendApiService = TestBed.inject(
      TopicsAndSkillsDashboardBackendApiService
    );

    let misconceptionDict1 = {
      id: 2,
      name: 'test name',
      notes: 'test notes',
      feedback: 'test feedback',
      must_be_addressed: true,
    };

    const rubricDict = {
      difficulty: 'medium',
      explanations: ['explanation'],
    };

    const skillContentsDict = {
      explanation: {
        html: 'test explanation',
        content_id: 'explanation',
      },
      recorded_voiceovers: {
        voiceovers_mapping: {},
      },
    };

    sampleSkill = Skill.createFromBackendDict({
      id: 'skill1',
      description: 'test description 1',
      misconceptions: [misconceptionDict1],
      rubrics: [rubricDict],
      skill_contents: skillContentsDict,
      language_code: 'en',
      version: 3,
      next_misconception_id: 3,
      prerequisite_skill_ids: ['skill_1'],
      superseding_skill_id: 'skill0',
      all_questions_merged: true,
    });

    spyOnProperty(skillEditorStateService, 'onSkillChange').and.returnValue(
      initEventEmitter
    );
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should fetch skill when initialized', fakeAsync(() => {
    const fetchSkillSpy = spyOn(
      skillEditorStateService,
      'getSkill'
    ).and.returnValue(sampleSkill);
    spyOn(skillEditorStateService, 'getGroupedSkillSummaries');
    spyOn(
      topicsAndSkillsDashboardBackendApiService,
      'fetchDashboardDataAsync'
    ).and.returnValue(
      Promise.resolve({
        categorizedSkillsDict: {},
        untriagedSkillSummaries: [],
        topicSummaries: [],
        totalSkillCount: 0,
        allClassroomNames: [],
        mergeableSkillSummaries: [],
        canDeleteTopic: false,
        canCreateTopic: false,
        canDeleteSkill: false,
        canCreateSkill: false,
      })
    );
    component.ngOnInit();
    initEventEmitter.emit();
    tick();

    expect(fetchSkillSpy).toHaveBeenCalled();
    expect(skillEditorStateService.getGroupedSkillSummaries).toHaveBeenCalled();
  }));

  it('should not initialize when skill is not available', () => {
    const fetchSkillSpy = spyOn(skillEditorStateService, 'getSkill');
    spyOn(skillEditorStateService, 'getGroupedSkillSummaries');

    component.ngOnInit();

    expect(fetchSkillSpy).toHaveBeenCalled();
    expect(
      skillEditorStateService.getGroupedSkillSummaries
    ).not.toHaveBeenCalled();
  });

  it('should initialize when skill is available', fakeAsync(() => {
    const fetchSkillSpy = spyOn(
      skillEditorStateService,
      'getSkill'
    ).and.returnValue(sampleSkill);
    spyOn(skillEditorStateService, 'getGroupedSkillSummaries');
    spyOn(
      topicsAndSkillsDashboardBackendApiService,
      'fetchDashboardDataAsync'
    ).and.returnValue(
      Promise.resolve({
        categorizedSkillsDict: {},
        untriagedSkillSummaries: [],
        topicSummaries: [],
        totalSkillCount: 0,
        allClassroomNames: [],
        mergeableSkillSummaries: [],
        canDeleteTopic: false,
        canCreateTopic: false,
        canDeleteSkill: false,
        canCreateSkill: false,
      })
    );

    component.ngOnInit();
    tick();

    expect(fetchSkillSpy).toHaveBeenCalled();
    expect(skillEditorStateService.getGroupedSkillSummaries).toHaveBeenCalled();
  }));

  it('should load skills categorized by topics', fakeAsync(() => {
    const mockCategorizedSkills = {
      'Test Topic': {
        uncategorized: [],
        'Test Subtopic': [ShortSkillSummary.create('skill1', 'Test Skill 1')],
      },
    };
    spyOn(skillEditorStateService, 'getSkill').and.returnValue(sampleSkill);
    spyOn(skillEditorStateService, 'getGroupedSkillSummaries');
    spyOn(
      topicsAndSkillsDashboardBackendApiService,
      'fetchDashboardDataAsync'
    ).and.returnValue(
      Promise.resolve({
        categorizedSkillsDict: mockCategorizedSkills,
        untriagedSkillSummaries: [],
        topicSummaries: [],
        totalSkillCount: 0,
        allClassroomNames: [],
        mergeableSkillSummaries: [],
        canDeleteTopic: false,
        canCreateTopic: false,
        canDeleteSkill: false,
        canCreateSkill: false,
      })
    );

    component.ngOnInit();
    tick();

    expect(component.skillsCategorizedByTopics).toEqual(mockCategorizedSkills);
  }));

  it('should handle error when fetching dashboard data fails', fakeAsync(() => {
    spyOn(skillEditorStateService, 'getSkill').and.returnValue(sampleSkill);
    spyOn(skillEditorStateService, 'getGroupedSkillSummaries');
    spyOn(
      topicsAndSkillsDashboardBackendApiService,
      'fetchDashboardDataAsync'
    ).and.returnValue(Promise.reject());

    component.ngOnInit();
    tick();

    expect(component.skillsCategorizedByTopics).toEqual({});
    expect(component.untriagedSkillSummaries).toEqual([]);
  }));
});
