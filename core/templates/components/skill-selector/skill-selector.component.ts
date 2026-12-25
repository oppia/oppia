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
 * @fileoverview Controller for the skill-selector component.
 */

import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
} from '@angular/core';
import {ShortSkillSummary} from 'core/templates/domain/skill/short-skill-summary.model';
import {SkillSummary} from 'core/templates/domain/skill/skill-summary.model';
import {
  ClassroomBackendApiService,
  ClassroomSummaryDict,
  TopicClassroomRelationDict,
} from 'domain/classroom/classroom-backend-api.service';
import {CategorizedSkills} from 'domain/topics_and_skills_dashboard/topics-and-skills-dashboard-backend-api.service';
import {FilterForMatchingSubstringPipe} from 'filters/string-utility-filters/filter-for-matching-substring.pipe';
import {GroupedSkillSummaries} from 'pages/skill-editor-page/services/skill-editor-state.service';
import {UserService} from 'services/user.service';

// Allowed sort order options for skill lists.
type SkillSortOrder = 'default' | 'asc' | 'desc';

export interface SubtopicNavItem {
  rawName: string;
  displayName: string;
  skills: ShortSkillSummary[];
  matchCount: number;
}

export interface TopicNavItem {
  topicName: string;
  topicId: string | null;
  classroomId: string | null;
  subtopics: SubtopicNavItem[];
  matchCount: number;
  isActiveTopic: boolean;
}

export interface SkillPathInfo {
  topicName: string;
  subtopicDisplayName: string;
  subtopicRawName: string;
}

export interface SearchSkillResult {
  id: string;
  description: string;
  paths: SkillPathInfo[];
  priority: number;
}

export interface ActiveSubtopicSelection {
  topicName: string;
  subtopicRawName: string;
  subtopicDisplayName: string;
}

const OTHER_SKILLS_LABEL = 'Other Skills';
const UNTRIAGED_TOPIC_KEY = '__untriaged__';
const UNTRIAGED_LABEL = 'Untriaged Skills';

@Component({
  selector: 'oppia-skill-selector',
  templateUrl: './skill-selector.component.html',
  styleUrls: ['./skill-selector.component.css'],
})
export class SkillSelectorComponent implements OnInit, OnChanges {
  // Some properties below are initialized using Angular lifecycle hooks
  // where we need to do non-null assertion. For more information see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() sortedSkillSummaries!: GroupedSkillSummaries;
  @Input() selectedSkillId!: string;
  @Input() countOfSkillsToPrioritize: number = 0;
  @Input() categorizedSkills!: CategorizedSkills;
  @Input() untriagedSkillSummaries!: SkillSummary[];
  @Input() allowSkillsFromOtherTopics!: boolean;
  @Input() skillIdsToExclude: Set<string> = new Set();
  @Input() activeTopicId?: string;
  @Input() activeClassroomId?: string;
  @Output() selectedSkillIdChange: EventEmitter<string> = new EventEmitter();

  selectedSkill!: string;
  skillFilterText: string = '';
  selectedSortOrder: SkillSortOrder = 'default';
  userCanEditSkills: boolean = false;

  // Classroom context state.
  classrooms: ClassroomSummaryDict[] = [];
  selectedClassroomId: string = '';
  topicNameToId: Map<string, string> = new Map();
  topicNameToClassroomId: Map<string, string> = new Map();

  // Two-panel Browse/Search navigation state.
  expandedTopics: Set<string> = new Set();
  activeSubtopic: ActiveSubtopicSelection | null = null;
  searchSubtopicFilter: ActiveSubtopicSelection | null = null;
  searchTopicFilter: string | null = null;
  lastClickedNavKey: string = '';
  expandedTooltipSkillId: string | null = null;
  private wasInSearchMode: boolean = false;

  // Cached derived view state recomputed on input or filter changes.
  browseTopicNavItems: TopicNavItem[] = [];
  leftPanelTopicNavItems: TopicNavItem[] = [];
  visibleUntriagedSkills: SkillSummary[] = [];
  browseSkills: (ShortSkillSummary | SkillSummary)[] = [];
  browseHeader: string = '';
  searchResults: SearchSkillResult[] = [];

