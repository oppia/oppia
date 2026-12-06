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
 * @fileoverview Filter bar with Apply/Clear pattern. Emits
 * filter state on Apply only (not on every keystroke).
 */
import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  FeedbackStatus,
  TechnicalTeamType,
  FEEDBACK_STATUS_LABELS,
  TECHNICAL_TEAM_LABELS,
  CreatorFeedbackType,
  CREATOR_FEEDBACK_TYPE_LABELS,
} from 'domain/feedback/feedback.model';
import type {
  FeedbackFilterConfig,
  FeedbackFilterState,
} from 'domain/feedback/feedback.model';

@Component({
  selector: 'oppia-feedback-filter-bar',
  templateUrl: './feedback-filter-bar.component.html',
  styleUrls: ['./feedback-filter-bar.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class FeedbackFilterBarComponent implements OnInit {
  @Input() config!: FeedbackFilterConfig;
  @Output() filterChange = new EventEmitter<FeedbackFilterState>();

  readonly statusLabels = FEEDBACK_STATUS_LABELS;
  readonly teamLabels = TECHNICAL_TEAM_LABELS;
  readonly creatorFeedbackTypeLabels = CREATOR_FEEDBACK_TYPE_LABELS;
  readonly teamOptions = Object.values(TechnicalTeamType);
  readonly creatorFeedbackTypeOptions = Object.values(CreatorFeedbackType);

  today: string = new Date().toISOString().split('T')[0];
  selectedStatus!: FeedbackStatus;
  searchText: string = '';
  fromDate: string = '';
  toDate: string = '';
  selectedTechnicalTeam: TechnicalTeamType = TechnicalTeamType.TECH_EXTERNAL;
  selectedCreatorFeedbackType: CreatorFeedbackType =
    CreatorFeedbackType.FEEDBACK;

  ngOnInit(): void {
    this.selectedStatus = this.config.statusOptions[0];
  }

  get statusOptions(): FeedbackStatus[] {
    return this.config.statusOptions;
  }

  applyFilters(): void {
    const dateRange = {
      start: this.fromDate ? new Date(this.fromDate) : null,
      end: this.toDate ? new Date(this.toDate) : null,
    };
    this.filterChange.emit({
      searchText: this.searchText,
      status: this.selectedStatus,
      technicalTeam: this.selectedTechnicalTeam,
      creatorFeedbackType: this.selectedCreatorFeedbackType,
      dateRange,
    });
  }

  clearAllFilters(): void {
    this.selectedStatus = this.config.statusOptions[0];
    this.searchText = '';
    this.fromDate = '';
    this.toDate = '';
    this.selectedTechnicalTeam = TechnicalTeamType.TECH_EXTERNAL;
    this.selectedCreatorFeedbackType = CreatorFeedbackType.FEEDBACK;
    this.applyFilters();
  }
}
