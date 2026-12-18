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

import {Component, OnInit, Input, Output, EventEmitter} from '@angular/core';
import {ShortSkillSummary} from 'core/templates/domain/skill/short-skill-summary.model';
import {SkillSummary} from 'core/templates/domain/skill/skill-summary.model';
import {
  ClassroomBackendApiService,
  ClassroomSummaryDict,
  TopicClassroomRelationDict,
} from 'domain/classroom/classroom-backend-api.service';
import {CategorizedSkills} from 'domain/topics_and_skills_dashboard/topics-and-skills-dashboard-backend-api.service';
import {FilterForMatchingSubstringPipe} from 'filters/string-utility-filters/filter-for-matching-substring.pipe';
import cloneDeep from 'lodash/cloneDeep';
import {GroupedSkillSummaries} from 'pages/skill-editor-page/services/skill-editor-state.service';
import {UserService} from 'services/user.service';

// Allowed sort order options for skill lists.
type SkillSortOrder = 'default' | 'asc' | 'desc';

interface SubTopicFilterDict {
  [topicName: string]: {subTopicName: string; checked: boolean}[];
}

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
export class SkillSelectorComponent implements OnInit {
  // If countOfSkillsToPrioritize > 0, then sortedSkillSummaries should
  // have the initial 'countOfSkillsToPrioritize' entries of skills with
  // the same priority.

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

  currCategorizedSkills!: CategorizedSkills;
  selectedSkill!: string;
  skillFilterText: string = '';
  selectedSortOrder: SkillSortOrder = 'default';
  topicFilterList: {topicName: string; checked: boolean}[] = [];
  visibleTopicFilterList: {topicName: string; checked: boolean}[] = [];
  subTopicFilterDict: SubTopicFilterDict = {};
  visibleSubTopicFilterDict: SubTopicFilterDict = {};
  initialSubTopicFilterDict: SubTopicFilterDict = {};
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
  lastClickedNavKey: string = '';
  expandedTooltipSkillId: string | null = null;
  private wasInSearchMode: boolean = false;

  constructor(
    private filterForMatchingSubstringPipe: FilterForMatchingSubstringPipe,
    private userService: UserService,
    private classroomBackendApiService: ClassroomBackendApiService
  ) {}

  ngOnInit(): void {
    this.currCategorizedSkills = this.categorizedSkills || {};
    this.selectedSkill = this.selectedSkillId;
    if (this.activeClassroomId) {
      this.selectedClassroomId = this.activeClassroomId;
    }

    for (let topicName in this.currCategorizedSkills) {
      let topicNameDict = {
        topicName: topicName,
        checked: false,
      };
      this.topicFilterList.push(topicNameDict);
      let subTopics = this.currCategorizedSkills[topicName];
      this.subTopicFilterDict[topicName] = [];
      for (let subTopic in subTopics) {
        let subTopicNameDict = {
          subTopicName: subTopic,
          checked: false,
        };
        this.subTopicFilterDict[topicName].push(subTopicNameDict);
      }
    }
    this.initialSubTopicFilterDict = cloneDeep(this.subTopicFilterDict);
    this.updateVisibleFilterLists();

    this.userService
      .canUserAccessTopicsAndSkillsDashboard()
      .then(canUserAccessTopicsAndSkillsDashboard => {
        this.userCanEditSkills = canUserAccessTopicsAndSkillsDashboard;
      });

    this.loadClassroomContext();
  }

  // Load classroom summaries and topic-classroom relations for scoping.
  private loadClassroomContext(): void {
    Promise.all([
      this.classroomBackendApiService
        .getAllClassroomsSummaryAsync()
        .catch(() => [] as ClassroomSummaryDict[]),
      this.classroomBackendApiService
        .getAllTopicsToClassroomRelation()
        .catch(() => [] as TopicClassroomRelationDict[]),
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
      this.initializeActiveTopicState();
    });
  }

  // Pre-expand and select the activeTopicId accordion if provided.
  private initializeActiveTopicState(): void {
    if (!this.activeTopicId) {
      return;
    }
    const navTopics = this.getBrowseTopicNavItems();
    const matchedTopic = navTopics.find(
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
    }
  }