  readonly untriagedTopicKey: string = UNTRIAGED_TOPIC_KEY;

  constructor(
    private filterForMatchingSubstringPipe: FilterForMatchingSubstringPipe,
    private userService: UserService,
    private classroomBackendApiService: ClassroomBackendApiService
  ) {}

  ngOnInit(): void {
    this.selectedSkill = this.selectedSkillId;
    if (this.activeClassroomId) {
      this.selectedClassroomId = this.activeClassroomId;
    }

    this.recomputeDerivedState();

    this.userService
      .canUserAccessTopicsAndSkillsDashboard()
      .then(canUserAccessTopicsAndSkillsDashboard => {
        this.userCanEditSkills = canUserAccessTopicsAndSkillsDashboard;
      });

    this.loadClassroomContext();
  }

  ngOnChanges(): void {
    this.selectedSkill = this.selectedSkillId;
    this.recomputeDerivedState();
  }

  get canFilterByClassroom(): boolean {
    return this.classrooms.length > 0 && this.topicNameToClassroomId.size > 0;
  }

  get isSearchMode(): boolean {
    return this.skillFilterText.trim().length > 0;
  }

  // Load classroom summaries and topic-classroom relations for scoping.
  private loadClassroomContext(): void {
    Promise.all([
      this.classroomBackendApiService
        .getAllClassroomsSummaryAsync()
        .catch((): ClassroomSummaryDict[] => []),
      this.classroomBackendApiService
        .getAllTopicsToClassroomRelation()
        .catch((): TopicClassroomRelationDict[] => []),
    ]).then(([classrooms, relations]) => {
      this.classrooms = classrooms;
      const classroomNameToId = new Map<string, string>();
      for (const classroom of classrooms) {
        classroomNameToId.set(classroom.name, classroom.classroom_id);
      }
      for (const relation of relations) {
        this.topicNameToId.set(relation.topic_name, relation.topic_id);
        if (relation.classroom_name) {
          const cid = classroomNameToId.get(relation.classroom_name);
          if (cid) {
            this.topicNameToClassroomId.set(relation.topic_name, cid);
          }
        }
      }
      if (!this.canFilterByClassroom) {
        this.selectedClassroomId = '';
      }
      this.recomputeDerivedState();
      this.initializeActiveTopicState();
    });
  }

  // Pre-expand and select the activeTopicId accordion if provided.
  private initializeActiveTopicState(): void {
    if (!this.activeTopicId) {
      return;
    }
    const matchedTopic = this.browseTopicNavItems.find(
      topic => topic.topicId === this.activeTopicId
    );
    if (matchedTopic && matchedTopic.subtopics.length > 0) {
      this.expandedTopics.clear();
      this.expandedTopics.add(matchedTopic.topicName);
      const firstSub = matchedTopic.subtopics[0];
      this.activeSubtopic = {
        topicName: matchedTopic.topicName,
        subtopicRawName: firstSub.rawName,
        subtopicDisplayName: firstSub.displayName,
      };
      this.lastClickedNavKey = this.getSubtopicNavKey(
        matchedTopic.topicName,
        firstSub.rawName
      );
      this.recomputeDerivedState();
    }
  }

  getSubtopicDisplayName(rawName: string): string {
    return rawName === 'uncategorized' ? OTHER_SKILLS_LABEL : rawName;
  }

  getTopicNavKey(topicName: string): string {
    return `topic:${topicName}`;
  }

  getSubtopicNavKey(topicName: string, subtopicRawName: string): string {
    return `subtopic:${topicName}::${subtopicRawName}`;
  }

  // Recompute all cached template view arrays and headers.
  recomputeDerivedState(): void {
    this.browseTopicNavItems = this.computeBrowseTopicNavItems();
    this.leftPanelTopicNavItems = this.isSearchMode
      ? this.browseTopicNavItems
          .filter(topic => topic.matchCount > 0)
          .map(topic => ({
            ...topic,
            subtopics: topic.subtopics.filter(sub => sub.matchCount > 0),
          }))
      : this.browseTopicNavItems;
    this.visibleUntriagedSkills = this.computeVisibleUntriagedSkills();
    this.browseSkills = this.computeBrowseSkills();
    this.browseHeader = this.computeBrowseHeader();
    this.searchResults = this.computeSearchResults();
  }

