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

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {ClassroomBackendApiService} from 'domain/classroom/classroom-backend-api.service';
import {ShortSkillSummary} from 'domain/skill/short-skill-summary.model';
import {SkillSummary} from 'domain/skill/skill-summary.model';
import {UserService} from 'services/user.service';
import {SkillSelectorComponent} from './skill-selector.component';

/**
 * @fileoverview Unit tests for SkillSelectorComponent.
 */

describe('SkillSelectorComponent', () => {
  let component: SkillSelectorComponent;
  let fixture: ComponentFixture<SkillSelectorComponent>;
  let userService: UserService;
  let classroomBackendApiService: ClassroomBackendApiService;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [SkillSelectorComponent],
      providers: [UserService, ClassroomBackendApiService],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SkillSelectorComponent);
    component = fixture.componentInstance;
    userService = TestBed.inject(UserService);
    classroomBackendApiService = TestBed.inject(ClassroomBackendApiService);
  });

  beforeEach(() => {
    spyOn(userService, 'canUserAccessTopicsAndSkillsDashboard').and.returnValue(
      Promise.resolve(true)
    );
    spyOn(
      classroomBackendApiService,
      'getAllClassroomsSummaryAsync'
    ).and.returnValue(Promise.resolve([]));
    spyOn(
      classroomBackendApiService,
      'getAllTopicsToClassroomRelation'
    ).and.returnValue(Promise.resolve([]));
  });

  it('should initialize topic and subtopic filters to unchecked state', () => {
    component.categorizedSkills = {
      topic1: {
        uncategorized: [
          ShortSkillSummary.create('skill1', 'Skill 1 description.'),
        ],
        subtopic1: [ShortSkillSummary.create('skill2', 'Skill 2 description.')],
        subtopic2: [ShortSkillSummary.create('skill3', 'Skill 3 description.')],
      },
    };

    expect(component.topicFilterList).toEqual([]);
    expect(component.subTopicFilterDict).toEqual({});

    component.ngOnInit();

    // Expecting all topics and subtopics to be unchecked after initialization.
    expect(component.topicFilterList).toEqual([
      {
        topicName: 'topic1',
        checked: false,
      },
    ]);
    expect(component.subTopicFilterDict).toEqual({
      topic1: [
        {
          subTopicName: 'uncategorized',
          checked: false,
        },
        {
          subTopicName: 'subtopic1',
          checked: false,
        },
        {
          subTopicName: 'subtopic2',
          checked: false,
        },
      ],
    });
  });

  it('should check if skill is empty', () => {
    let categorizedSkills = {
      topic1: {
        uncategorized: [
          ShortSkillSummary.create('skill1', 'Skill 1 description.'),
        ],
        subtopic1: [ShortSkillSummary.create('skill2', 'Skill 2 description.')],
        subtopic2: [],
      },
    };

    expect(component.checkIfEmpty(categorizedSkills.topic1.subtopic1)).toBe(
      false
    );
    expect(component.checkIfEmpty(categorizedSkills.topic1.subtopic2)).toBe(
      true
    );
  });

  it('should check if topic is empty', () => {
    // An empty topic must have an empty 'uncategorized' subtopic.
    component.currCategorizedSkills = {
      topic1: {
        uncategorized: [
          ShortSkillSummary.create('skill1', 'Skill 1 description.'),
        ],
        subtopic1: [ShortSkillSummary.create('skill2', 'Skill 2 description.')],
      },
      topic2: {
        uncategorized: [],
      },
    };

    expect(component.checkTopicIsNotEmpty('topic1')).toBe(true);
    expect(component.checkTopicIsNotEmpty('topic2')).toBe(false);
  });

  describe('search filter visibility', () => {
    beforeEach(() => {
      component.categorizedSkills = {
        topic1: {
          uncategorized: [],
          subtopic1: [ShortSkillSummary.create('skill1', 'Addition')],
        },
        topic2: {
          uncategorized: [],
          subtopic2: [ShortSkillSummary.create('skill2', 'Multiplication')],
          subtopic3: [ShortSkillSummary.create('skill3', 'Subtraction')],
        },
      };
      component.ngOnInit();
    });

    it('should show all filters without a search', () => {
      expect(component.visibleTopicFilterList).toEqual(
        component.topicFilterList
      );
      expect(component.visibleSubTopicFilterDict).toEqual(
        component.subTopicFilterDict
      );
    });

    it('should show only the matching subtopic within a topic', () => {
      component.skillFilterText = 'Multiplication';
      component.updateVisibleFilterLists();

      expect(component.visibleTopicFilterList).toEqual([
        component.topicFilterList[1],
      ]);
      expect(component.visibleSubTopicFilterDict).toEqual({
        topic2: [component.subTopicFilterDict.topic2[1]],
      });
    });

    it('should hide filters when no skill matches', () => {
      component.skillFilterText = 'No matching skill';
      component.updateVisibleFilterLists();

      expect(component.visibleTopicFilterList).toEqual([]);
      expect(component.visibleSubTopicFilterDict).toEqual({});
    });

    it('should show all filters after clearing the search', () => {
      component.skillFilterText = 'Multiplication';
      component.updateVisibleFilterLists();
      component.skillFilterText = '';
      component.updateVisibleFilterLists();

      expect(component.visibleTopicFilterList).toEqual(
        component.topicFilterList
      );
      expect(component.visibleSubTopicFilterDict).toEqual(
        component.subTopicFilterDict
      );
    });

    it('should preserve checked subtopics while searching', () => {
      component.subTopicFilterDict.topic2[1].checked = true;
      component.skillFilterText = 'No matching skill';
      component.updateVisibleFilterLists();

      expect(component.subTopicFilterDict.topic2[1].checked).toBe(true);
    });

    it('should treat whitespace-only searches as empty', () => {
      component.skillFilterText = '   ';
      component.updateVisibleFilterLists();

      expect(component.visibleTopicFilterList).toEqual(
        component.topicFilterList
      );
      expect(component.visibleSubTopicFilterDict).toEqual(
        component.subTopicFilterDict
      );
    });
  });

  it('should ignore inherited topic names when no skill matches', () => {
    component.categorizedSkills = {
      constructor: {
        uncategorized: [ShortSkillSummary.create('skill1', 'Addition')],
      },
    };
    component.ngOnInit();
    component.skillFilterText = 'Multiplication';
    component.updateVisibleFilterLists();

    expect(component.visibleTopicFilterList).toEqual([]);
    expect(component.visibleSubTopicFilterDict).toEqual({});
  });

  it('should set selected skill Id when user clicks on radio button', () => {
    component.selectedSkill = 'skill1';
    spyOn(component.selectedSkillIdChange, 'emit');

    component.setSelectedSkillId();

    expect(component.selectedSkillIdChange.emit).toHaveBeenCalledWith('skill1');
  });

  it(
    'should display subtopics from all topics in the subtopic filter if' +
      ' no topic is checked',
    () => {
      component.categorizedSkills = {
        topic1: {
          uncategorized: [
            ShortSkillSummary.create('skill1', 'Skill 1 description.'),
          ],
          subtopic1: [
            ShortSkillSummary.create('skill2', 'Skill 2 description.'),
          ],
        },
        topic2: {
          uncategorized: [
            ShortSkillSummary.create('skill4', 'Skill 4 description.'),
          ],
        },
      };

      component.ngOnInit();

      component.subTopicFilterDict = {};

      component.updateSkillsListOnTopicFilterChange();

      // All subtopics from all topics is included in the subtopic filter dict.
      expect(component.subTopicFilterDict).toEqual({
        topic1: [
          {
            subTopicName: 'uncategorized',
            checked: false,
          },
          {
            subTopicName: 'subtopic1',
            checked: false,
          },
        ],
        topic2: [
          {
            subTopicName: 'uncategorized',
            checked: false,
          },
        ],
      });
    }
  );

  it('should update skill list when user filters skills by only topics', () => {
    component.categorizedSkills = {
      topic1: {
        uncategorized: [
          ShortSkillSummary.create('skill1', 'Skill 1 description.'),
        ],
        subtopic1: [ShortSkillSummary.create('skill2', 'Skill 2 description.')],
        subtopic2: [ShortSkillSummary.create('skill3', 'Skill 3 description.')],
      },
      topic2: {
        uncategorized: [
          ShortSkillSummary.create('skill4', 'Skill 4 description.'),
        ],
        subtopic3: [ShortSkillSummary.create('skill5', 'Skill 5 description.')],
        subtopic4: [ShortSkillSummary.create('skill6', 'Skill 6 description.')],
      },
    };
    component.ngOnInit();

    // User checks the 'topic1' radio button.
    component.topicFilterList = [
      {
        topicName: 'topic1',
        checked: true,
      },
      {
        topicName: 'topic2',
        checked: false,
      },
    ];

    expect(component.currCategorizedSkills).toEqual({
      topic1: {
        uncategorized: [
          ShortSkillSummary.create('skill1', 'Skill 1 description.'),
        ],
        subtopic1: [ShortSkillSummary.create('skill2', 'Skill 2 description.')],
        subtopic2: [ShortSkillSummary.create('skill3', 'Skill 3 description.')],
      },
      topic2: {
        uncategorized: [
          ShortSkillSummary.create('skill4', 'Skill 4 description.'),
        ],
        subtopic3: [ShortSkillSummary.create('skill5', 'Skill 5 description.')],
        subtopic4: [ShortSkillSummary.create('skill6', 'Skill 6 description.')],
      },
    });

    component.updateSkillsListOnTopicFilterChange();

    expect(component.currCategorizedSkills).toEqual({
      topic1: {
        uncategorized: [
          ShortSkillSummary.create('skill1', 'Skill 1 description.'),
        ],
        subtopic1: [ShortSkillSummary.create('skill2', 'Skill 2 description.')],
        subtopic2: [ShortSkillSummary.create('skill3', 'Skill 3 description.')],
      },
    });
  });

  it(
    'should update skill list when user filters skills by' +
      ' topics and subtopics',
    () => {
      component.categorizedSkills = {
        topic1: {
          uncategorized: [
            ShortSkillSummary.create('skill1', 'Skill 1 description.'),
          ],
          subtopic1: [
            ShortSkillSummary.create('skill2', 'Skill 2 description.'),
          ],
          subtopic2: [
            ShortSkillSummary.create('skill3', 'Skill 3 description.'),
          ],
        },
        topic2: {
          uncategorized: [
            ShortSkillSummary.create('skill4', 'Skill 4 description.'),
          ],
          subtopic3: [
            ShortSkillSummary.create('skill5', 'Skill 5 description.'),
          ],
          subtopic4: [
            ShortSkillSummary.create('skill6', 'Skill 6 description.'),
          ],
        },
      };

      component.ngOnInit();

      // User checks 'topic1' radio button and 'subtopic1' radio button.
      component.topicFilterList = [
        {
          topicName: 'topic1',
          checked: true,
        },
      ];
      component.subTopicFilterDict = {
        topic1: [
          {
            subTopicName: 'subtopic1',
            checked: true,
          },
        ],
      };

      expect(component.currCategorizedSkills).toEqual({
        topic1: {
          uncategorized: [
            ShortSkillSummary.create('skill1', 'Skill 1 description.'),
          ],
          subtopic1: [
            ShortSkillSummary.create('skill2', 'Skill 2 description.'),
          ],
          subtopic2: [
            ShortSkillSummary.create('skill3', 'Skill 3 description.'),
          ],
        },
        topic2: {
          uncategorized: [
            ShortSkillSummary.create('skill4', 'Skill 4 description.'),
          ],
          subtopic3: [
            ShortSkillSummary.create('skill5', 'Skill 5 description.'),
          ],
          subtopic4: [
            ShortSkillSummary.create('skill6', 'Skill 6 description.'),
          ],
        },
      });

      component.updateSkillsListOnSubtopicFilterChange();

      expect(component.currCategorizedSkills).toEqual({
        topic1: {
          uncategorized: [],
          subtopic1: [
            ShortSkillSummary.create('skill2', 'Skill 2 description.'),
          ],
        },
      });
    }
  );

  it(
    "should clear all filters when user clicks on 'Clear All" + " Filters'",
    () => {
      component.topicFilterList = [
        {
          topicName: 'topic1',
          checked: true,
        },
      ];
      component.subTopicFilterDict = {
        topic1: [
          {
            subTopicName: 'subtopic1',
            checked: true,
          },
        ],
      };

      component.clearAllFilters();

      expect(component.topicFilterList).toEqual([
        {
          topicName: 'topic1',
          checked: false,
        },
      ]);
      expect(component.subTopicFilterDict).toEqual({
        topic1: [
          {
            subTopicName: 'subtopic1',
            checked: false,
          },
        ],
      });
    }
  );

  it('should search in subtopic skills and return filtered skills', () => {
    let inputShortSkillSummaries: ShortSkillSummary[] = [
      ShortSkillSummary.create('skill1', 'Skill 1 description.'),
      ShortSkillSummary.create('skill2', 'Skill 2 description.'),
      ShortSkillSummary.create('skill3', 'Skill 2 and 3 description.'),
    ];
    let searchText = 'skill 2';

    expect(
      component.searchInSubtopicSkills(inputShortSkillSummaries, searchText)
    ).toEqual([
      ShortSkillSummary.create('skill2', 'Skill 2 description.'),
      ShortSkillSummary.create('skill3', 'Skill 2 and 3 description.'),
    ]);
  });

  it(
    'should search in untriaged skill summaries and return' +
      ' filtered skills',
    () => {
      component.untriagedSkillSummaries = [
        SkillSummary.createFromBackendDict({
          id: '1',
          description: 'This is untriaged skill summary 1',
          language_code: '',
          version: 1,
          misconception_count: 2,
          skill_model_created_on: 121212,
          skill_model_last_updated: 124444,
        }),
        SkillSummary.createFromBackendDict({
          id: '2',
          description: 'This is untriaged skill summary 2',
          language_code: '',
          version: 1,
          misconception_count: 2,
          skill_model_created_on: 121212,
          skill_model_last_updated: 124444,
        }),
      ];
      component.skillIdsToExclude = new Set(['1']);

      expect(
        component.searchInUntriagedSkillSummaries('skill summary 2')
      ).toEqual([
        SkillSummary.createFromBackendDict({
          id: '2',
          description: 'This is untriaged skill summary 2',
          language_code: '',
          version: 1,
          misconception_count: 2,
          skill_model_created_on: 121212,
          skill_model_last_updated: 124444,
        }),
      ]);
    }
  );

  it(
    'should search in untriaged skill summaries and not return already' +
      ' added prerequisite skills or selected skill',
    () => {
      component.untriagedSkillSummaries = [
        SkillSummary.createFromBackendDict({
          id: '1',
          description: 'This is untriaged skill summary 1',
          language_code: '',
          version: 1,
          misconception_count: 2,
          skill_model_created_on: 121212,
          skill_model_last_updated: 124444,
        }),
        SkillSummary.createFromBackendDict({
          id: '2',
          description: 'This is untriaged skill summary 2',
          language_code: '',
          version: 1,
          misconception_count: 2,
          skill_model_created_on: 121212,
          skill_model_last_updated: 124444,
        }),
        SkillSummary.createFromBackendDict({
          id: '3',
          description: 'This is untriaged skill summary 3',
          language_code: '',
          version: 1,
          misconception_count: 2,
          skill_model_created_on: 121212,
          skill_model_last_updated: 124444,
        }),
      ];
      component.skillIdsToExclude = new Set(['1', '2']);

      expect(component.searchInUntriagedSkillSummaries('')).toEqual([
        SkillSummary.createFromBackendDict({
          id: '3',
          description: 'This is untriaged skill summary 3',
          language_code: '',
          version: 1,
          misconception_count: 2,
          skill_model_created_on: 121212,
          skill_model_last_updated: 124444,
        }),
      ]);
    }
  );

  // Verify default, ascending, and descending sort orders.
  it('should sort subtopic skills by description according to selectedSortOrder', () => {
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
  });

  // Verify clearing all filters resets the sort order to default.
  it('should reset selectedSortOrder to default when clearing all filters', () => {
    component.selectedSortOrder = 'desc';
    component.clearAllFilters();
    expect(component.selectedSortOrder).toBe('default');
  });

  it('should omit empty topics/subtopics and place Other Skills at bottom in Browse mode', () => {
    component.currCategorizedSkills = {
      Quadratics: {
        uncategorized: [ShortSkillSummary.create('s3', 'Other Quadratic')],
        Parabolas: [ShortSkillSummary.create('s1', 'Vertex form')],
        EmptySubtopic: [],
      },
      EmptyTopic: {
        uncategorized: [],
      },
    };

    const navItems = component.getBrowseTopicNavItems();
    expect(navItems.length).toBe(1);
    expect(navItems[0].topicName).toBe('Quadratics');
    expect(navItems[0].subtopics.map(s => s.displayName)).toEqual([
      'Parabolas',
      'Other Skills',
    ]);

    component.onTopicClick(navItems[0]);
    expect(component.expandedTopics.has('Quadratics')).toBeTrue();
    expect(component.getBrowseHeader()).toBe('Quadratics > Parabolas');
    expect(component.getBrowseSkills().map(s => s.id)).toEqual(['s1']);

    // Collapsing topic keeps active view dot visible on topic.
    component.onTopicClick(navItems[0]);
    expect(component.expandedTopics.has('Quadratics')).toBeFalse();
    expect(component.shouldShowTopicDot('Quadratics')).toBeTrue();
  });

  it('should deduplicate search results, prioritize active topic/classroom, and support filter chips', () => {
    const sharedSkill = ShortSkillSummary.create(
      's1',
      'Finding the Y-intercept'
    );
    const otherSkill = ShortSkillSummary.create('s2', 'X-Axis Intercepts');
    component.currCategorizedSkills = {
      Quadratics: {
        uncategorized: [],
        Parabolas: [sharedSkill],
      },
      'Linear Functions': {
        uncategorized: [],
        Intercepts: [sharedSkill, otherSkill],
      },
    };
    component.topicNameToId.set('Quadratics', 't_quad');
    component.topicNameToId.set('Linear Functions', 't_lin');
    component.topicNameToClassroomId.set('Quadratics', 'c_math');
    component.topicNameToClassroomId.set('Linear Functions', 'c_math');
    component.activeTopicId = 't_quad';
    component.activeClassroomId = 'c_math';

    // Start searching from Browse mode with active subtopic auto-creates filter chip.
    const navItems = component.getBrowseTopicNavItems();
    component.onSubtopicClick('Quadratics', navItems[0].subtopics[0]);
    component.skillFilterText = 'intercept';
    component.onSearchTextChange();
    expect(component.searchSubtopicFilter?.subtopicDisplayName).toBe(
      'Parabolas'
    );

    const filteredResults = component.getSearchResults();
    expect(filteredResults.length).toBe(1);
    expect(filteredResults[0].id).toBe('s1');
    expect(filteredResults[0].paths.length).toBe(2);
    expect(component.getAdditionalPathsTooltip(filteredResults[0])).toBe(
      'Linear Functions > Intercepts'
    );

    // Removing filter chip shows all deduplicated matches with active topic first.
    component.removeSearchSubtopicFilter();
    const allResults = component.getSearchResults();
    expect(allResults.map(r => r.id)).toEqual(['s1', 's2']);

    // Clearing search returns to Browse mode.
    component.clearSearch();
    expect(component.isSearchMode).toBeFalse();
  });

  it('should scope topics by selectedClassroomId and support keyboard activation', () => {
    component.currCategorizedSkills = {
      Algebra: {
        uncategorized: [],
        Equations: [ShortSkillSummary.create('s1', 'Linear equations')],
      },
      Physics: {
        uncategorized: [],
        Kinematics: [ShortSkillSummary.create('s2', 'Velocity')],
      },
    };
    component.topicNameToClassroomId.set('Algebra', 'c_math');
    component.topicNameToClassroomId.set('Physics', 'c_science');

    component.selectedClassroomId = 'c_math';
    component.onClassroomChange();
    expect(component.getBrowseTopicNavItems().map(t => t.topicName)).toEqual([
      'Algebra',
    ]);

    let activated = false;
    const enterEvent = new KeyboardEvent('keydown', {key: 'Enter'});
    component.onKeyActivate(enterEvent, () => {
      activated = true;
    });
    expect(activated).toBeTrue();
  });

  it('should cover classroom context loading, activeTopicId init, untriaged nav, tooltips, and trackBy helpers', waitForAsync(async () => {
    (
      classroomBackendApiService.getAllClassroomsSummaryAsync as jasmine.Spy
    ).and.returnValue(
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
    (
      classroomBackendApiService.getAllTopicsToClassroomRelation as jasmine.Spy
    ).and.returnValue(
      Promise.resolve([
        {
          topic_name: 'Quadratics',
          topic_id: 't_quad',
          classroom_name: 'Math',
          classroom_url_fragment: 'math',
          feedback_recipient_email: null,
        },
        {
          topic_name: 'UnassignedTopic',
          topic_id: 't_unassigned',
          classroom_name: null,
          classroom_url_fragment: null,
          feedback_recipient_email: null,
        },
      ])
    );

    component.categorizedSkills = {
      Quadratics: {
        uncategorized: [],
        Parabolas: [ShortSkillSummary.create('s1', 'Parabola vertex')],
      },
      UnassignedTopic: {
        uncategorized: [],
        Basics: [ShortSkillSummary.create('s2', 'Basic concept')],
      },
    };
    component.untriagedSkillSummaries = [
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
    component.activeClassroomId = 'c_math';
    component.activeTopicId = 't_quad';

    component.ngOnInit();
    await fixture.whenStable();
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(component.selectedClassroomId).toBe('c_math');
    expect(component.expandedTopics.has('Quadratics')).toBeTrue();
    expect(component.getBrowseHeader()).toBe('Quadratics > Parabolas');

    // Left panel in Browse and Search modes.
    expect(component.getLeftPanelTopicNavItems().length).toBeGreaterThan(0);
    component.skillFilterText = 'vertex';
    component.onSearchTextChange();
    expect(component.getLeftPanelTopicNavItems().length).toBe(1);

    // Toggle subtopic filter chip off and on in Search mode.
    const sub = component.getBrowseTopicNavItems()[0].subtopics[0];
    component.onSubtopicClick('Quadratics', sub);
    expect(component.searchSubtopicFilter).toBeNull();
    component.onSubtopicClick('Quadratics', sub);
    expect(component.searchSubtopicFilter).not.toBeNull();
    component.viewAllTopicSkillsInSearch();
    expect(component.searchSubtopicFilter).toBeNull();

    // Untriaged nav in Search mode (toggle on/off) and Browse mode.
    component.onUntriagedClick();
    expect(component.searchSubtopicFilter?.topicName).toBe('__untriaged__');
    expect(component.getSearchResults().map(r => r.id)).toEqual(['u1']);
    component.onUntriagedClick();
    expect(component.searchSubtopicFilter).toBeNull();

    // Search results sorting and priority ordering.
    component.selectedSortOrder = 'asc';
    expect(component.getSearchResults().length).toBe(2);
    component.selectedSortOrder = 'default';
    expect(component.getSearchResults().length).toBe(2);

    // Transition from Search back to Browse with active subtopic filter.
    component.searchSubtopicFilter = {
      topicName: 'Quadratics',
      subtopicRawName: 'Parabolas',
      subtopicDisplayName: 'Parabolas',
    };
    component.skillFilterText = '';
    component.onSearchTextChange();
    expect(component.activeSubtopic?.topicName).toBe('Quadratics');

    // Untriaged in Browse mode.
    component.onUntriagedClick();
    expect(component.getBrowseHeader()).toBe('Untriaged Skills');
    expect(component.getBrowseSkills().map(s => s.id)).toEqual(['u1']);
    expect(component.shouldShowTopicDot('Quadratics')).toBeFalse();
    expect(
      component.shouldShowSubtopicDot('Quadratics', 'Parabolas')
    ).toBeFalse();

    // Selection dots when active subtopic differs from lastClickedNavKey.
    component.activeSubtopic = {
      topicName: 'Quadratics',
      subtopicRawName: 'Parabolas',
      subtopicDisplayName: 'Parabolas',
    };
    component.lastClickedNavKey = 'other';
    expect(
      component.shouldShowSubtopicDot('Quadratics', 'Parabolas')
    ).toBeTrue();

    // Stale classroom change clears selections.
    component.searchSubtopicFilter = {
      topicName: 'MissingTopic',
      subtopicRawName: 'Sub',
      subtopicDisplayName: 'Sub',
    };
    component.activeSubtopic = {
      topicName: 'MissingTopic',
      subtopicRawName: 'Sub',
      subtopicDisplayName: 'Sub',
    };
    component.onClassroomChange();
    expect(component.activeSubtopic).toBeNull();
    expect(component.searchSubtopicFilter).toBeNull();
    expect(component.getBrowseHeader()).toBe('');
    expect(component.getBrowseSkills()).toEqual([]);
    expect(component.getSearchResults()).toEqual([]);

    // Tooltip toggle, selectSkillById, Space key, and trackBy helpers.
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

    let spaceTriggered = false;
    component.onKeyActivate(new KeyboardEvent('keydown', {key: ' '}), () => {
      spaceTriggered = true;
    });
    expect(spaceTriggered).toBeTrue();
    component.onKeyActivate(
      new KeyboardEvent('keydown', {key: 'Escape'}),
      () => {
        spaceTriggered = false;
      }
    );
    expect(spaceTriggered).toBeTrue();

    expect(
      component.trackByTopicName(0, component.getBrowseTopicNavItems()[0])
    ).toBe('Quadratics');
    expect(component.trackBySubtopicName(0, sub)).toBe('Parabolas');
    expect(component.trackBySkillId(0, {id: 's1'})).toBe('s1');
  }));

  it('should handle classroom API errors and remaining edge-case branches for 100% coverage', waitForAsync(async () => {
    // Cover .catch() fallbacks and non-matching activeTopicId.
    component.categorizedSkills = {};
    (
      classroomBackendApiService.getAllClassroomsSummaryAsync as jasmine.Spy
    ).and.returnValue(Promise.reject('network error'));
    (
      classroomBackendApiService.getAllTopicsToClassroomRelation as jasmine.Spy
    ).and.returnValue(Promise.reject('network error'));
    component.activeTopicId = 'nonexistent_topic';
    component.ngOnInit();
    await fixture.whenStable();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(component.classrooms).toEqual([]);

    // Cover relation with unknown classroom_name.
    (
      classroomBackendApiService.getAllClassroomsSummaryAsync as jasmine.Spy
    ).and.returnValue(Promise.resolve([]));
    (
      classroomBackendApiService.getAllTopicsToClassroomRelation as jasmine.Spy
    ).and.returnValue(
      Promise.resolve([
        {
          topic_name: 'T1',
          topic_id: 't1',
          classroom_name: 'UnknownClassroom',
          classroom_url_fragment: null,
          feedback_recipient_email: null,
        },
      ])
    );
    component.ngOnInit();
    await fixture.whenStable();
    await new Promise(resolve => setTimeout(resolve, 0));

    // Cover empty currCategorizedSkills in getBrowseTopicNavItems.
    component.currCategorizedSkills = {};
    expect(component.getBrowseTopicNavItems()).toEqual([]);

    // Cover getBrowseSkills when topic or subtopic is missing.
    component.currCategorizedSkills = {
      TopicA: {
        uncategorized: [],
        SubA: [ShortSkillSummary.create('s1', 'Shared skill')],
      },
    };
    component.activeSubtopic = {
      topicName: 'MissingTopic',
      subtopicRawName: 'SubA',
      subtopicDisplayName: 'SubA',
    };
    expect(component.getBrowseSkills()).toEqual([]);
    component.activeSubtopic = {
      topicName: 'TopicA',
      subtopicRawName: 'MissingSub',
      subtopicDisplayName: 'MissingSub',
    };
    expect(component.getBrowseSkills()).toEqual([]);

    // Cover Search mode dot checks, classroom-only priority, duplicate untriaged id, and exiting search without filter chip.
    component.topicNameToClassroomId.set('TopicA', 'c_only');
    component.activeTopicId = 'other_topic';
    component.activeClassroomId = 'c_only';
    component.untriagedSkillSummaries = [
      SkillSummary.createFromBackendDict({
        id: 's1',
        description: 'Shared skill',
        language_code: 'en',
        version: 1,
        misconception_count: 0,
        skill_model_created_on: 1,
        skill_model_last_updated: 1,
      }),
    ];
    component.skillFilterText = 'Shared';
    component.onSearchTextChange();
    component.searchSubtopicFilter = {
      topicName: 'TopicA',
      subtopicRawName: 'SubA',
      subtopicDisplayName: 'SubA',
    };
    expect(component.shouldShowTopicDot('TopicA')).toBeTrue();
    expect(component.shouldShowSubtopicDot('TopicA', 'SubA')).toBeTrue();
    expect(component.getSearchResults()[0].priority).toBe(1);

    component.searchSubtopicFilter = null;
    component.skillFilterText = '';
    component.onSearchTextChange();
    expect(component.isSearchMode).toBeFalse();
  }));
});