  get isSearchMode(): boolean {
    return this.skillFilterText.trim().length > 0;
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

  // Handle search input changes and sync filter chip between Browse and Search modes.
  onSearchTextChange(): void {
    const nowInSearch = this.isSearchMode;
    if (!this.wasInSearchMode && nowInSearch && this.activeSubtopic) {
      this.searchSubtopicFilter = {...this.activeSubtopic};
    } else if (this.wasInSearchMode && !nowInSearch) {
      if (this.searchSubtopicFilter) {
        this.activeSubtopic = {...this.searchSubtopicFilter};
        this.expandedTopics.add(this.activeSubtopic.topicName);
        this.lastClickedNavKey = this.getSubtopicNavKey(
          this.activeSubtopic.topicName,
          this.activeSubtopic.subtopicRawName
        );
      }
      this.searchSubtopicFilter = null;
    }
    this.wasInSearchMode = nowInSearch;
    this.updateVisibleFilterLists();
  }

  // Handle classroom dropdown change and reset stale subtopic selections.
  onClassroomChange(): void {
    const visibleTopicNames = new Set(
      this.getBrowseTopicNavItems().map(t => t.topicName)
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
  }

  // Build left-panel topic/subtopic tree scoped by classroom, omitting empty nodes.
  getBrowseTopicNavItems(): TopicNavItem[] {
    const source = this.currCategorizedSkills || {};
    const result: TopicNavItem[] = [];

    for (const topicName of Object.keys(source)) {
      const classroomId = this.topicNameToClassroomId.get(topicName) || null;
      if (
        this.selectedClassroomId &&
        classroomId &&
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

  // Filter left-panel tree to matching topics/subtopics in Search mode.
  getLeftPanelTopicNavItems(): TopicNavItem[] {
    const allTopics = this.getBrowseTopicNavItems();
    if (!this.isSearchMode) {
      return allTopics;
    }
    return allTopics
      .filter(topic => topic.matchCount > 0)
      .map(topic => ({
        ...topic,
        subtopics: topic.subtopics.filter(sub => sub.matchCount > 0),
      }));
  }

  getVisibleUntriagedSkills(): SkillSummary[] {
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
    } else {
      this.expandedTopics.add(topic.topicName);
    }
    this.lastClickedNavKey = this.getTopicNavKey(topic.topicName);
    if (!this.isSearchMode && !isExpanded && topic.subtopics.length > 0) {
      const firstSub = topic.subtopics[0];
      this.activeSubtopic = {
        topicName: topic.topicName,
        subtopicRawName: firstSub.rawName,
        subtopicDisplayName: firstSub.displayName,
      };
    }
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
  }

  removeSearchSubtopicFilter(): void {
    this.searchSubtopicFilter = null;
  }

  clearSearch(): void {
    this.skillFilterText = '';
    this.onSearchTextChange();
  }

  viewAllTopicSkillsInSearch(): void {
    this.searchSubtopicFilter = null;
  }

  // Determine whether the active selection dot should appear on a topic.
  shouldShowTopicDot(topicName: string): boolean {
    const current = this.isSearchMode
      ? this.searchSubtopicFilter
      : this.activeSubtopic;
    if (!current || current.topicName !== topicName) {
      return false;
    }
    const subKey = this.getSubtopicNavKey(
      current.topicName,
      current.subtopicRawName
    );
    return (
      !this.expandedTopics.has(topicName) || this.lastClickedNavKey !== subKey
    );
  }

  // Determine whether the active selection dot should appear on a subtopic.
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

  // Return skills for the currently selected subtopic in Browse mode.
  getBrowseSkills(): (ShortSkillSummary | SkillSummary)[] {
    if (!this.activeSubtopic) {
      return [];
    }
    if (this.activeSubtopic.topicName === UNTRIAGED_TOPIC_KEY) {
      return this.getVisibleUntriagedSkills();
    }
    const topic = this.getBrowseTopicNavItems().find(
      t => t.topicName === this.activeSubtopic?.topicName
    );
    if (!topic) {
      return [];
    }
    const sub = topic.subtopics.find(
      s => s.rawName === this.activeSubtopic?.subtopicRawName
    );
    return sub ? sub.skills : [];
  }

  getBrowseHeader(): string {
    if (!this.activeSubtopic) {
      return '';
    }
    if (this.activeSubtopic.topicName === UNTRIAGED_TOPIC_KEY) {
      return UNTRIAGED_LABEL;
    }
    return `${this.activeSubtopic.topicName} > ${this.activeSubtopic.subtopicDisplayName}`;
  }

  // Return deduplicated search results ordered by active topic, classroom, then others.
  getSearchResults(): SearchSkillResult[] {
    if (!this.isSearchMode) {
      return [];
    }

    const skillMap = new Map<string, SearchSkillResult>();
    const topics = this.getBrowseTopicNavItems();

    for (const topic of topics) {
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
    for (const skill of this.getVisibleUntriagedSkills()) {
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

    // Apply subtopic filter chip if active.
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

  onKeyActivate(event: KeyboardEvent, callback: () => void): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      callback();
    }
  }

  checkIfEmpty(skills: ShortSkillSummary[]): boolean {
    // This method now depends on the search query (skillFilterText).
    // If a skill matches the search query, it will be displayed.
    // Otherwise, it will be hidden.
    return (
      this.searchInSubtopicSkills(skills, this.skillFilterText).length === 0
    );
  }

  checkTopicIsNotEmpty(topicName: string): boolean {
    // This method now depends on the search query (skillFilterText).
    // If a topic has at least one skill that matches the search query,
    // it will be displayed. Otherwise, it will be hidden.
    for (let subtopicName in this.currCategorizedSkills[topicName]) {
      let skills = this.currCategorizedSkills[topicName][subtopicName];
      if (
        this.searchInSubtopicSkills(skills, this.skillFilterText).length > 0
      ) {
        return true;
      }
    }
    return false;
  }

  setSelectedSkillId(): void {
    this.selectedSkillIdChange.emit(this.selectedSkill);
  }

  // The following function is called when the subtopic filter changes.
  // This updates the list of Skills displayed in the selector.
  updateSkillsListOnSubtopicFilterChange(): void {
    let updatedSkillsDict: CategorizedSkills = {};
    let isAnySubTopicChecked: boolean = false;
    for (let topicName in this.subTopicFilterDict) {
      var subTopics = this.subTopicFilterDict[topicName];
      for (var i = 0; i < subTopics.length; i++) {
        if (subTopics[i].checked) {
          if (!updatedSkillsDict.hasOwnProperty(topicName)) {
            updatedSkillsDict[topicName] = {uncategorized: []};
          }
          let tempCategorizedSkills: CategorizedSkills = this.categorizedSkills;
          let subTopicName: string = subTopics[i].subTopicName;
          updatedSkillsDict[topicName][subTopicName] =
            tempCategorizedSkills[topicName][subTopicName];
          isAnySubTopicChecked = true;
        }
      }
    }
    if (!isAnySubTopicChecked) {
      // If no subtopics are checked in the subtop filter, we have
      // to display all the skills from checked topics.
      let isAnyTopicChecked: boolean = false;
      for (var i = 0; i < this.topicFilterList.length; i++) {
        if (this.topicFilterList[i].checked) {
          let tempCategorizedSkills: CategorizedSkills = this.categorizedSkills;
          let topicName: string = this.topicFilterList[i].topicName;
          updatedSkillsDict[topicName] = tempCategorizedSkills[topicName];
          isAnyTopicChecked = true;
        }
      }
      if (isAnyTopicChecked) {
        this.currCategorizedSkills = cloneDeep(updatedSkillsDict);
      } else {
        // If no filter is applied on both subtopics and topics, we
        // need to display all the skills (the original list).
        this.currCategorizedSkills = cloneDeep(this.categorizedSkills);
      }
    } else {
      this.currCategorizedSkills = cloneDeep(updatedSkillsDict);
    }
    this.updateVisibleFilterLists();
  }

  // The following function is called when the topic filter changes.
  // First, the subtopic filter is updated according to the changed
  // topic filter list. Then the main Skills list is updated.
  updateSkillsListOnTopicFilterChange(): void {
    let updatedSubTopicFilterList: SubTopicFilterDict = {};
    let isAnyTopicChecked: boolean = false;
    for (var i = 0; i < this.topicFilterList.length; i++) {
      if (this.topicFilterList[i].checked) {
        let topicName = this.topicFilterList[i].topicName;
        updatedSubTopicFilterList[topicName] = cloneDeep(
          this.initialSubTopicFilterDict[topicName]
        );
        isAnyTopicChecked = true;
      }
    }
    if (!isAnyTopicChecked) {
      // If there are no topics checked on topic filter, we have to
      // display subtopics from all the topics in the subtopic filter.
      for (let topic in this.initialSubTopicFilterDict) {
        if (!this.subTopicFilterDict.hasOwnProperty(topic)) {
          this.subTopicFilterDict[topic] = cloneDeep(
            this.initialSubTopicFilterDict[topic]
          );
        }
      }
    } else {
      this.subTopicFilterDict = cloneDeep(updatedSubTopicFilterList);
    }
    // After we update the subtopic filter list, we need to update
    // the main skills list.
    this.updateSkillsListOnSubtopicFilterChange();
  }

  updateVisibleFilterLists(): void {
    if (this.skillFilterText.trim() === '') {
      this.visibleTopicFilterList = this.topicFilterList;
      this.visibleSubTopicFilterDict = this.subTopicFilterDict;
      return;
    }

    let matchingSubtopics = new Map<string, Set<string>>();
    for (let topicName in this.categorizedSkills) {
      let matchingNames = new Set<string>();
      for (let subtopicName in this.categorizedSkills[topicName]) {
        let skills = this.categorizedSkills[topicName][subtopicName];
        if (this.searchInSubtopicSkills(skills, this.skillFilterText).length) {
          matchingNames.add(subtopicName);
        }
      }
      if (matchingNames.size) {
        matchingSubtopics.set(topicName, matchingNames);
      }
    }

    this.visibleTopicFilterList = this.topicFilterList.filter(
      topic => topic.checked || matchingSubtopics.has(topic.topicName)
    );
    this.visibleSubTopicFilterDict = {};
    for (let topicName in this.subTopicFilterDict) {
      const matchingNames =
        matchingSubtopics.get(topicName) || new Set<string>();
      const visibleSubtopics = this.subTopicFilterDict[topicName].filter(
        subtopic => subtopic.checked || matchingNames.has(subtopic.subTopicName)
      );
      if (visibleSubtopics.length) {
        this.visibleSubTopicFilterDict[topicName] = visibleSubtopics;
      }
    }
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
    // Filter matching skills and apply the selected sort order.
    return this.sortSkills(
      input.filter(val => {
        return filteredSkills.includes(val.description);
      })
    );
  }

  searchInUntriagedSkillSummaries(searchText: string): SkillSummary[] {
    let skills: string[] = this.untriagedSkillSummaries
      .filter(val => !this.skillIdsToExclude.has(val.id))
      .map(val => {
        return val.description;
      });
    let filteredSkills = this.filterForMatchingSubstringPipe.transform(
      skills,
      searchText.trim()
    );
    // Filter matching untriaged skills and apply the selected sort order.
    return this.sortSkills(
      this.untriagedSkillSummaries.filter(val => {
        return filteredSkills.includes(val.description);
      })
    );
  }

  clearAllFilters(): void {
    // Reset sort order and subtopic filter chip when clearing filters.
    this.selectedSortOrder = 'default';
    this.searchSubtopicFilter = null;
    for (let i = 0; i < this.topicFilterList.length; i++) {
      this.topicFilterList[i].checked = false;
    }
    for (let topicName in this.subTopicFilterDict) {
      let length: number = this.subTopicFilterDict[topicName].length;
      for (let j = 0; j < length; j++) {
        this.subTopicFilterDict[topicName][j].checked = false;
      }
    }
    this.updateSkillsListOnTopicFilterChange();
  }
}
