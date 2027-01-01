// Copyright 2019 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for the list view of opportunities.
 */

import {Component, Input, Output, EventEmitter, NgZone} from '@angular/core';

import {TranslationLanguageService} from 'pages/exploration-editor-page/translation-tab/services/translation-language.service';
import {TranslationTopicService} from 'pages/exploration-editor-page/translation-tab/services/translation-topic.service';
import {ContributionOpportunitiesService} from '../services/contribution-opportunities.service';
import {ExplorationOpportunity} from '../opportunities-list-item/opportunities-list-item.component';
import {AppConstants} from 'app.constants';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {Subject, Subscription} from 'rxjs';
import {debounceTime} from 'rxjs/operators';

type ExplorationOpportunitiesFetcherFunction = (
  searchQuery?: string
) => Promise<{
  opportunitiesDicts: ExplorationOpportunity[];
  more: boolean;
}>;

@Component({
  selector: 'oppia-opportunities-list',
  templateUrl: './opportunities-list.component.html',
  styleUrls: ['./opportunities-list.component.css'],
})
export class OpportunitiesListComponent {
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() loadOpportunities?: ExplorationOpportunitiesFetcherFunction;
  @Input() loadOpportunitiesCount?: (searchQuery?: string) => Promise<number>;
  @Input() loadMoreOpportunities!: ExplorationOpportunitiesFetcherFunction;
  @Input() opportunityHeadingTruncationLength!: number;
  @Input() opportunityType!: string;

  @Input() labelRequired: boolean = false;
  @Input() progressBarRequired: boolean = false;
  @Input() disableButtonOnComplete: boolean = true;

  @Input() showOpportunityButton: boolean = true;
  @Input() showPinUnpinButton: boolean = false;
  @Input() showSearchBar: boolean = false;

  @Output() clickActionButton: EventEmitter<string> = new EventEmitter();

  @Output() clickPinButton: EventEmitter<{
    topic_id: string;
    exploration_id: string;
  }> = new EventEmitter();

  @Output() clickUnpinButton: EventEmitter<{
    topic_id: string;
    exploration_id: string;
  }> = new EventEmitter();

  loadingOpportunityData: boolean = true;
  opportunities: ExplorationOpportunity[] = [];
  visibleOpportunities: ExplorationOpportunity[] = [];
  searchQuery: string = '';
  searchQueryChanged: Subject<string> = new Subject<string>();
  private readonly SEARCH_DEBOUNCE_TIME_MS = 300;
  directiveSubscriptions = new Subscription();
  activePageNumber: number = 1;
  OPPORTUNITIES_PAGE_SIZE = AppConstants.OPPORTUNITIES_PAGE_SIZE;
  more: boolean = false;
  userIsOnLastPage: boolean = true;
  languageCode: string = '';
  dropdownPaginationEnabled: boolean = false;
  totalPages: number = 0;
  private activeLoadOpportunitiesCountPromise?: Promise<number>;

  get pageNumbers(): number[] {
    if (this.loadOpportunitiesCount) {
      return Array.from({length: this.totalPages}, (_, i) => i + 1);
    }
    const length = Math.min(5, this.totalPages);
    const firstPage = Math.max(
      1,
      Math.min(this.activePageNumber - 2, this.totalPages - length + 1)
    );
    return Array.from({length}, (_, i) => firstPage + i);
  }

  constructor(
    private zone: NgZone,
    private readonly contributionOpportunitiesService: ContributionOpportunitiesService,
    private readonly translationLanguageService: TranslationLanguageService,
    private readonly translationTopicService: TranslationTopicService,
    private readonly platformFeatureService: PlatformFeatureService
  ) {
    this.init();
  }

  init(): void {
    this.directiveSubscriptions.add(
      this.translationLanguageService.onActiveLanguageChanged.subscribe(() =>
        this.ngOnInit()
      )
    );

    this.directiveSubscriptions.add(
      this.translationTopicService.onActiveTopicChanged.subscribe(() =>
        this.ngOnInit()
      )
    );

    this.directiveSubscriptions.add(
      this.contributionOpportunitiesService.reloadOpportunitiesEventEmitter.subscribe(
        () => this.ngOnInit()
      )
    );

    this.directiveSubscriptions.add(
      this.contributionOpportunitiesService.removeOpportunitiesEventEmitter.subscribe(
        opportunityIds => {
          if (opportunityIds.length === 0) {
            return;
          }
          this.opportunities = this.opportunities.filter(opportunity => {
            return opportunityIds.indexOf(opportunity.id) < 0;
          });
          const currentIndex =
            this.activePageNumber * this.OPPORTUNITIES_PAGE_SIZE;
          if (currentIndex > this.opportunities.length) {
            // The active page number is no longer valid. Navigate to the
            // current last page.
            const lastPage =
              Math.floor(
                this.opportunities.length / this.OPPORTUNITIES_PAGE_SIZE
              ) + 1;
            this.gotoPage(lastPage);
          } else {
            // Navigate to the active page before opportunities were removed,
            // i.e. when reviewers accept/reject suggestions.
            this.gotoPage(this.activePageNumber);
          }
        }
      )
    );
  }

