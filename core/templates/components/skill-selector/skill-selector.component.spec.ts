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
});