  // Handle search input changes and sync filter chip between Browse and Search modes.
  onSearchTextChange(): void {
    const nowInSearch = this.isSearchMode;
    if (!this.wasInSearchMode && nowInSearch && this.activeSubtopic) {
      this.searchSubtopicFilter = {...this.activeSubtopic};
      this.searchTopicFilter = null;
    } else if (this.wasInSearchMode && !nowInSearch) {
      if (this.searchSubtopicFilter) {
        this.activeSubtopic = {...this.searchSubtopicFilter};
        if (this.activeSubtopic.topicName !== UNTRIAGED_TOPIC_KEY) {
          this.expandedTopics.add(this.activeSubtopic.topicName);
          this.lastClickedNavKey = this.getSubtopicNavKey(
            this.activeSubtopic.topicName,
            this.activeSubtopic.subtopicRawName
          );
        } else {
          this.lastClickedNavKey = this.getTopicNavKey(UNTRIAGED_TOPIC_KEY);
        }
      }
      this.searchSubtopicFilter = null;
      this.searchTopicFilter = null;
    }
    this.wasInSearchMode = nowInSearch;
    this.recomputeDerivedState();
  }

  onSortOrderChange(): void {
    this.recomputeDerivedState();
  }

  // Handle classroom dropdown change and reset stale selections.
  onClassroomChange(): void {
    this.browseTopicNavItems = this.computeBrowseTopicNavItems();
    const visibleTopicNames = new Set(
      this.browseTopicNavItems.map(t => t.topicName)
    );
    if (
      this.activeSubtopic &&
      this.activeSubtopic.topicName !== UNTRIAGED_TOPIC_KEY &&
      !visibleTopicNames.has(this.activeSubtopic.topicName)
    ) {
      this.activeSubtopic = null;
    }
    if (
      this.searchSubtopicFilter &&
      this.searchSubtopicFilter.topicName !== UNTRIAGED_TOPIC_KEY &&
      !visibleTopicNames.has(this.searchSubtopicFilter.topicName)
    ) {
      this.searchSubtopicFilter = null;
    }
    if (
      this.searchTopicFilter &&
      !visibleTopicNames.has(this.searchTopicFilter)
    ) {
      this.searchTopicFilter = null;
    }
    this.recomputeDerivedState();
  }

  // Build left-panel topic/subtopic tree scoped by classroom, omitting empty nodes.
  private computeBrowseTopicNavItems(): TopicNavItem[] {
    const source = this.categorizedSkills;
    if (!source) {
      return [];
    }
    const result: TopicNavItem[] = [];

    for (const topicName of Object.keys(source)) {
      const classroomId = this.topicNameToClassroomId.get(topicName) || null;
      if (
        this.selectedClassroomId &&
        classroomId !== this.selectedClassroomId
      ) {
        continue;
      }

      const rawSubtopics = source[topicName];
      const regularSubtopics: SubtopicNavItem[] = [];
      let otherSubtopic: SubtopicNavItem | null = null;

      for (const rawName of Object.keys(rawSubtopics)) {
        const nonExcludedSkills = rawSubtopics[rawName].filter(
          skill => !this.skillIdsToExclude.has(skill.id)
        );
        if (nonExcludedSkills.length === 0) {
          continue;
        }
        const matchedSkills = this.isSearchMode
          ? this.searchInSubtopicSkills(nonExcludedSkills, this.skillFilterText)
          : nonExcludedSkills;
        const item: SubtopicNavItem = {
          rawName,
          displayName: this.getSubtopicDisplayName(rawName),
          skills: this.sortSkills(nonExcludedSkills),
          matchCount: matchedSkills.length,
        };
        if (rawName === 'uncategorized') {
          otherSubtopic = item;
        } else {
          regularSubtopics.push(item);
        }
      }

      // Place "Other Skills" at the bottom of the topic tree.
      if (otherSubtopic) {
        regularSubtopics.push(otherSubtopic);
      }

      if (regularSubtopics.length === 0) {
        continue;
      }

      const topicId = this.topicNameToId.get(topicName) || null;
      const totalMatches = regularSubtopics.reduce(
        (sum, sub) => sum + sub.matchCount,
        0
      );
      result.push({
        topicName,
        topicId,
        classroomId,
        subtopics: regularSubtopics,
        matchCount: totalMatches,
        isActiveTopic: Boolean(
          this.activeTopicId && topicId === this.activeTopicId
        ),
      });
    }

    return result;
  }