  ngOnDestroy(): void {
    this.directiveSubscriptions.unsubscribe();
  }

  ngOnInit(): void {
    this.dropdownPaginationEnabled =
      this.platformFeatureService.status.EnableDropdownPagination.isEnabled;
    this.loadingOpportunityData = true;
    this.activePageNumber = 1;
    this.fetchAndLoadOpportunities();
    this.subscribeToPinnedOpportunities();

    this.directiveSubscriptions.add(
      this.searchQueryChanged
        .pipe(debounceTime(this.SEARCH_DEBOUNCE_TIME_MS))
        .subscribe(query => {
          this.searchQuery = query;
          this.activePageNumber = 1;
          this.fetchAndLoadOpportunities();
        })
    );
  }

  onSearchQueryChange(newQuery: string): void {
    this.searchQueryChanged.next(newQuery);
  }

  subscribeToPinnedOpportunities(): void {
    this.contributionOpportunitiesService.pinnedOpportunitiesChanged.subscribe(
      updatedData => {
        this.pinOpportunity(updatedData);
      }
    );
    this.contributionOpportunitiesService.unpinnedOpportunitiesChanged.subscribe(
      updatedData => {
        this.unpinOpportunity(updatedData);
      }
    );
  }

  pinOpportunity(updatedData: Record<string, string>): void {
    const indexToModify = this.opportunities.findIndex(
      opportunity =>
        opportunity.id === updatedData.explorationId &&
        opportunity.topicId === updatedData.topicId
    );

    if (indexToModify !== -1) {
      const opportunityToModify = this.opportunities[indexToModify];

      const previouslyPinnedIndex = this.opportunities.findIndex(
        opportunity =>
          opportunity.isPinned &&
          (opportunity.id !== updatedData.explorationId ||
            opportunity.topicId !== updatedData.topicId)
      );

      if (previouslyPinnedIndex !== -1) {
        this.opportunities[previouslyPinnedIndex].isPinned = false;
      }

      opportunityToModify.isPinned = true;

      // Move the pinned item to the top.
      this.opportunities.splice(indexToModify, 1);
      this.opportunities.unshift(opportunityToModify);

      // Update the visible opportunities.
      const indexInVisible = this.visibleOpportunities.findIndex(
        opportunity =>
          opportunity.id === updatedData.explorationId &&
          opportunity.topicId === updatedData.topicId
      );

      if (indexInVisible !== -1) {
        this.visibleOpportunities.splice(indexInVisible, 1);
        this.visibleOpportunities.unshift(opportunityToModify);
      }
    }
  }

  unpinOpportunity(updatedData: Record<string, string>): void {
    const indexToModify = this.opportunities.findIndex(
      opportunity =>
        opportunity.id === updatedData.explorationId &&
        opportunity.topicId === updatedData.topicId
    );

    if (indexToModify !== -1) {
      const opportunityToModify = this.opportunities[indexToModify];
      opportunityToModify.isPinned = false;

      // Move the unpinned item to the end.
      this.opportunities.splice(indexToModify, 1);
      this.opportunities.push(opportunityToModify);

      // Update the visible opportunities.
      const indexInVisible = this.visibleOpportunities.findIndex(
        opportunity =>
          opportunity.id === updatedData.explorationId &&
          opportunity.topicId === updatedData.topicId
      );

      if (indexInVisible !== -1) {
        this.visibleOpportunities.splice(indexInVisible, 1);
        this.visibleOpportunities.push(opportunityToModify);
      }
    }
  }

  fetchAndLoadOpportunities(): void {
    if (!this.loadOpportunities) {
      return;
    }
    // Wait for the active topic to be set, since the list reloads when it
    // changes. Otherwise the list is loaded twice (#23395).
    if (!this.translationTopicService.getActiveTopicId()) {
      return;
    }

    this.opportunities = [];
    this.more = true;

    if (this.dropdownPaginationEnabled) {
      if (this.loadOpportunitiesCount && !this.searchQuery) {
        const countPromise = this.loadOpportunitiesCount(this.searchQuery);
        this.activeLoadOpportunitiesCountPromise = countPromise;
        countPromise.then(totalCount => {
          if (this.activeLoadOpportunitiesCountPromise !== countPromise) {
            return;
          }
          if (!this.more && this.opportunities.length > 0) {
            return;
          }
          this.totalPages = Math.max(
            1,
            Math.ceil(totalCount / this.OPPORTUNITIES_PAGE_SIZE)
          );
        });
      } else if (!this.loadOpportunitiesCount || this.searchQuery) {
        this.totalPages = 1;
      }
    }

    this.loadOpportunities(this.searchQuery).then(
      ({opportunitiesDicts, more}) => {
        // This ngZone run closure will not be required after \
        // migration is complete.
        this.zone.run(() => {
          this.opportunities = opportunitiesDicts;
          this.more = more;

          this.activePageNumber = this._clampDropdownPages(
            this.activePageNumber
          );

          const startIndex =
            (this.activePageNumber - 1) * this.OPPORTUNITIES_PAGE_SIZE;
          const endIndex = this.activePageNumber * this.OPPORTUNITIES_PAGE_SIZE;

          this.visibleOpportunities = this.opportunities.slice(
            startIndex,
            endIndex
          );
          this.userIsOnLastPage = this.calculateUserIsOnLastPage(
            this.opportunities,
            this.OPPORTUNITIES_PAGE_SIZE,
            this.activePageNumber,
            this.more
          );
          this.loadingOpportunityData = false;
        });
      },
      () => {
        // If the request rejects (e.g. the service throws
        // 'No more ... opportunities available.'), recover gracefully so
        // the spinner clears instead of leaving the tab frozen.
        this.more = false;
        this.loadingOpportunityData = false;
      }
    );
  }

