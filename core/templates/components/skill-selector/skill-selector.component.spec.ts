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
 * @fileoverview Unit tests for SkillSelectorComponent.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  flushMicrotasks,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import {ClassroomBackendApiService} from 'domain/classroom/classroom-backend-api.service';
import {ShortSkillSummary} from 'domain/skill/short-skill-summary.model';
import {SkillSummary} from 'domain/skill/skill-summary.model';
import {CreatorTopicSummary} from 'domain/topic/creator-topic-summary.model';
import {
  TopicsAndSkillDashboardData,
  TopicsAndSkillsDashboardBackendApiService,
} from 'domain/topics_and_skills_dashboard/topics-and-skills-dashboard-backend-api.service';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {UserService} from 'services/user.service';
import {SkillSelectorComponent} from './skill-selector.component';

const createMockTopicSummary = (
  id: string,
  name: string,
  classroom: string | null
): CreatorTopicSummary => {
  return CreatorTopicSummary.createFromBackendDict({
    id,
    name,
    canonical_story_count: 0,
    subtopic_count: 1,
    total_skill_count: 1,
    total_published_node_count: 0,
    uncategorized_skill_count: 0,
    language_code: 'en',
    description: '',
    version: 1,
    additional_story_count: 0,
    topic_model_created_on: 1,
    topic_model_last_updated: 1,
    classroom,
    url_fragment: name.toLowerCase(),
    thumbnail_filename: '',
    thumbnail_bg_color: '',
    is_published: true,
    can_edit_topic: true,
    can_edit_question: true,
    total_upcoming_chapters_count: 0,
    total_overdue_chapters_count: 0,
    total_chapter_counts_for_each_story: [],
    published_chapter_counts_for_each_story: [],
  });
};

const createEmptyDashboardData = (
  topicSummaries: CreatorTopicSummary[]
): TopicsAndSkillDashboardData => {
  return {
    allClassroomNames: [],
    canDeleteTopic: false,
    canCreateTopic: false,
    canDeleteSkill: false,
    canCreateSkill: false,
    untriagedSkillSummaries: [],
    mergeableSkillSummaries: [],
    totalSkillCount: 0,
    topicSummaries,
    categorizedSkillsDict: {},
  };
};