  private computeVisibleUntriagedSkills(): SkillSummary[] {
    if (!this.untriagedSkillSummaries) {
      return [];
    }
    return this.searchInUntriagedSkillSummaries(
      this.isSearchMode ? this.skillFilterText : ''
    );
  }

  // Toggle topic expansion and activate its first subtopic in Browse mode.
  onTopicClick(topic: TopicNavItem): void {
    const isExpanded = this.expandedTopics.has(topic.topicName);
    if (isExpanded) {
      this.expandedTopics.delete(topic.topicName);
      this.lastClickedNavKey = this.getTopicNavKey(topic.topicName);
    } else {
      this.expandedTopics.add(topic.topicName);
      if (!this.isSearchMode && topic.subtopics.length > 0) {
        const firstSub = topic.subtopics[0];
        this.activeSubtopic = {
          topicName: topic.topicName,
          subtopicRawName: firstSub.rawName,
          subtopicDisplayName: firstSub.displayName,
        };
        this.lastClickedNavKey = this.getSubtopicNavKey(
          topic.topicName,
          firstSub.rawName
        );
      } else {
        this.lastClickedNavKey = this.getTopicNavKey(topic.topicName);
      }
    }
    this.recomputeDerivedState();
  }

  // Select a subtopic in Browse mode or toggle a subtopic filter chip in Search mode.
  onSubtopicClick(topicName: string, subtopic: SubtopicNavItem): void {
    const selection: ActiveSubtopicSelection = {
      topicName,
      subtopicRawName: subtopic.rawName,
      subtopicDisplayName: subtopic.displayName,
    };
    this.lastClickedNavKey = this.getSubtopicNavKey(
      topicName,
      subtopic.rawName
    );
    if (this.isSearchMode) {
      this.searchTopicFilter = null;
      if (
        this.searchSubtopicFilter &&
        this.searchSubtopicFilter.topicName === topicName &&
        this.searchSubtopicFilter.subtopicRawName === subtopic.rawName
      ) {
        this.searchSubtopicFilter = null;
      } else {
        this.searchSubtopicFilter = selection;
      }
    } else {
      this.activeSubtopic = selection;
    }
    this.recomputeDerivedState();
  }

  // Select untriaged skills section in the left nav.
  onUntriagedClick(): void {
    const selection: ActiveSubtopicSelection = {
      topicName: UNTRIAGED_TOPIC_KEY,
      subtopicRawName: UNTRIAGED_TOPIC_KEY,
      subtopicDisplayName: UNTRIAGED_LABEL,
    };
    this.lastClickedNavKey = this.getTopicNavKey(UNTRIAGED_TOPIC_KEY);
    if (this.isSearchMode) {
      this.searchTopicFilter = null;
      if (
        this.searchSubtopicFilter &&
        this.searchSubtopicFilter.topicName === UNTRIAGED_TOPIC_KEY
      ) {
        this.searchSubtopicFilter = null;
      } else {
        this.searchSubtopicFilter = selection;
      }
    } else {
      this.activeSubtopic = selection;
    }
    this.recomputeDerivedState();
  }

  removeSearchSubtopicFilter(): void {
    this.searchSubtopicFilter = null;
    this.recomputeDerivedState();
  }

  removeSearchTopicFilter(): void {
    this.searchTopicFilter = null;
    this.recomputeDerivedState();
  }

  clearSearch(): void {
    this.skillFilterText = '';
    this.onSearchTextChange();
  }

  // Scope search results to the parent topic of the currently filtered subtopic.
  viewAllTopicSkillsInSearch(): void {
    if (
      this.searchSubtopicFilter &&
      this.searchSubtopicFilter.topicName !== UNTRIAGED_TOPIC_KEY
    ) {
      this.searchTopicFilter = this.searchSubtopicFilter.topicName;
    }
    this.searchSubtopicFilter = null;
    this.recomputeDerivedState();
  }