  gotoPage(pageNumber: number): void {
    let startIndex = (pageNumber - 1) * this.OPPORTUNITIES_PAGE_SIZE;
    let endIndex = pageNumber * this.OPPORTUNITIES_PAGE_SIZE;
    // Load new opportunities based on endIndex as the backend can return
    // opportunities greater than the page size. See issue #14004.
    if (endIndex >= this.opportunities.length && this.more) {
      this.visibleOpportunities = [];
      this.loadingOpportunityData = true;

      const fetchUntilNeeded = async () => {
        try {
          while (endIndex > this.opportunities.length && this.more) {
            const {opportunitiesDicts, more} = await this.loadMoreOpportunities(
              this.searchQuery
            );
            this.more = more;
            this.opportunities = this.opportunities.concat(opportunitiesDicts);
          }
        } catch (error) {
          // // The service throws 'No more ... opportunities available.' when
          // its internal availability flag disagrees with this.more. Clear
          // the spinner and stop paging instead of leaving the tab frozen.
          this.more = false;
          this.loadingOpportunityData = false;
          this.userIsOnLastPage = this.calculateUserIsOnLastPage(
            this.opportunities,
            this.OPPORTUNITIES_PAGE_SIZE,
            pageNumber,
            this.more
          );
        }
      };

      fetchUntilNeeded().then(() => {
        pageNumber = this._clampDropdownPages(pageNumber);
        startIndex = (pageNumber - 1) * this.OPPORTUNITIES_PAGE_SIZE;
        endIndex = pageNumber * this.OPPORTUNITIES_PAGE_SIZE;

        this.visibleOpportunities = this.opportunities.slice(
          startIndex,
          endIndex
        );
        this.loadingOpportunityData = false;
        this.userIsOnLastPage = this.calculateUserIsOnLastPage(
          this.opportunities,
          this.OPPORTUNITIES_PAGE_SIZE,
          pageNumber,
          this.more
        );
        this.activePageNumber = pageNumber;
      });
    } else {
      pageNumber = this._clampDropdownPages(pageNumber);
      startIndex = (pageNumber - 1) * this.OPPORTUNITIES_PAGE_SIZE;
      endIndex = pageNumber * this.OPPORTUNITIES_PAGE_SIZE;

      this.visibleOpportunities = this.opportunities.slice(
        startIndex,
        endIndex
      );
      this.userIsOnLastPage = this.calculateUserIsOnLastPage(
        this.opportunities,
        this.OPPORTUNITIES_PAGE_SIZE,
        pageNumber,
        this.more
      );
      this.activePageNumber = pageNumber;
    }
  }

  calculateUserIsOnLastPage(
    opportunities: ExplorationOpportunity[],
    pageSize: number,
    activePageNumber: number,
    moreResults: boolean
  ): boolean {
    const lastPageNumber = Math.ceil(opportunities.length / pageSize);
    return activePageNumber >= lastPageNumber && !moreResults;
  }

  private _clampDropdownPages(pageNumber: number): number {
    if (this.dropdownPaginationEnabled) {
      if (this.searchQuery || !this.loadOpportunitiesCount) {
        const loadedPages = Math.ceil(
          this.opportunities.length / this.OPPORTUNITIES_PAGE_SIZE
        );
        this.totalPages = Math.max(1, loadedPages + (this.more ? 1 : 0));
      } else if (!this.more) {
        this.totalPages = Math.max(
          1,
          Math.ceil(this.opportunities.length / this.OPPORTUNITIES_PAGE_SIZE)
        );
      }

      if (pageNumber > this.totalPages) {
        return this.totalPages;
      }
    }
    return pageNumber;
  }

  onChangeLanguage(languageCode: string): void {
    this.languageCode = languageCode;
    this.fetchAndLoadOpportunities();
  }
}