describe('SkillSelectorComponent', () => {
  let component: SkillSelectorComponent;
  let fixture: ComponentFixture<SkillSelectorComponent>;
  let userService: UserService;
  let canUserAccessDashboardSpy: jasmine.Spy;
  let classroomBackendApiService: ClassroomBackendApiService;
  let dashboardBackendApiService: TopicsAndSkillsDashboardBackendApiService;
  let getAllClassroomsSpy: jasmine.Spy;
  let fetchDashboardDataSpy: jasmine.Spy;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [SkillSelectorComponent],
      providers: [
        UserService,
        ClassroomBackendApiService,
        TopicsAndSkillsDashboardBackendApiService,
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SkillSelectorComponent);
    component = fixture.componentInstance;
    userService = TestBed.inject(UserService);
    classroomBackendApiService = TestBed.inject(ClassroomBackendApiService);
    dashboardBackendApiService = TestBed.inject(
      TopicsAndSkillsDashboardBackendApiService
    );

    canUserAccessDashboardSpy = spyOn(
      userService,
      'canUserAccessTopicsAndSkillsDashboard'
    ).and.returnValue(Promise.resolve(true));
    getAllClassroomsSpy = spyOn(
      classroomBackendApiService,
      'getAllClassroomsSummaryAsync'
    ).and.returnValue(Promise.resolve([]));
    fetchDashboardDataSpy = spyOn(
      dashboardBackendApiService,
      'fetchDashboardDataAsync'
    ).and.returnValue(Promise.resolve(createEmptyDashboardData([])));
  });

  it('should emit selectedSkillId when setSelectedSkillId is called', () => {
    spyOn(component.selectedSkillIdChange, 'emit');
    component.selectedSkill = 'skill_1';
    component.setSelectedSkillId();
    expect(component.selectedSkillIdChange.emit).toHaveBeenCalledWith(
      'skill_1'
    );
  });

  it('should sort subtopic and untriaged skills according to selectedSortOrder', () => {
    const skills = [
      ShortSkillSummary.create('s2', 'Beta skill'),
      ShortSkillSummary.create('s1', 'Alpha skill'),
      ShortSkillSummary.create('s3', 'Gamma skill'),
    ];

    component.selectedSortOrder = 'default';
    expect(
      component.searchInSubtopicSkills(skills, '').map(s => s.description)
    ).toEqual(['Beta skill', 'Alpha skill', 'Gamma skill']);

    component.selectedSortOrder = 'asc';
    expect(
      component.searchInSubtopicSkills(skills, '').map(s => s.description)
    ).toEqual(['Alpha skill', 'Beta skill', 'Gamma skill']);

    component.selectedSortOrder = 'desc';
    expect(
      component.searchInSubtopicSkills(skills, '').map(s => s.description)
    ).toEqual(['Gamma skill', 'Beta skill', 'Alpha skill']);

    component.untriagedSkillSummaries = [
      SkillSummary.createFromBackendDict({
        id: 'u1',
        description: 'Untriaged 1',
        language_code: 'en',
        version: 1,
        misconception_count: 0,
        skill_model_created_on: 1,
        skill_model_last_updated: 1,
      }),
      SkillSummary.createFromBackendDict({
        id: 'u2',
        description: 'Untriaged 2',
        language_code: 'en',
        version: 1,
        misconception_count: 0,
        skill_model_created_on: 1,
        skill_model_last_updated: 1,
      }),
    ];
    component.skillIdsToExclude = new Set(['u1']);
    expect(
      component.searchInUntriagedSkillSummaries('').map(s => s.id)
    ).toEqual(['u2']);
  });

  it('should omit empty topics/subtopics, place Other Skills last, and manage Browse dots', () => {
    component.categorizedSkills = {
      Quadratics: {
        uncategorized: [ShortSkillSummary.create('s3', 'Other Quadratic')],
        Parabolas: [ShortSkillSummary.create('s1', 'Vertex form')],
        EmptySubtopic: [],
      },
      EmptyTopic: {
        uncategorized: [],
      },
    };
    component.ngOnChanges();

    expect(component.browseTopicNavItems.length).toBe(1);
    expect(component.browseTopicNavItems[0].topicName).toBe('Quadratics');
    expect(
      component.browseTopicNavItems[0].subtopics.map(s => s.displayName)
    ).toEqual(['Parabolas', 'Other Skills']);

    // Expanding a topic activates its first subtopic with no spurious dot.
    component.onTopicClick(component.browseTopicNavItems[0]);
    expect(component.expandedTopics.has('Quadratics')).toBeTrue();
    expect(component.browseHeader).toBe('Quadratics > Parabolas');
    expect(component.browseSkills.map(s => s.id)).toEqual(['s1']);
    expect(component.shouldShowTopicDot('Quadratics')).toBeFalse();
    expect(
      component.shouldShowSubtopicDot('Quadratics', 'Parabolas')
    ).toBeFalse();

    // Collapsing the topic shows the active-view dot on the topic.
    component.onTopicClick(component.browseTopicNavItems[0]);
    expect(component.expandedTopics.has('Quadratics')).toBeFalse();
    expect(component.shouldShowTopicDot('Quadratics')).toBeTrue();
    expect(
      component.shouldShowSubtopicDot('Quadratics', 'Parabolas')
    ).toBeTrue();

    // Expanding Topic B, selecting subtopic in Topic A, then collapsing B must NOT show a dot on A.
    component.categorizedSkills = {
      TopicA: {
        uncategorized: [],
        SubA: [ShortSkillSummary.create('s1', 'Skill A')],
      },
      TopicB: {
        uncategorized: [],
        SubB: [ShortSkillSummary.create('s2', 'Skill B')],
      },
    };
    component.expandedTopics.clear();
    component.recomputeDerivedState();
    const [topicA, topicB] = component.browseTopicNavItems;
    component.onTopicClick(topicB);
    component.onTopicClick(topicA);
    component.onTopicClick(topicB);
    expect(component.expandedTopics.has('TopicA')).toBeTrue();
    expect(component.expandedTopics.has('TopicB')).toBeFalse();
    expect(component.shouldShowTopicDot('TopicA')).toBeFalse();
    expect(component.shouldShowSubtopicDot('TopicA', 'SubA')).toBeFalse();
  });

  it('should deduplicate search results, rank Found in paths, and support subtopic/topic filter chips', () => {
    const sharedSkill = ShortSkillSummary.create(
      's1',
      'Finding the Y-intercept'
    );
    const otherSkill = ShortSkillSummary.create('s2', 'X-Axis Intercepts');
    component.categorizedSkills = {
      'Linear Functions': {
        uncategorized: [],
        Intercepts: [sharedSkill, otherSkill],
      },
      Quadratics: {
        uncategorized: [],
        Parabolas: [sharedSkill],
        Factoring: [ShortSkillSummary.create('s3', 'Factoring quadratics')],
      },
    };
    component.topicNameToId.set('Quadratics', 't_quad');
    component.topicNameToId.set('Linear Functions', 't_lin');
    component.topicNameToClassroomId.set('Quadratics', 'c_math');
    component.topicNameToClassroomId.set('Linear Functions', 'c_math');
    component.activeTopicId = 't_quad';
    component.activeClassroomId = 'c_math';
    component.recomputeDerivedState();

    // Start searching from Browse mode with active subtopic auto-creates filter chip.
    const quadTopic = component.browseTopicNavItems[1];
    expect(quadTopic.subtopics.map(s => s.displayName)).toEqual([
      'Factoring',
      'Parabolas',
    ]);
    component.onSubtopicClick('Quadratics', quadTopic.subtopics[1]);
    component.skillFilterText = 'intercept';
    component.onSearchTextChange();
    expect(component.searchSubtopicFilter?.subtopicDisplayName).toBe(
      'Parabolas'
    );
    expect(component.searchResults.length).toBe(1);
    expect(component.searchResults[0].id).toBe('s1');
    // Filtered subtopic path must appear first in "Found in".
    expect(component.searchResults[0].paths[0].topicName).toBe('Quadratics');
    expect(
      component.getAdditionalPathsTooltip(component.searchResults[0])
    ).toBe('Linear Functions > Intercepts');

    // "View all [Topic] Skills" scopes search to that parent topic.
    component.viewAllTopicSkillsInSearch();
    expect(component.searchSubtopicFilter).toBeNull();
    expect(component.searchTopicFilter).toBe('Quadratics');
    expect(component.searchResults.map(r => r.id)).toEqual(['s1']);
    expect(component.searchResults[0].paths[0].topicName).toBe('Quadratics');

    // Removing topic filter chip shows all deduplicated matches with activeTopicId first.
    component.removeSearchTopicFilter();
    expect(component.searchResults.map(r => r.id)).toEqual(['s1', 's2']);
    expect(component.searchResults[0].paths[0].topicName).toBe('Quadratics');

    // Removing subtopic filter chip directly and sorting in Search mode.
    component.onSubtopicClick('Quadratics', quadTopic.subtopics[0]);
    component.removeSearchSubtopicFilter();
    expect(component.searchSubtopicFilter).toBeNull();
    component.selectedSortOrder = 'asc';
    component.onSortOrderChange();
    expect(component.searchResults.map(r => r.id)).toEqual(['s1', 's2']);

    // Clearing search while a normal subtopic filter chip is active returns to Browse mode for it.
    component.onSubtopicClick('Quadratics', quadTopic.subtopics[0]);
    component.clearSearch();
    expect(component.isSearchMode).toBeFalse();
    expect(component.activeSubtopic?.topicName).toBe('Quadratics');
    expect(component.expandedTopics.has('Quadratics')).toBeTrue();
  });

  it(
    'should scope topics by selectedClassroomId excluding unassigned topics ' +
      'and hide dropdown for non-admins',
    fakeAsync(() => {
      getAllClassroomsSpy.and.returnValue(
        Promise.resolve([
          {
            classroom_id: 'c_math',
            name: 'Math',
            url_fragment: 'math',
            teaser_text: '',
            is_published: true,
            thumbnail_filename: '',
            thumbnail_bg_color: '',
          },
        ])
      );
      fetchDashboardDataSpy.and.returnValue(
        Promise.resolve(
          createEmptyDashboardData([
            createMockTopicSummary('t_alg', 'Algebra', 'Math'),
            createMockTopicSummary('t_un', 'Unassigned', null),
            createMockTopicSummary('t_unk', 'UnknownClassTopic', 'NonExistent'),
          ])
        )
      );

      component.categorizedSkills = {
        Algebra: {
          uncategorized: [],
          Equations: [ShortSkillSummary.create('s1', 'Linear equations')],
          Inequalities: [
            ShortSkillSummary.create('s3', 'Solving inequalities'),
          ],
        },
        Unassigned: {
          uncategorized: [],
          Misc: [ShortSkillSummary.create('s2', 'Misc skill')],
        },
      };
      component.activeClassroomId = 'c_math';
      component.activeTopicId = 't_alg';

      component.ngOnInit();
      flushMicrotasks();

      expect(component.canFilterByClassroom).toBeTrue();
      expect(component.browseTopicNavItems.map(t => t.topicName)).toEqual([
        'Algebra',
      ]);
      expect(component.expandedTopics.has('Algebra')).toBeTrue();
      expect(component.browseHeader).toBe('Algebra > Equations');

      // Searching immediately after auto-selected activeTopicId does not trap user in a filter chip.
      component.skillFilterText = 'inequalities';
      component.onSearchTextChange();
      expect(component.searchSubtopicFilter).toBeNull();
      expect(component.searchResults.map(r => r.id)).toEqual(['s3']);
      component.clearSearch();

      // Enforcing allowSkillsFromOtherTopics = false scopes to activeTopicId and hides classroom dropdown.
      component.allowSkillsFromOtherTopics = false;
      component.selectedClassroomId = '';
      component.recomputeDerivedState();
      expect(component.canFilterByClassroom).toBeFalse();
      expect(component.browseTopicNavItems.map(t => t.topicName)).toEqual([
        'Algebra',
      ]);
      component.allowSkillsFromOtherTopics = true;
      component.selectedClassroomId = 'c_math';
      component.recomputeDerivedState();

      // Stale classroom change clears activeSubtopic, searchSubtopicFilter, and searchTopicFilter.
      component.activeSubtopic = {
        topicName: 'MissingTopic',
        subtopicRawName: 'Sub',
        subtopicDisplayName: 'Sub',
      };
      component.searchSubtopicFilter = {
        topicName: 'MissingTopic',
        subtopicRawName: 'Sub',
        subtopicDisplayName: 'Sub',
      };
      component.searchTopicFilter = 'MissingTopic';
      component.onClassroomChange();
      expect(component.activeSubtopic).toBeNull();
      expect(component.searchSubtopicFilter).toBeNull();
      expect(component.searchTopicFilter).toBeNull();

      // API failure hides classroom dropdown and clears selectedClassroomId.
      component.topicNameToClassroomId.clear();
      getAllClassroomsSpy.and.returnValue(Promise.reject('401'));
      fetchDashboardDataSpy.and.returnValue(Promise.reject('401'));
      component.activeTopicId = undefined;
      component.activeClassroomId = undefined;
      component.ngOnInit();
      flushMicrotasks();

      expect(component.canFilterByClassroom).toBeFalse();
      expect(component.selectedClassroomId).toBe('');

      // Re-init with non-matching activeTopicId covers unmatched branch.
      component.activeTopicId = 'nonexistent';
      component.ngOnInit();
      flushMicrotasks();
      expect(component.expandedTopics.has('nonexistent')).toBeFalse();
    })
  );

  it('should cover untriaged navigation, Search mode toggles, tooltips, and edge cases', () => {
    // Cover empty/undefined categorizedSkills guard before setting data.
    component.recomputeDerivedState();
    expect(component.browseTopicNavItems).toEqual([]);

    component.categorizedSkills = {
      TopicA: {
        uncategorized: [],
        SubA: [ShortSkillSummary.create('s1', 'Shared vertex skill')],
      },
      TopicB: {
        uncategorized: [],
        SubB: [
          ShortSkillSummary.create('s1', 'Shared vertex skill'),
          ShortSkillSummary.create('s2', 'Other vertex skill'),
        ],
      },
    };
    component.untriagedSkillSummaries = [
      SkillSummary.createFromBackendDict({
        id: 's1',
        description: 'Shared vertex skill',
        language_code: 'en',
        version: 1,
        misconception_count: 0,
        skill_model_created_on: 1,
        skill_model_last_updated: 1,
      }),
      SkillSummary.createFromBackendDict({
        id: 'u1',
        description: 'Untriaged vertex skill',
        language_code: 'en',
        version: 1,
        misconception_count: 0,
        skill_model_created_on: 1,
        skill_model_last_updated: 1,
      }),
    ];
    component.topicNameToClassroomId.set('TopicA', 'c_only');
    component.activeClassroomId = 'c_only';
    component.recomputeDerivedState();

    // Browse mode Untriaged click: no dot while actively viewing Untriaged.
    component.onUntriagedClick();
    expect(component.browseHeader).toBe('Untriaged Skills');
    expect(component.browseSkills.map(s => s.id)).toEqual(['s1', 'u1']);
    expect(
      component.shouldShowTopicDot(component.untriagedTopicKey)
    ).toBeFalse();

    // Starting Search from Untriaged auto-adds Untriaged filter chip; exiting returns to Untriaged.
    component.skillFilterText = 'vertex';
    component.onSearchTextChange();
    expect(component.searchSubtopicFilter?.topicName).toBe(
      component.untriagedTopicKey
    );
    expect(component.searchResults.map(r => r.id)).toEqual(['u1']);
    component.skillFilterText = '';
    component.onSearchTextChange();
    expect(component.activeSubtopic?.topicName).toBe(
      component.untriagedTopicKey
    );

    // Search mode: toggle Untriaged & Subtopic filter chips on/off and click topic header.
    component.activeSubtopic = null;
    component.skillFilterText = 'vertex';
    component.onSearchTextChange();
    expect(component.searchResults[0].priority).toBe(1);
    component.onTopicClick(component.browseTopicNavItems[0]);
    const subA = component.browseTopicNavItems[0].subtopics[0];
    component.onSubtopicClick('TopicA', subA);
    expect(component.searchSubtopicFilter?.subtopicRawName).toBe('SubA');
    component.onSubtopicClick('TopicA', subA);
    expect(component.searchSubtopicFilter).toBeNull();
    component.onUntriagedClick();
    expect(component.searchSubtopicFilter?.topicName).toBe(
      component.untriagedTopicKey
    );
    component.viewAllTopicSkillsInSearch();
    expect(component.searchTopicFilter).toBeNull();
    component.onUntriagedClick();
    component.onUntriagedClick();
    expect(component.searchSubtopicFilter).toBeNull();

    // Search mode dot check when lastClickedNavKey differs.
    component.searchSubtopicFilter = {
      topicName: 'TopicA',
      subtopicRawName: 'SubA',
      subtopicDisplayName: 'SubA',
    };
    component.lastClickedNavKey = 'other';
    expect(component.shouldShowTopicDot('TopicA')).toBeTrue();
    expect(component.shouldShowTopicDot('OtherTopic')).toBeFalse();
    expect(component.shouldShowSubtopicDot('TopicA', 'SubA')).toBeTrue();
    expect(component.shouldShowSubtopicDot('OtherTopic', 'SubA')).toBeFalse();

    // Exiting search with no subtopic filter, plus missing topic/subtopic in Browse mode.
    component.searchSubtopicFilter = null;
    component.skillFilterText = '';
    component.onSearchTextChange();
    component.activeSubtopic = {
      topicName: 'MissingTopic',
      subtopicRawName: 'SubA',
      subtopicDisplayName: 'SubA',
    };
    component.recomputeDerivedState();
    expect(component.browseSkills).toEqual([]);
    component.activeSubtopic = {
      topicName: 'TopicA',
      subtopicRawName: 'MissingSub',
      subtopicDisplayName: 'MissingSub',
    };
    component.recomputeDerivedState();
    expect(component.browseSkills).toEqual([]);

    // Tooltip toggle, selectSkillById, keyboard activation, and trackBy helpers.
    const dummyEvent = new Event('click');
    component.toggleSkillTooltip('s1', dummyEvent);
    expect(component.expandedTooltipSkillId).toBe('s1');
    component.toggleSkillTooltip('s1', dummyEvent);
    expect(component.expandedTooltipSkillId).toBeNull();

    component.userCanEditSkills = false;
    component.selectSkillById('s1');
    expect(component.selectedSkill).not.toBe('s1');
    component.userCanEditSkills = true;
    component.selectSkillById('s1');
    expect(component.selectedSkill).toBe('s1');

    // Verify onClassroomChange keeps valid selections intact.
    component.activeSubtopic = {
      topicName: 'TopicA',
      subtopicRawName: 'SubA',
      subtopicDisplayName: 'SubA',
    };
    component.searchSubtopicFilter = {
      topicName: 'TopicA',
      subtopicRawName: 'SubA',
      subtopicDisplayName: 'SubA',
    };
    component.searchTopicFilter = 'TopicA';
    component.selectedClassroomId = '';
    component.onClassroomChange();
    expect(component.activeSubtopic?.topicName).toBe('TopicA');

    expect(
      component.trackByTopicName(0, component.browseTopicNavItems[0])
    ).toBe('TopicA');
    expect(component.trackBySubtopicName(0, subA)).toBe('SubA');
    expect(component.trackBySkillId(0, {id: 's1'})).toBe('s1');

    const i18nService = TestBed.inject(I18nLanguageCodeService);
    spyOn(i18nService, 'isCurrentLanguageRTL').and.returnValue(true);
    expect(component.isLanguageRTL()).toBeTrue();
  });

  it(
    'should skip dashboard fetch for non-dashboard users and ' +
      'auto-derive active classroom for dropdown and search ranking',
    fakeAsync(() => {
      // Non-dashboard users should not trigger dashboard fetch.
      canUserAccessDashboardSpy.and.returnValue(Promise.resolve(false));
      fetchDashboardDataSpy.calls.reset();
      component.ngOnInit();
      flushMicrotasks();
      expect(fetchDashboardDataSpy).not.toHaveBeenCalled();

      // Auto-derive active classroom from activeTopicId when unset.
      canUserAccessDashboardSpy.and.returnValue(Promise.resolve(true));
      getAllClassroomsSpy.and.returnValue(
        Promise.resolve([
          {
            classroom_id: 'c_math',
            name: 'Math',
            url_fragment: 'math',
            teaser_text: '',
            is_published: true,
            thumbnail_filename: '',
            thumbnail_bg_color: '',
          },
          {
            classroom_id: 'c_sci',
            name: 'Science',
            url_fragment: 'science',
            teaser_text: '',
            is_published: true,
            thumbnail_filename: '',
            thumbnail_bg_color: '',
          },
        ])
      );
      fetchDashboardDataSpy.and.returnValue(
        Promise.resolve(
          createEmptyDashboardData([
            createMockTopicSummary('t_1', 'Fractions', 'Math'),
            createMockTopicSummary('t_2', 'Decimals', 'Math'),
            createMockTopicSummary('t_3', 'Physics', 'Science'),
            createMockTopicSummary('t_4', 'Unattached', null),
          ])
        )
      );
      component.categorizedSkills = {
        Physics: {
          uncategorized: [ShortSkillSummary.create('s_sci', 'Common skill S')],
        },
        Decimals: {
          uncategorized: [ShortSkillSummary.create('s_dec', 'Common skill D')],
        },
        Fractions: {
          uncategorized: [ShortSkillSummary.create('s_frac', 'Common skill F')],
        },
      };
      component.activeTopicId = 't_1';
      component.activeClassroomId = undefined;
      component.selectedClassroomId = '';
      component.ngOnInit();
      flushMicrotasks();
      expect(component.selectedClassroomId).toBe('c_math');

      // Switch to All Classrooms and verify derived classroom still
      // ranks same-classroom skills ahead of other classrooms, while
      // topics are sorted alphabetically in Browse mode.
      component.selectedClassroomId = '';
      component.onClassroomChange();
      expect(component.browseTopicNavItems.map(t => t.topicName)).toEqual([
        'Decimals',
        'Fractions',
        'Physics',
      ]);
      component.skillFilterText = 'Common skill';
      component.onSearchTextChange();
      expect(component.searchResults.map(r => r.id)).toEqual([
        's_frac',
        's_dec',
        's_sci',
      ]);

      // Untriaged skills are hidden when a classroom is selected and format
      // without "> Other Skills" under All Classrooms.
      component.untriagedSkillSummaries = [
        SkillSummary.createFromBackendDict({
          id: 'u_1',
          description: 'Common skill U',
          language_code: 'en',
          version: 1,
          misconception_count: 0,
          skill_model_created_on: 1,
          skill_model_last_updated: 1,
        }),
      ];
      component.activeSubtopic = {
        topicName: component.untriagedTopicKey,
        subtopicRawName: component.untriagedTopicKey,
        subtopicDisplayName: 'Untriaged Skills',
      };
      component.searchSubtopicFilter = {...component.activeSubtopic};
      component.onClassroomChange();
      expect(component.visibleUntriagedSkills.length).toBe(1);
      expect(
        component.formatPath({
          topicName: 'Untriaged Skills',
          subtopicDisplayName: '',
          subtopicRawName: component.untriagedTopicKey,
        })
      ).toBe('Untriaged Skills');
      component.selectedClassroomId = 'c_math';
      component.onClassroomChange();
      expect(component.visibleUntriagedSkills).toEqual([]);
      expect(component.activeSubtopic).toBeNull();
      expect(component.searchSubtopicFilter).toBeNull();

      // When activeTopicId has no matching classroom, it stays empty.
      component.activeTopicId = 't_4';
      component.selectedClassroomId = '';
      component.ngOnInit();
      flushMicrotasks();
      expect(component.selectedClassroomId).toBe('');

      component.activeTopicId = 'unknown_topic_id';
      component.selectedClassroomId = '';
      component.ngOnInit();
      flushMicrotasks();
      expect(component.selectedClassroomId).toBe('');
    })
  );
});