  // Show active view dot on topic only when collapsed or navigated away.
  shouldShowTopicDot(topicName: string): boolean {
    const current = this.isSearchMode
      ? this.searchSubtopicFilter
      : this.activeSubtopic;
    if (!current || current.topicName !== topicName) {
      return false;
    }
    if (topicName === UNTRIAGED_TOPIC_KEY) {
      return this.lastClickedNavKey !== this.getTopicNavKey(topicName);
    }
    const subKey = this.getSubtopicNavKey(
      current.topicName,
      current.subtopicRawName
    );
    return (
      !this.expandedTopics.has(topicName) || this.lastClickedNavKey !== subKey
    );
  }

  // Show active view dot on subtopic only when navigated to a different nav item.
  shouldShowSubtopicDot(topicName: string, subtopicRawName: string): boolean {
    const current = this.isSearchMode
      ? this.searchSubtopicFilter
      : this.activeSubtopic;
    if (
      !current ||
      current.topicName !== topicName ||
      current.subtopicRawName !== subtopicRawName
    ) {
      return false;
    }
    const subKey = this.getSubtopicNavKey(topicName, subtopicRawName);
    return this.lastClickedNavKey !== subKey;
  }

  private computeBrowseSkills(): (ShortSkillSummary | SkillSummary)[] {
    const active = this.activeSubtopic;
    if (!active) {
      return [];
    }
    if (active.topicName === UNTRIAGED_TOPIC_KEY) {
      return this.visibleUntriagedSkills;
    }
    const topic = this.browseTopicNavItems.find(
      t => t.topicName === active.topicName
    );
    if (!topic) {
      return [];
    }
    const sub = topic.subtopics.find(s => s.rawName === active.subtopicRawName);
    return sub ? sub.skills : [];
  }

  private computeBrowseHeader(): string {
    if (!this.activeSubtopic) {
      return '';
    }
    if (this.activeSubtopic.topicName === UNTRIAGED_TOPIC_KEY) {
      return UNTRIAGED_LABEL;
    }
    return `${this.activeSubtopic.topicName} > ${this.activeSubtopic.subtopicDisplayName}`;
  }

  // Rank a skill path so filtered/active topic/classroom paths appear first in "Found in".
  private getPathRank(path: SkillPathInfo): number {
    if (
      this.searchSubtopicFilter &&
      path.topicName === this.searchSubtopicFilter.topicName &&
      path.subtopicRawName === this.searchSubtopicFilter.subtopicRawName
    ) {
      return 0;
    }
    if (this.searchTopicFilter && path.topicName === this.searchTopicFilter) {
      return 1;
    }
    const topicId = this.topicNameToId.get(path.topicName);
    if (this.activeTopicId && topicId === this.activeTopicId) {
      return 2;
    }
    const classroomId = this.topicNameToClassroomId.get(path.topicName);
    if (this.activeClassroomId && classroomId === this.activeClassroomId) {
      return 3;
    }
    return 4;
  }

  // Return deduplicated search results ordered by active topic, classroom, then others.
  private computeSearchResults(): SearchSkillResult[] {
    if (!this.isSearchMode) {
      return [];
    }

    const skillMap = new Map<string, SearchSkillResult>();

    for (const topic of this.browseTopicNavItems) {
      for (const sub of topic.subtopics) {
        const matched = this.searchInSubtopicSkills(
          sub.skills,
          this.skillFilterText
        );
        for (const skill of matched) {
          let priority = 2;
          if (this.activeTopicId && topic.topicId === this.activeTopicId) {
            priority = 0;
          } else if (
            this.activeClassroomId &&
            topic.classroomId === this.activeClassroomId
          ) {
            priority = 1;
          }
          const pathInfo: SkillPathInfo = {
            topicName: topic.topicName,
            subtopicDisplayName: sub.displayName,
            subtopicRawName: sub.rawName,
          };
          const existing = skillMap.get(skill.id);
          if (existing) {
            existing.paths.push(pathInfo);
            existing.priority = Math.min(existing.priority, priority);
          } else {
            skillMap.set(skill.id, {
              id: skill.id,
              description: skill.description,
              paths: [pathInfo],
              priority,
            });
          }
        }
      }
    }

    // Include matching untriaged skills.
    for (const skill of this.visibleUntriagedSkills) {
      if (!skillMap.has(skill.id)) {
        skillMap.set(skill.id, {
          id: skill.id,
          description: skill.description,
          paths: [
            {
              topicName: UNTRIAGED_LABEL,
              subtopicDisplayName: OTHER_SKILLS_LABEL,
              subtopicRawName: UNTRIAGED_TOPIC_KEY,
            },
          ],
          priority: 2,
        });
      }
    }

    let results = Array.from(skillMap.values());

    // Apply subtopic or topic filter chip if active.
    if (this.searchSubtopicFilter) {
      const filter = this.searchSubtopicFilter;
      results = results.filter(item =>
        item.paths.some(
          p =>
            (filter.topicName === UNTRIAGED_TOPIC_KEY &&
              p.subtopicRawName === UNTRIAGED_TOPIC_KEY) ||
            (p.topicName === filter.topicName &&
              p.subtopicRawName === filter.subtopicRawName)
        )
      );
    } else if (this.searchTopicFilter) {
      const topicFilter = this.searchTopicFilter;
      results = results.filter(item =>
        item.paths.some(p => p.topicName === topicFilter)
      );
    }

    // Order each skill's paths so the active/filtered context is shown first in "Found in".
    for (const item of results) {
      item.paths.sort((a, b) => this.getPathRank(a) - this.getPathRank(b));
    }

    if (this.selectedSortOrder !== 'default') {
      return this.sortSkills(results);
    }

    return results.sort((a, b) => a.priority - b.priority);
  }

  getAdditionalPathsTooltip(result: SearchSkillResult): string {
    return result.paths
      .slice(1)
      .map(p => `${p.topicName} > ${p.subtopicDisplayName}`)
      .join(', ');
  }

  toggleSkillTooltip(skillId: string, event: Event): void {
    event.stopPropagation();
    this.expandedTooltipSkillId =
      this.expandedTooltipSkillId === skillId ? null : skillId;
  }

  // TrackBy helpers prevent Angular from recreating DOM nodes during change detection.
  trackByTopicName(_index: number, item: TopicNavItem): string {
    return item.topicName;
  }

  trackBySubtopicName(_index: number, item: SubtopicNavItem): string {
    return item.rawName;
  }

  trackBySkillId(_index: number, item: {id: string}): string {
    return item.id;
  }

  selectSkillById(skillId: string): void {
    if (!this.userCanEditSkills) {
      return;
    }
    this.selectedSkill = skillId;
    this.setSelectedSkillId();
  }

  setSelectedSkillId(): void {
    this.selectedSkillIdChange.emit(this.selectedSkill);
  }

  // Sort a skill list by description without mutating the input array.
  sortSkills<T extends {description: string}>(skills: T[]): T[] {
    if (this.selectedSortOrder === 'default') {
      return skills;
    }
    return [...skills].sort((a, b) => {
      const comparison = a.description.localeCompare(b.description);
      return this.selectedSortOrder === 'asc' ? comparison : -comparison;
    });
  }

  searchInSubtopicSkills(
    input: ShortSkillSummary[],
    searchText: string
  ): ShortSkillSummary[] {
    let skills: string[] = input.map(val => {
      return val.getDescription();
    });
    let filteredSkills = this.filterForMatchingSubstringPipe.transform(
      skills,
      searchText.trim()
    );
    return this.sortSkills(
      input.filter(val => {
        return filteredSkills.includes(val.description);
      })
    );
  }

  searchInUntriagedSkillSummaries(searchText: string): SkillSummary[] {
    const eligibleSkills = this.untriagedSkillSummaries.filter(
      val => !this.skillIdsToExclude.has(val.id)
    );
    const skillDescriptions = eligibleSkills.map(val => val.description);
    const filteredDescriptions = this.filterForMatchingSubstringPipe.transform(
      skillDescriptions,
      searchText.trim()
    );
    return this.sortSkills(
      eligibleSkills.filter(val =>
        filteredDescriptions.includes(val.description)
      )
    );
  }
}
