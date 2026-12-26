// Copyright 2020 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for contributionsAndReview.
 */

import {
  ComponentFixture,
  fakeAsync,
  flush,
  flushMicrotasks,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {ExplorationOpportunitySummary} from 'domain/opportunity/exploration-opportunity-summary.model';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {AppConstants} from 'app.constants';
import {
  ContributionDetails,
  ContributionsAndReview,
  GetOpportunitiesResponse,
  Opportunity,
  Suggestion,
  SuggestionDetails,
} from './contributions-and-review.component';
import {
  ActiveContributionDict,
  ActiveSuggestionDict,
} from '../modal-templates/translation-suggestion-review-modal.component';
import {SkillBackendApiService} from 'domain/skill/skill-backend-api.service';
import {TranslationTopicService} from 'pages/exploration-editor-page/translation-tab/services/translation-topic.service';
import {Skill} from 'domain/skill/skill.model';
import {MisconceptionSkillMap} from 'domain/skill/misconception.model';
import {PageContextService} from 'services/page-context.service';
import {UserService} from 'services/user.service';
import {ContributionAndReviewService} from '../services/contribution-and-review.service';
import {ContributionOpportunitiesService} from '../services/contribution-opportunities.service';
import {ContributorDashboardConstants} from 'pages/contributor-dashboard-page/contributor-dashboard-page.constants';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {UserInfo} from 'domain/user/user-info.model';
import {CsrfTokenService} from 'services/csrf-token.service';
import {AlertsService} from 'services/alerts.service';
import {Question, QuestionBackendDict} from 'domain/question/question.model';
import {FormatRtePreviewPipe} from 'filters/format-rte-preview.pipe';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {OpportunitiesListComponent} from '../opportunities-list/opportunities-list.component';
import {HtmlEscaperService} from 'services/html-escaper.service';
import {MatIconModule} from '@angular/material/icon';
import {MatSnackBarModule} from '@angular/material/snack-bar';
import {
  MatSnackBar,
  MatSnackBarRef,
  MAT_SNACK_BAR_DATA,
  TextOnlySnackBar,
} from '@angular/material/snack-bar';
import {of, Subject} from 'rxjs';
import {BrowserAnimationsModule} from '@angular/platform-browser/animations';
import {delay} from 'rxjs/operators';
import {WindowRef} from 'services/contextual/window-ref.service';

class MockNgbModal {
  open() {
    return {
      componentInstance: {
        suggestionIdToContribution: null,
        initialSuggestionId: null,
        reviewable: null,
        subheading: null,
        suggestionId: null,
        question: null,
        suggestion: null,
        queuedSuggestionSummaryEmit: new EventEmitter(),
        queuedSuggestionEmit: new EventEmitter(),
      },
      result: Promise.resolve(),
    };
  }
}

class MockWindowRef {
  nativeWindow = {
    scrollTo: (x: number, y: number) => {},
  };
}

class MockPlatformFeatureService {
  status = {
    ContributorDashboardAccomplishments: {
      isEnabled: false,
    },
    EnableTranslationOppsWithNewOppModels: {
      isEnabled: false,
    },
    EnableDropdownPagination: {
      isEnabled: false,
    },
  };
}

describe('Contributions and review component', () => {
  let component: ContributionsAndReview;
  let fixture: ComponentFixture<ContributionsAndReview>;
  let ngbModal: NgbModal;
  let mockPlatformFeatureService = new MockPlatformFeatureService();
  var pageContextService: PageContextService;
  var contributionAndReviewService: ContributionAndReviewService;
  var contributionOpportunitiesService: ContributionOpportunitiesService;
  var skillBackendApiService: SkillBackendApiService;
  var translationTopicService: TranslationTopicService;
  var userService: UserService;
  let alertsService: AlertsService;
  var getUserCreatedTranslationSuggestionsAsyncSpy: jasmine.Spy;
  var getReviewableQuestionSuggestionsAsyncSpy: jasmine.Spy;
  var getReviewableTranslationSuggestionsAsyncSpy: jasmine.Spy;
  var getUserCreatedQuestionSuggestionsAsyncSpy: jasmine.Spy;
  let getUserContributionRightsDataAsyncSpy: jasmine.Spy;
  let formatRtePreviewPipe: FormatRtePreviewPipe;
  let htmlEscaperService: HtmlEscaperService;
  const mockActiveTopicEventEmitter = new EventEmitter();
  let snackBar: MatSnackBar;
  let snackBarRefMock;
  let snackBarSpy: jasmine.Spy;

  class MockMatSnackBarRef {
    instance = {message: ''};
    afterDismissed = () => of({action: '', dismissedByAction: false});
    onAction = () => new Subject<void>();
    dismissWithAction = (a: string, b: string, c: string) => {
      contributionOpportunitiesService.pinReviewableTranslationOpportunityAsync(
        a,
        b,
        c
      );
    };
  }
  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        MatIconModule,
        HttpClientTestingModule,
        MatSnackBarModule,
        BrowserAnimationsModule,
      ],
      declarations: [ContributionsAndReview],
      providers: [
        {
          provide: NgbModal,
          useClass: MockNgbModal,
        },
        {
          provide: MatSnackBarRef,
          useClass: MockMatSnackBarRef,
        },
        {
          provide: WindowRef,
          useClass: MockWindowRef,
        },
        PageContextService,
        ContributionAndReviewService,
        ContributionOpportunitiesService,
        SkillBackendApiService,
        FormatRtePreviewPipe,
        HtmlEscaperService,
        CsrfTokenService,
        TranslationTopicService,
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
        UserService,
        OpportunitiesListComponent,
        MatSnackBar,
        {provide: MAT_SNACK_BAR_DATA, useValue: {}},
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(waitForAsync(() => {
    fixture = TestBed.createComponent(ContributionsAndReview);
    component = fixture.componentInstance;

    ngbModal = TestBed.inject(NgbModal);
    alertsService = TestBed.inject(AlertsService);
    contributionAndReviewService = TestBed.inject(ContributionAndReviewService);
    userService = TestBed.inject(UserService);
    pageContextService = TestBed.inject(PageContextService);
    skillBackendApiService = TestBed.inject(SkillBackendApiService);
    contributionOpportunitiesService = TestBed.inject(
      ContributionOpportunitiesService
    );
    formatRtePreviewPipe = TestBed.inject(FormatRtePreviewPipe);
    htmlEscaperService = TestBed.inject(HtmlEscaperService);
    translationTopicService = TestBed.inject(TranslationTopicService);
    snackBar = TestBed.inject(MatSnackBar);
    snackBarRefMock = TestBed.inject(MatSnackBarRef);
    spyOn(snackBarRefMock, 'onAction').and.returnValue(of({}).pipe(delay(1)));

    snackBarSpy = spyOn(snackBar, 'openFromComponent').and.returnValue(
      new MockMatSnackBarRef() as unknown as MatSnackBarRef<unknown>
    );

    spyOn(
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter,
      'emit'
    ).and.callThrough();
    spyOn(
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter,
      'subscribe'
    ).and.callThrough();
    spyOn(pageContextService, 'getExplorationId').and.returnValue('exp1');
    spyOn(userService, 'getUserInfoAsync').and.returnValue(
      Promise.resolve({
        isLoggedIn: () => true,
      } as UserInfo)
    );
    getUserContributionRightsDataAsyncSpy = spyOn(
      userService,
      'getUserContributionRightsDataAsync'
    );

    getUserContributionRightsDataAsyncSpy.and.returnValue(
      Promise.resolve({
        can_review_translation_for_language_codes: ['hi'],
        can_review_questions: true,
        can_review_voiceover_for_language_codes: [],
        can_suggest_questions: false,
      })
    );
    spyOn(
      contributionOpportunitiesService,
      'getReviewableTranslationOpportunitiesAsync'
    ).and.returnValue(
      Promise.resolve({
        opportunities: [
          ExplorationOpportunitySummary.createFromBackendDict({
            id: '1',
            topic_id: 'topic_id_1',
            topic_name: 'Topic 1',
            story_title: 'Story 1',
            chapter_title: 'Chapter 1',
            content_count: 1,
            translation_counts: {
              en: 2,
            },
            translation_in_review_counts: {
              en: 2,
            },
            is_pinned: false,
            reviewer_only_content_count: 0,
            language_code: 'en',
          }),
          ExplorationOpportunitySummary.createFromBackendDict({
            id: '2',
            topic_id: 'topic_id_2',
            topic_name: 'Topic 2',
            story_title: 'Story 2',
            chapter_title: 'Chapter 2',
            content_count: 2,
            translation_counts: {
              en: 4,
            },
            translation_in_review_counts: {
              en: 4,
            },
            is_pinned: false,
            reviewer_only_content_count: 0,
            language_code: 'en',
          }),
        ],
        more: false,
      })
    );
    getUserCreatedTranslationSuggestionsAsyncSpy = spyOn(
      contributionAndReviewService,
      'getUserCreatedTranslationSuggestionsAsync'
    ).and.returnValue(
      Promise.resolve({
        suggestionIdToDetails: {
          suggestion_1: {
            suggestion: {
              target_type: null,
              author_name: null,
              last_updated_msecs: null,
              suggestion_id: 'suggestion_1',
              target_id: '1',
              suggestion_type: 'translate_content',
              change_cmd: {
                state_name: null,
                new_value: null,
                old_value: null,
                content_html: 'Translation',
                translation_html: 'Tradução',
                skill_id: 'skill_id',
                content_id: 'content_id',
              },
              status: 'review',
            },
            details: {
              skill_id: 'skill_1',
              skill_description: 'skill_1',
            },
          },
        },
        more: false,
      })
    );
    getReviewableQuestionSuggestionsAsyncSpy = spyOn(
      contributionAndReviewService,
      'getReviewableQuestionSuggestionsAsync'
    ).and.returnValue(
      Promise.resolve({
        suggestionIdToDetails: {
          suggestion_1: {
            suggestion: {
              target_type: null,
              author_name: null,
              last_updated_msecs: null,
              suggestion_id: 'suggestion_1',
              target_id: '1',
              suggestion_type: 'translate_content',
              change_cmd: {
                state_name: null,
                new_value: null,
                old_value: null,
                skill_id: 'skill1',
                content_id: 'content_id',
                question_dict: {
                  id: '1',
                  question_state_data: {
                    content: {
                      html: 'Question 1',
                      content_id: 'content_1',
                    },
                    interaction: {
                      answer_groups: [
                        {
                          outcome: {
                            dest: 'outcome 1',
                            dest_if_really_stuck: null,
                            feedback: {
                              content_id: 'content_5',
                              html: '',
                            },
                            labelled_as_correct: true,
                            param_changes: [],
                            refresher_exploration_id: null,
                          },
                          rule_specs: [],
                        },
                      ],
                      confirmed_unclassified_answers: [],
                      customization_args: {
                        placeholder: {
                          value: {
                            content_id: 'ca_placeholder_0',
                            unicode_str: '',
                          },
                        },
                        rows: {value: 1},
                        catchMisspellings: {
                          value: false,
                        },
                      },
                      default_outcome: {
                        dest: null,
                        dest_if_really_stuck: null,
                        feedback: {
                          html: 'Correct Answer',
                          content_id: 'content_2',
                        },
                        param_changes: [],
                        labelled_as_correct: true,
                      },
                      hints: [
                        {
                          hint_content: {
                            html: 'Hint 1',
                            content_id: 'content_3',
                          },
                        },
                      ],
                      solution: {
                        correct_answer: 'This is the correct answer',
                        answer_is_exclusive: false,
                        explanation: {
                          html: 'Solution explanation',
                          content_id: 'content_4',
                        },
                      },
                      id: 'TextInput' as const,
                    },
                    param_changes: [],
                    recorded_voiceovers: {
                      voiceovers_mapping: {},
                    },
                  },
                },
              },
              status: 'review',
            },
            details: {
              skill_description: 'Skill description',
              skill_id: null,
            },
          },
        },
        more: false,
      })
    );
    getUserCreatedQuestionSuggestionsAsyncSpy = spyOn(
      contributionAndReviewService,
      'getUserCreatedQuestionSuggestionsAsync'
    ).and.returnValue(
      Promise.resolve({
        suggestionIdToDetails: {
          suggestion_1: {
            suggestion: {
              target_type: null,
              author_name: null,
              last_updated_msecs: null,
              suggestion_id: 'suggestion_1',
              target_id: '1',
              suggestion_type: 'add_question',
              change_cmd: {
                state_name: null,
                new_value: null,
                old_value: null,
                skill_id: 'skill1',
                content_id: 'content_id',
                question_dict: {
                  id: '1',
                  question_state_data: {
                    content: {
                      html: 'Question 1',
                      content_id: 'content_1',
                    },
                    interaction: {
                      answer_groups: [
                        {
                          outcome: {
                            dest: 'outcome 1',
                            dest_if_really_stuck: null,
                            feedback: {
                              content_id: 'content_5',
                              html: '',
                            },
                            labelled_as_correct: true,
                            param_changes: [],
                            refresher_exploration_id: null,
                          },
                          rule_specs: [],
                        },
                      ],
                      confirmed_unclassified_answers: [],
                      customization_args: {
                        placeholder: {
                          value: {
                            content_id: 'ca_placeholder_0',
                            unicode_str: '',
                          },
                        },
                        rows: {value: 1},
                        catchMisspellings: {
                          value: false,
                        },
                      },
                      default_outcome: {
                        dest: null,
                        dest_if_really_stuck: null,
                        feedback: {
                          html: 'Correct Answer',
                          content_id: 'content_2',
                        },
                        param_changes: [],
                        labelled_as_correct: true,
                      },
                      hints: [
                        {
                          hint_content: {
                            html: 'Hint 1',
                            content_id: 'content_3',
                          },
                        },
                      ],
                      solution: {
                        correct_answer: 'This is the correct answer',
                        answer_is_exclusive: false,
                        explanation: {
                          html: 'Solution explanation',
                          content_id: 'content_4',
                        },
                      },
                      id: 'TextInput' as const,
                    },
                    param_changes: [],
                    recorded_voiceovers: {
                      voiceovers_mapping: {},
                    },
                  },
                },
              },
              status: 'accepted',
            },
            details: {
              skill_id: 'skill_1',
              skill_description: 'skill_1',
            },
          },
        },
        more: false,
      })
    );
    spyOnProperty(
      translationTopicService,
      'onActiveTopicChanged'
    ).and.returnValue(mockActiveTopicEventEmitter);
    spyOn(skillBackendApiService, 'fetchSkillAsync').and.returnValue(
      Promise.resolve({
        skill: Skill.createFromBackendDict({
          id: 'skill1',
          description: 'test description 1',
          misconceptions: [
            {
              id: 2,
              name: 'test name',
              notes: 'test notes',
              feedback: 'test feedback',
              must_be_addressed: true,
            },
          ],
          rubrics: [
            {
              difficulty: 'Easy',
              explanations: ['explanation'],
            },
          ],
          skill_contents: {
            explanation: {
              html: 'test explanation',
              content_id: 'explanation',
            },
            recorded_voiceovers: {
              voiceovers_mapping: {},
            },
          },
          language_code: 'en',
          version: 3,
          prerequisite_skill_ids: ['skill_1'],
          all_questions_merged: false,
          next_misconception_id: 0,
          superseding_skill_id: '',
        }),
        assignedSkillTopicData: null,
        groupedSkillSummaries: null,
      })
    );
    getReviewableTranslationSuggestionsAsyncSpy = spyOn(
      contributionAndReviewService,
      'getReviewableTranslationSuggestionsAsync'
    ).and.returnValue(
      Promise.resolve({
        suggestionIdToDetails: {
          suggestion_1: {
            suggestion: {
              target_type: null,
              author_name: null,
              last_updated_msecs: null,
              suggestion_id: 'suggestion_1',
              target_id: '1',
              suggestion_type: 'translate_content',
              change_cmd: {
                state_name: null,
                new_value: null,
                old_value: null,
                content_html: 'Translation',
                translation_html: 'Tradução',
                skill_id: 'skill_id',
                content_id: 'content_id',
              },
              status: 'review',
            },
            details: {
              skill_id: 'skill_1',
              skill_description: 'skill_1',
            },
          },
        },
        more: false,
      })
    );
    mockPlatformFeatureService.status.ContributorDashboardAccomplishments.isEnabled =
      true;

    fixture.detectChanges();
  }));

  afterEach(() => {
    fixture.destroy();
  });

  describe('when user is allowed to review questions', () => {
    it('should open call openQuestionSuggestionModal', fakeAsync(() => {
      let eventEmitter = new EventEmitter();

      spyOn(
        contributionAndReviewService,
        'reviewQuestionSuggestion'
      ).and.callFake(
        (
          _one: string,
          _two: string,
          _thre: string,
          _four: string,
          _five: number,
          _six: (id: string) => void,
          callBackfunction: () => void
        ) => {
          callBackfunction();
          tick();
          return null;
        }
      );
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {
          authorName: undefined,
          contentHtml: undefined,
          reviewable: false,
          question: undefined,
          questionHeader: undefined,
          suggestion: undefined,
          skillRubrics: undefined,
          suggestionId: null,
          skillDifficulty: null,
          misconceptionsBySkill: undefined,
          editSuggestionEmitter: eventEmitter,
        },
        result: Promise.resolve({
          action: null,
          reviewMessage: null,
          skillDifficulty: null,
        }),
      } as NgbModalRef);

      let suggestion = {
        change_cmd: {
          skill_id: 'skill1',
          question_dict: null as unknown as QuestionBackendDict,
          skill_difficulty: null,
          translation_html: ['suggestion_1', 'suggestion_2'],
        },
        target_id: 'string;,',
        suggestion_id: 'suggestion_id',
        author_name: 'string;',
      };
      let contributionDetails: ContributionDetails = {
        skill_description: 'string',
        skill_rubrics: [],
        chapter_title: 'Chapter 1',
        story_title: 'Story 1',
        topic_name: 'Topic 1',
      };
      let question = Question.createFromBackendDict({
        question_state_data_schema_version: 0,
        id: 'question_1',
        question_state_data: {
          classifier_model_id: null,
          card_is_checkpoint: false,
          linked_skill_id: null,
          inapplicable_skill_misconception_ids: null,
          content: {
            html: 'Question 1',
            content_id: 'content_1',
          },
          interaction: {
            answer_groups: [
              {
                outcome: {
                  missing_prerequisite_skill_id: null,
                  dest: 'outcome 1',
                  dest_if_really_stuck: null,
                  feedback: {
                    content_id: 'content_5',
                    html: '',
                  },
                  labelled_as_correct: true,
                  param_changes: [],
                  refresher_exploration_id: null,
                },
                training_data: [],
                rule_specs: [
                  {
                    rule_type: 'Equals',
                    inputs: {x: 10},
                  },
                ],
                tagged_skill_misconception_id: null,
              },
              {
                training_data: [],
                outcome: {
                  missing_prerequisite_skill_id: null,
                  dest: 'outcome 1',
                  dest_if_really_stuck: null,
                  feedback: {
                    content_id: 'content_5',
                    html: '',
                  },
                  labelled_as_correct: false,
                  param_changes: [],
                  refresher_exploration_id: null,
                },
                rule_specs: [
                  {
                    rule_type: 'Equals',
                    inputs: {x: 10},
                  },
                ],
                tagged_skill_misconception_id: 'abc-1',
              },
            ],
            confirmed_unclassified_answers: [],
            customization_args: {
              placeholder: {
                value: {
                  content_id: 'ca_placeholder_0',
                  unicode_str: '',
                },
              },
              rows: {value: 1},
              catchMisspellings: {
                value: false,
              },
            },
            default_outcome: {
              dest: null,
              refresher_exploration_id: null,
              missing_prerequisite_skill_id: null,
              dest_if_really_stuck: null,
              feedback: {
                html: 'Correct Answer',
                content_id: 'content_2',
              },
              param_changes: [],
              labelled_as_correct: false,
            },
            hints: [
              {
                hint_content: {
                  html: 'Hint 1',
                  content_id: 'content_3',
                },
              },
            ],
            solution: {
              correct_answer: 'This is the correct answer',
              answer_is_exclusive: false,
              explanation: {
                html: 'Solution explanation',
                content_id: 'content_4',
              },
            },
            id: 'TextInput',
          },
          param_changes: [],
          solicit_answer_details: false,
        },
        language_code: 'en',
        version: 1,
        linked_skill_ids: ['abc'],
        next_content_id_index: 1,
        inapplicable_skill_misconception_ids: ['abc-2'],
      });
      spyOn(pageContextService, 'setCustomEntityContext').and.stub();

      component.contributions = {
        suggestion_id: {
          details: contributionDetails,
          suggestion: {
            change_cmd: {
              skill_id: 'skill1',
              content_html: '',
              translation_html: '',
              question_dict: {} as QuestionBackendDict,
              skill_difficulty: [],
            },
            status: 'review',
            suggestion_type: 'add_question',
            target_id: 'target_1',
            suggestion_id: 'suggestion_id',
            author_name: 'author',
            entity_content_html: null,
          },
        },
      };
      component.openQuestionSuggestionModal(
        'suggestion_id',
        suggestion as unknown as Suggestion,
        false,
        question
      );

      let value = {
        suggestionId: 'suggestion_id',
        suggestion: suggestion as unknown as Suggestion,
        reviewable: false,
        question: question,
      };
      eventEmitter.emit(value);
      tick();
      tick();

      expect(
        contributionAndReviewService.reviewQuestionSuggestion
      ).toHaveBeenCalled();
      expect(ngbModal.open).toHaveBeenCalled();
    }));

    it('should clear activeExplorationId when active topic changes', fakeAsync(() => {
      component.onClickReviewableTranslations('explorationId');
      expect(component.activeExplorationId).toBe('explorationId');

      mockActiveTopicEventEmitter.emit();
      tick();

      expect(component.activeExplorationId).toBe('');
    }));

    it('should clear activeExplorationId and emit reload when activeEntityType changes in ngOnChanges', () => {
      component.activeExplorationId = 'exp1';
      component.ngOnChanges({
        activeEntityType: {
          currentValue: AppConstants.ENTITY_TYPE.SKILL,
          previousValue: AppConstants.ENTITY_TYPE.EXPLORATION,
          firstChange: false,
          isFirstChange: () => false,
        },
      });

      expect(component.activeExplorationId).toBe('');
      expect(
        contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit
      ).toHaveBeenCalled();
    });

    it('should not reload on the first activeEntityType binding', () => {
      (
        contributionOpportunitiesService.reloadOpportunitiesEventEmitter
          .emit as jasmine.Spy
      ).calls.reset();
      component.activeExplorationId = 'exp1';
      component.ngOnChanges({
        activeEntityType: {
          currentValue: ContributorDashboardConstants.ENTITY_TYPE_SENTINEL_ALL,
          previousValue: undefined,
          firstChange: true,
          isFirstChange: () => true,
        },
      });

      // The initial binding arrives before anything has loaded, so the open
      // opportunity is left alone and no extra reload is triggered.
      expect(component.activeExplorationId).toBe('exp1');
      expect(
        contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit
      ).not.toHaveBeenCalled();
    });

    it('should ignore changes that do not touch activeEntityType', () => {
      (
        contributionOpportunitiesService.reloadOpportunitiesEventEmitter
          .emit as jasmine.Spy
      ).calls.reset();
      component.activeExplorationId = 'exp1';
      component.ngOnChanges({
        activeTopicId: {
          currentValue: 'topic_id_2',
          previousValue: 'topic_id_1',
          firstChange: false,
          isFirstChange: () => false,
        },
      });

      expect(component.activeExplorationId).toBe('exp1');
      expect(
        contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit
      ).not.toHaveBeenCalled();
    });

    it('should format subheading using topic_name and entity_description when V2 flag is enabled', () => {
      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        true;
      const suggestionsDict: Record<string, SuggestionDetails> = {
        sug_1: {
          suggestion: {
            change_cmd: {
              skill_id: '',
              content_html: 'Content',
              translation_html: 'Translation',
              question_dict: null as unknown as QuestionBackendDict,
              skill_difficulty: [],
            },
            status: 'review',
            suggestion_type: 'translate_content',
            target_id: 'exp1',
            suggestion_id: 'sug_1',
            author_name: 'Author',
            entity_content_html: 'Content',
          },
          details: {
            topic_name: 'Math',
            entity_description: 'Chapter 1',
          },
        },
      };

      const summaries =
        component.getTranslationContributionsSummary(suggestionsDict);

      expect(summaries[0].subheading).toBe('Math / Chapter 1');

      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        false;
    });

    it('should be able to change language', fakeAsync(() => {
      component.opportunitiesListRef = TestBed.inject(
        OpportunitiesListComponent
      );
      spyOn(component.opportunitiesListRef, 'onChangeLanguage').and.callFake(
        () => {
          return;
        }
      );

      expect(component.languageCode).toBeUndefined();

      component.onChangeLanguage('es');

      expect(component.languageCode).toBe('es');
      expect(
        component.opportunitiesListRef.onChangeLanguage
      ).toHaveBeenCalledWith('es');
    }));

    describe('isReviewTranslationsTab()', () => {
      it('should return true on Review Translations tab', fakeAsync(() => {
        component.switchToTab(component.TAB_TYPE_REVIEWS, 'translate_content');
        expect(component.isReviewTranslationsTab()).toBe(true);
        expect(component.isReviewQuestionsTab()).toBe(false);

        // TODO(#9749): Move out of this test. The following only exists to
        // satisfy code coverage for resolveSuggestionSuccess().
        spyOn(alertsService, 'addSuccessMessage').and.stub();

        component.resolveSuggestionSuccess('suggestion_id');
        tick();

        expect(alertsService.addSuccessMessage).toHaveBeenCalledWith(
          'Submitted suggestion review.'
        );
        expect(
          contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit
        ).toHaveBeenCalled();
      }));

      it('should return false on Review Questions tab', () => {
        component.switchToTab(component.TAB_TYPE_REVIEWS, 'add_question');
        expect(component.isReviewQuestionsTab()).toBe(true);
        expect(component.isReviewTranslationsTab()).toBe(false);

        // TODO(#9749): Factor into separate test. Currently, the below test
        // logic only exists to satisfy code coverage for
        // onClickViewSuggestion().
        spyOn(component, 'openQuestionSuggestionModal').and.callFake(() => {
          return;
        });
        component.SUGGESTION_TYPE_QUESTION = 'SUGGESTION';
        component.contributions = {
          SUGGESTION: {
            details: {
              skill_description: 'skill',
              skill_rubrics: [],
              chapter_title: 'chapter',
              story_title: 'story',
              topic_name: 'topic',
            },
            suggestion: {
              suggestion_type: 'SUGGESTION',
              suggestion_id: '',
              target_id: 'target_id',
              change_cmd: {
                skill_id: 'skill_1',
                content_html: '',
                translation_html: '',
                question_dict: {} as QuestionBackendDict,
                skill_difficulty: [],
              },
              status: '',
              author_name: 'author',
              entity_content_html: null,
            },
          },
        };
        component.onClickViewSuggestion('SUGGESTION');
      });

      it('should return false on Translation Contributions tab', () => {
        component.switchToTab(
          component.TAB_TYPE_CONTRIBUTIONS,
          'translate_content'
        );
        expect(component.isReviewTranslationsTab()).toBe(false);
      });

      it('should return false on Question Contributions tab', () => {
        component.switchToTab(component.TAB_TYPE_CONTRIBUTIONS, 'add_question');
        expect(component.isReviewTranslationsTab()).toBe(false);
      });

      it('should return true when activeTabType is reviews', () => {
        component.activeTabType = component.TAB_TYPE_REVIEWS;
        expect(component.activeReviewTab).toBe(true);
      });

      it('should return false when activeTabType is not reviews', () => {
        component.activeTabType = component.TAB_TYPE_CONTRIBUTIONS;
        expect(component.activeReviewTab).toBe(false);
      });
    });

    describe('isSubmittedTranslationsTab()', () => {
      it('should return true on Translation Contributions tab', () => {
        component.switchToTab(
          component.TAB_TYPE_CONTRIBUTIONS,
          'translate_content'
        );
        expect(component.isSubmittedTranslationsTab()).toBeTrue();
        expect(component.isReviewTranslationsTab()).toBeFalse();
      });

      it('should return false on Review Translations tab', () => {
        component.switchToTab(component.TAB_TYPE_REVIEWS, 'translate_content');
        expect(component.isSubmittedTranslationsTab()).toBeFalse();
      });

      it('should default to submitted translations before contribution rights load', fakeAsync(() => {
        getUserContributionRightsDataAsyncSpy.and.returnValue(
          new Promise(() => {
            // Never resolve: rights must not override the first-paint default.
          })
        );
        component.ngOnInit();

        expect(component.isSubmittedTranslationsTab()).toBeTrue();
        expect(component.activeDropdownTabChoice).toBe('Translations');
      }));
    });

    it('should reload opportunities when the submitted language filter changes', () => {
      const emitSpy = contributionOpportunitiesService
        .reloadOpportunitiesEventEmitter.emit as jasmine.Spy;
      emitSpy.calls.reset();

      component.onChangeSubmittedLanguage('hi');
      expect(component.submittedLanguageCode).toBe('hi');
      expect(emitSpy).toHaveBeenCalled();

      component.onChangeSubmittedLanguage('');
      expect(component.submittedLanguageCode).toBeNull();
    });

    it('should pass topic and language filters when fetching submitted translations', () => {
      spyOn(translationTopicService, 'getActiveTopicId').and.returnValue(
        'fractionsTopicId'
      );
      component.submittedLanguageCode = 'hi';

      component.tabNameToOpportunityFetchFunction[
        component.SUGGESTION_TYPE_TRANSLATE
      ][component.TAB_TYPE_CONTRIBUTIONS](true);

      expect(getUserCreatedTranslationSuggestionsAsyncSpy).toHaveBeenCalledWith(
        true,
        AppConstants.SUGGESTIONS_SORT_KEY_DATE,
        component.activeEntityType,
        'fractionsTopicId',
        'hi'
      );
    });

    it('should change the sort key of reviewable questions', () => {
      expect(component.reviewableQuestionsSortKey).toBe('Date');

      component.setReviewableQuestionsSortKey('Name');

      expect(component.reviewableQuestionsSortKey).toBe('Name');
    });

    it('should open question suggestion modal', fakeAsync(() => {
      let eventEmitter = new EventEmitter();

      spyOn(
        contributionAndReviewService,
        'reviewQuestionSuggestion'
      ).and.callFake(
        (
          _one: string,
          _two: string,
          _thre: string,
          _four: string,
          _five: number,
          _six: (id: string) => void,
          callBackfunction: () => void
        ) => {
          callBackfunction();
          tick();
          return null;
        }
      );
      spyOn(component, 'openQuestionSuggestionModal').and.stub();
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {
          authorName: undefined,
          contentHtml: undefined,
          reviewable: false,
          question: undefined,
          questionHeader: undefined,
          suggestion: undefined,
          skillRubrics: undefined,
          suggestionId: null,
          skillDifficulty: null,
          misconceptionsBySkill: undefined,
          editSuggestionEmitter: eventEmitter,
        },
        result: Promise.resolve({
          action: null,
          reviewMessage: null,
          skillDifficulty: null,
        }),
      } as NgbModalRef);

      let questionDict = {
        question_state_data_schema_version: null,
        id: 'question_1',
        question_state_data: {
          classifier_model_id: undefined,
          card_is_checkpoint: false,
          linked_skill_id: undefined,
          content: {
            html: 'Question 1',
            content_id: 'content_1',
          },
          interaction: {
            answer_groups: [
              {
                outcome: {
                  missing_prerequisite_skill_id: null,
                  dest: 'outcome 1',
                  dest_if_really_stuck: null,
                  feedback: {
                    content_id: 'content_5',
                    html: '',
                  },
                  labelled_as_correct: true,
                  param_changes: [],
                  refresher_exploration_id: null,
                },
                training_data: null,
                rule_specs: [
                  {
                    rule_type: 'Equals',
                    inputs: {x: 10},
                  },
                ],
                tagged_skill_misconception_id: null,
              },
              {
                training_data: null,
                outcome: {
                  missing_prerequisite_skill_id: null,
                  dest: 'outcome 1',
                  dest_if_really_stuck: null,
                  feedback: {
                    content_id: 'content_5',
                    html: '',
                  },
                  labelled_as_correct: false,
                  param_changes: [],
                  refresher_exploration_id: null,
                },
                rule_specs: [
                  {
                    rule_type: 'Equals',
                    inputs: {x: 10},
                  },
                ],
                tagged_skill_misconception_id: 'abc-1',
              },
            ],
            confirmed_unclassified_answers: [],
            customization_args: {
              placeholder: {
                value: {
                  content_id: 'ca_placeholder_0',
                  unicode_str: '',
                },
              },
              rows: {value: 1},
              catchMisspellings: {
                value: false,
              },
            },
            default_outcome: {
              dest: null,
              refresher_exploration_id: null,
              missing_prerequisite_skill_id: null,
              dest_if_really_stuck: null,
              feedback: {
                html: 'Correct Answer',
                content_id: 'content_2',
              },
              param_changes: [],
              labelled_as_correct: false,
            },
            hints: [
              {
                hint_content: {
                  html: 'Hint 1',
                  content_id: 'content_3',
                },
              },
            ],
            solution: {
              correct_answer: 'This is the correct answer',
              answer_is_exclusive: false,
              explanation: {
                html: 'Solution explanation',
                content_id: 'content_4',
              },
            },
            id: 'TextInput',
          },
          param_changes: [],
          recorded_voiceovers: {
            voiceovers_mapping: {
              content_1: {},
              content_2: {},
              content_3: {},
              content_4: {},
              content_5: {},
            },
          },
          solicit_answer_details: false,
        },
        language_code: 'en',
        version: 1,
        linked_skill_ids: ['abc'],
        next_content_id_index: 6,
        inapplicable_skill_misconception_ids: ['abc-2'],
      };

      let suggestion = {
        change_cmd: {
          skill_id: 'string',
          question_dict: questionDict,
          skill_difficulty: null,
          translation_html: ['suggestion_1', 'suggestion_2'],
          content_html: null,
        },
        status: null,
        target_id: 'string;,',
        suggestion_id: 'string;',
        author_name: 'string;',
        suggestion_type: 'question',
        entity_content_html: '',
      };

      let suggestionIdToContribution = {
        suggestion_1: {
          suggestion: {
            entity_content_html: null,
            language_code: null,
            target_type: null,
            author_name: null,
            last_updated_msecs: null,
            suggestion_id: 'suggestion_1',
            target_id: '1',
            suggestion_type: 'translate_content',
            change_cmd: {
              cmd: null,
              content_html: null,
              content_id: null,
              data_format: null,
              language_code: 'en',
              translation_html: null,
              state_name: null,
              new_value: null,
              old_value: null,
              skill_id: 'skill1',
              question_dict: {
                id: '1',
                question_state_data: {
                  content: {
                    html: 'Question 1',
                    content_id: 'content_1',
                  },
                  interaction: {
                    answer_groups: [
                      {
                        outcome: {
                          dest: 'outcome 1',
                          dest_if_really_stuck: null,
                          feedback: {
                            content_id: 'content_5',
                            html: '',
                          },
                          labelled_as_correct: true,
                          param_changes: [],
                          refresher_exploration_id: null,
                        },
                        rule_specs: [],
                      },
                    ],
                    confirmed_unclassified_answers: [],
                    customization_args: {
                      placeholder: {
                        value: {
                          content_id: 'ca_placeholder_0',
                          unicode_str: '',
                        },
                      },
                      rows: {value: 1},
                      catchMisspellings: {
                        value: false,
                      },
                    },
                    default_outcome: {
                      dest: null,
                      dest_if_really_stuck: null,
                      feedback: {
                        html: 'Correct Answer',
                        content_id: 'content_2',
                      },
                      param_changes: [],
                      labelled_as_correct: true,
                    },
                    hints: [
                      {
                        hint_content: {
                          html: 'Hint 1',
                          content_id: 'content_3',
                        },
                      },
                    ],
                    solution: {
                      correct_answer: 'This is the correct answer',
                      answer_is_exclusive: false,
                      explanation: {
                        html: 'Solution explanation',
                        content_id: 'content_4',
                      },
                    },
                    id: 'TextInput' as const,
                  },
                  param_changes: [],
                  recorded_voiceovers: {
                    voiceovers_mapping: {},
                  },
                },
              },
            },
            status: 'review',
          },
          details: {
            skill_description: 'Skill description',
            skill_id: null,
            chapter_title: null,
            story_title: null,
            topic_name: null,
          },
        },
      };

      component._showQuestionSuggestionModal(
        suggestion as unknown as Suggestion,
        suggestionIdToContribution as unknown as Record<
          string,
          ActiveContributionDict
        >,
        false,
        undefined as unknown as Question,
        null as unknown as MisconceptionSkillMap
      );

      let value = {
        suggestionId: null,
        suggestion: undefined,
        reviewable: false,
        question: undefined,
      };
      eventEmitter.emit(value);
      tick();

      expect(
        contributionAndReviewService.reviewQuestionSuggestion
      ).toHaveBeenCalled();
      expect(component.openQuestionSuggestionModal).toHaveBeenCalled();
      expect(ngbModal.open).toHaveBeenCalled();
    }));

    it('should handle dismiss when question suggestion modal is closed', fakeAsync(() => {
      const mockModalRef = {
        componentInstance: {
          authorName: null,
          contentHtml: null,
          reviewable: null,
          question: null,
          questionHeader: null,
          suggestion: null,
          skillRubrics: null,
          suggestionId: null,
          skillDifficulty: null,
          misconceptionsBySkill: null,
          editSuggestionEmitter: new EventEmitter(),
        },
        result: Promise.reject(),
      } as NgbModalRef;
      spyOn(ngbModal, 'open').and.returnValue(mockModalRef);

      let question = Question.createFromBackendDict({
        question_state_data_schema_version: 1,
        id: 'question_1',
        question_state_data: {
          classifier_model_id: null,
          card_is_checkpoint: false,
          linked_skill_id: null,
          content: {
            html: 'Question 1',
            content_id: 'content_1',
          },
          interaction: {
            answer_groups: [
              {
                outcome: {
                  missing_prerequisite_skill_id: null,
                  dest: 'outcome 1',
                  dest_if_really_stuck: null,
                  feedback: {
                    content_id: 'content_5',
                    html: '',
                  },
                  labelled_as_correct: true,
                  param_changes: [],
                  refresher_exploration_id: null,
                },
                training_data: [],
                rule_specs: [
                  {
                    rule_type: 'Equals',
                    inputs: {x: 10},
                  },
                ],
                tagged_skill_misconception_id: null,
              },
            ],
            confirmed_unclassified_answers: [],
            customization_args: {
              placeholder: {
                value: {
                  content_id: 'ca_placeholder_0',
                  unicode_str: '',
                },
              },
              rows: {value: 1},
              catchMisspellings: {
                value: false,
              },
            },
            default_outcome: {
              dest: null,
              refresher_exploration_id: null,
              missing_prerequisite_skill_id: null,
              dest_if_really_stuck: null,
              feedback: {
                html: 'Correct Answer',
                content_id: 'content_2',
              },
              param_changes: [],
              labelled_as_correct: false,
            },
            hints: [
              {
                hint_content: {
                  html: 'Hint 1',
                  content_id: 'content_3',
                },
              },
            ],
            solution: {
              correct_answer: 'This is the correct answer',
              answer_is_exclusive: false,
              explanation: {
                html: 'Solution explanation',
                content_id: 'content_4',
              },
            },
            id: 'TextInput',
          },
          param_changes: [],
          solicit_answer_details: false,
          inapplicable_skill_misconception_ids: ['abc-2'],
        },
        language_code: 'en',
        version: 1,
        linked_skill_ids: ['abc'],
        next_content_id_index: 1,
        inapplicable_skill_misconception_ids: ['abc-2'],
      });

      component._showQuestionSuggestionModal(
        {
          change_cmd: {
            skill_id: '',
            content_html: '',
            translation_html: '',
            question_dict: {
              id: null,
              question_state_data: {
                classifier_model_id: null,
                card_is_checkpoint: false,
                param_changes: [],
                solicit_answer_details: false,
                content: {content_id: '', html: ''},
                interaction: {
                  answer_groups: [],
                  default_outcome: {
                    dest: '',
                    dest_if_really_stuck: null,
                    feedback: {content_id: '', html: ''},
                    param_changes: [],
                    refresher_exploration_id: null,
                    missing_prerequisite_skill_id: null,
                    labelled_as_correct: false,
                  },
                  confirmed_unclassified_answers: [],
                  hints: [],
                  solution: null,
                  id: null,
                  customization_args: {},
                },
                linked_skill_id: null,
                inapplicable_skill_misconception_ids: [],
              },
              question_state_data_schema_version: 0,
              language_code: '',
              version: 0,
              linked_skill_ids: [],
              inapplicable_skill_misconception_ids: [],
              next_content_id_index: 0,
            },
            skill_difficulty: [],
          },
          status: '',
          suggestion_type: '',
          target_id: '',
          suggestion_id: '',
          author_name: '',
          entity_content_html: null,
        },
        {},
        false,
        question,
        {}
      );
      tick();

      expect(ngbModal.open).toHaveBeenCalled();
    }));

    it('should set activeExplorationId', () => {
      expect(component.activeExplorationId).toBe('');
      component.onClickReviewableTranslations('explorationId');
      expect(component.activeExplorationId).toBe('explorationId');
    });

    it('should clear activeExplorationId', () => {
      component.onClickReviewableTranslations('explorationId');
      expect(component.activeExplorationId).toBe('explorationId');
      component.onClickBackToReviewableLessons();
      expect(component.activeExplorationId).toBe('');
    });

    describe('loadContributions', () => {
      it('should load reviewable questions', () => {
        component
          .loadContributions(false)
          .then(({opportunitiesDicts, more}) => {
            expect(Object.keys(component.contributions)).toContain(
              'suggestion_1'
            );
            expect(opportunitiesDicts).toEqual([
              {
                id: 'suggestion_1',
                heading: 'Question 1',
                subheading: 'Skill description',
                labelText: 'Awaiting review',
                labelColor: '#eeeeee',
                actionButtonTitle: 'Review',
              },
            ]);
            expect(more).toEqual(false);
          });
      });
      it(
        'should ignore a stale response when the active tab changes ' +
          'while the request is in flight',
        fakeAsync(() => {
          // Set the tab state that the request starts with.
          component.activeTabType = component.TAB_TYPE_REVIEWS;
          component.activeTabSubtype = component.SUGGESTION_TYPE_TRANSLATE;

          const loadPromise = component.loadContributions(false);

          // Simulate the user switching tabs before the response resolves.
          component.activeTabSubtype = component.SUGGESTION_TYPE_QUESTION;

          let result!: GetOpportunitiesResponse;
          loadPromise.then(response => {
            result = response;
          });
          tick();

          // The stale response should be ignored and an empty result returned.
          expect(result.opportunitiesDicts).toEqual([]);
          expect(result.more).toBe(false);
        })
      );

      it('should load translation contributions', () => {
        getUserCreatedTranslationSuggestionsAsyncSpy.and.returnValue(
          Promise.resolve({
            suggestionIdToDetails: {
              suggestion_1: {
                suggestion: {
                  target_type: null,
                  author_name: null,
                  last_updated_msecs: null,
                  suggestion_id: 'suggestion_1',
                  target_id: '1',
                  suggestion_type: 'translate_content',
                  change_cmd: {
                    state_name: null,
                    new_value: null,
                    old_value: null,
                    content_html: 'Translation',
                    translation_html: 'Tradução',
                    skill_id: 'skill_id',
                  },
                  status: 'rejected',
                  entity_content_html: null,
                },
                details: {
                  topic_name: 'topic_name',
                  story_title: 'story_title',
                  chapter_title: 'chapter_title',
                },
              },
            },
            more: false,
          })
        );

        component.switchToTab(
          component.TAB_TYPE_CONTRIBUTIONS,
          'translate_content'
        );

        component
          .loadContributions(false)
          .then(({opportunitiesDicts, more}) => {
            expect(Object.keys(component.contributions)).toContain(
              'suggestion_1'
            );
            expect(opportunitiesDicts).toEqual([
              {
                id: 'suggestion_1',
                heading: 'Tradução',
                subheading: 'topic_name / story_title / chapter_title',
                labelText: 'Obsolete',
                labelColor: '#e76c8c',
                actionButtonTitle: 'View',
                translationWordCount: undefined,
              },
            ]);
            expect(more).toEqual(false);
          });
      });

      it('should show only selected type when switching tabs', fakeAsync(() => {
        const suggestion1: Record<string, ActiveContributionDict> = {
          suggestion_1: {
            suggestion: {
              target_type: 'state',
              author_name: 'rod newt',
              last_updated_msecs: 66778,
              suggestion_id: 'suggestion_1',
              target_id: '1',
              suggestion_type: 'translate_content',
              language_code: 'en',
              change_cmd: {
                cmd: 'add_translation',
                content_id: 'content_id',
                data_format: 'html',
                language_code: 'en',
                state_name: 'state',
                content_html: 'Translation',
                translation_html: 'Tradução',
              },
              status: 'rejected',
              entity_content_html: null,
            },
            details: {
              topic_name: 'topic_name',
              story_title: 'story_title',
              chapter_title: 'chapter_title',
            },
          },
        };
        const reviewableTranslation = Promise.resolve({
          suggestionIdToDetails: suggestion1,
          more: false,
        });
        getReviewableTranslationSuggestionsAsyncSpy.and.returnValue(
          reviewableTranslation
        );

        // Go to the review translations tab, to ensure that
        // getReviewableTranslationSuggestionsAsyncSpy is
        // called by loadContributions.
        component.switchToTab(component.TAB_TYPE_REVIEWS, 'translate_content');

        // Set up contributions with a translation to be reviewed.
        component
          .loadContributions(false)
          .then(({opportunitiesDicts, more}) => {
            expect(Object.keys(component.contributions)).toContain(
              'suggestion_1'
            );
            expect(opportunitiesDicts).toEqual([
              {
                id: 'suggestion_1',
                heading: 'Tradução',
                subheading: 'topic_name / story_title / chapter_title',
                labelText: 'Obsolete',
                labelColor: '#e76c8c',
                actionButtonTitle: 'Review',
                translationWordCount: undefined,
              },
            ]);
            expect(more).toEqual(false);

            // When opening the review modal for translations,
            // only translations should be shown.
            spyOn(component, '_showTranslationSuggestionModal');
            component.onClickViewSuggestion('suggestion_1');
            expect(
              component._showTranslationSuggestionModal
            ).toHaveBeenCalledWith(suggestion1, 'suggestion_1', true);
          });
        // Wait for the first test to complete.
        tick();

        const suggestion2 = {
          target_type: 'state',
          author_name: 'eddie name',
          last_updated_msecs: 345435,
          suggestion_id: 'suggestion_2',
          target_id: '1',
          suggestion_type: 'add_question',
          change_cmd: {
            state_name: 'state',
            new_value: 'new',
            old_value: 'old',
            skill_id: 'skill1',
            content_html: '',
            translation_html: '',
            skill_difficulty: [],
            question_dict: {
              id: '1',
              question_state_data: {
                classifier_model_id: null,
                card_is_checkpoint: false,
                linked_skill_id: null,
                solicit_answer_details: false,
                inapplicable_skill_misconception_ids: [],
                content: {
                  html: 'Question 2',
                  content_id: 'content_2',
                },
                interaction: {
                  answer_groups: [
                    {
                      outcome: {
                        dest: 'outcome 1',
                        dest_if_really_stuck: null,
                        feedback: {
                          content_id: 'content_1',
                          html: '',
                        },
                        labelled_as_correct: true,
                        param_changes: [],
                        refresher_exploration_id: null,
                        missing_prerequisite_skill_id: null,
                      },
                      rule_specs: [],
                      training_data: [],
                      tagged_skill_misconception_id: null,
                    },
                  ],
                  confirmed_unclassified_answers: [],
                  customization_args: {
                    placeholder: {
                      value: {
                        content_id: 'ca_placeholder_0',
                        unicode_str: '',
                      },
                    },
                    rows: {value: 1},
                    catchMisspellings: {
                      value: false,
                    },
                  },
                  default_outcome: {
                    dest: null,
                    dest_if_really_stuck: null,
                    feedback: {
                      html: 'Correct Answer',
                      content_id: 'content_2',
                    },
                    param_changes: [],
                    labelled_as_correct: true,
                    refresher_exploration_id: null,
                    missing_prerequisite_skill_id: null,
                  },
                  hints: [
                    {
                      hint_content: {
                        html: 'Hint 1',
                        content_id: 'content_3',
                      },
                    },
                  ],
                  solution: {
                    correct_answer: 'This is the correct answer',
                    answer_is_exclusive: false,
                    explanation: {
                      html: 'Solution explanation',
                      content_id: 'content_4',
                    },
                  },
                  id: 'TextInput' as const,
                },
                param_changes: [],
                recorded_voiceovers: {
                  voiceovers_mapping: {},
                },
              },
              question_state_data_schema_version: 1,
              language_code: 'en',
              version: 1,
              linked_skill_ids: [],
              inapplicable_skill_misconception_ids: [],
              next_content_id_index: 0,
            },
          },
          status: 'accepted',
          entity_content_html: null,
        };
        getUserCreatedQuestionSuggestionsAsyncSpy.and.returnValue(
          Promise.resolve({
            suggestionIdToDetails: {
              suggestion_2: {
                suggestion: suggestion2,
                details: {
                  skill_id: 'skill_1',
                  skill_description: 'skill_1',
                },
              },
            },
            more: false,
          })
        );

        // Go to the add questions tab, to ensure that
        // getUserCreatedQuestionSuggestionsAsyncSpy is
        // called by loadContributions.
        component.switchToTab(component.TAB_TYPE_CONTRIBUTIONS, 'add_question');

        // Load contributions object with a question. This should also remove
        // any data created in the previous call to loadContributions
        // from the component.contributions object.
        component
          .loadContributions(false)
          .then(({opportunitiesDicts, more}) => {
            expect(Object.keys(component.contributions)).toContain(
              'suggestion_2'
            );
            expect(opportunitiesDicts).toEqual([
              {
                id: 'suggestion_2',
                heading: 'Question 2',
                subheading: 'skill_1',
                labelText: 'Accepted',
                labelColor: '#8ed274',
                actionButtonTitle: 'View',
              },
            ]);
            expect(more).toEqual(false);

            // When opening the contribution modal for questions,
            // only contribution questions should be shown.
            spyOn(component, 'openQuestionSuggestionModal');
            component.onClickViewSuggestion('suggestion_2');

            expect(component.openQuestionSuggestionModal).toHaveBeenCalledWith(
              'suggestion_2',
              suggestion2,
              false
            );
          });
      }));

      it('should return empty list if tab is not initialized', () => {
        component.activeTabType = '';
        component
          .loadContributions(false)
          .then(({opportunitiesDicts, more}) => {
            expect(opportunitiesDicts).toEqual([]);
            expect(more).toEqual(false);
          });
      });

      it('should return empty list if suggestion type is not initialized', () => {
        component.activeTabType = '';
        component
          .loadContributions(false)
          .then(({opportunitiesDicts, more}) => {
            expect(opportunitiesDicts).toEqual([]);
            expect(more).toEqual(false);
          });
      });

      it(
        'should return an empty list when the user is not authorized ' +
          'to make suggestions',
        fakeAsync(() => {
          getUserCreatedTranslationSuggestionsAsyncSpy.and.returnValue(
            Promise.reject({status: 401})
          );

          component.switchToTab(
            component.TAB_TYPE_CONTRIBUTIONS,
            'translate_content'
          );

          let response = null;
          component
            .loadContributions(false)
            .then(({opportunitiesDicts, more}) => {
              response = {opportunitiesDicts, more};
            });
          tick();

          expect(response).toEqual({opportunitiesDicts: [], more: false});
        })
      );

      it(
        'should rethrow the error when the request fails for a reason ' +
          'other than authorization',
        fakeAsync(() => {
          getUserCreatedTranslationSuggestionsAsyncSpy.and.returnValue(
            Promise.reject({status: 500})
          );

          component.switchToTab(
            component.TAB_TYPE_CONTRIBUTIONS,
            'translate_content'
          );

          let rejectionStatus = null;
          component.loadContributions(false).then(
            () => {},
            error => {
              rejectionStatus = error.status;
            }
          );
          tick();

          expect(rejectionStatus).toEqual(500);
        })
      );

      it('should not overwrite previously fetched data', fakeAsync(() => {
        const mockSuggestions: Record<
          string,
          {suggestion: Suggestion; details: ContributionDetails}
        > = {};
        const totalOpportunitiesToBeFetched =
          AppConstants.OPPORTUNITIES_PAGE_SIZE + 2;
        for (let i = 1; i <= totalOpportunitiesToBeFetched; i++) {
          mockSuggestions[`suggestion_${i}`] = {
            suggestion: {
              change_cmd: {
                skill_id: 'string',
                content_html: 'string',
                translation_html: 'html',
                question_dict: {
                  id: 'question_1',
                  question_state_data_schema_version: 0,
                  question_state_data: {
                    classifier_model_id: null,
                    card_is_checkpoint: false,
                    linked_skill_id: null,
                    inapplicable_skill_misconception_ids: null,
                    content: {
                      html: 'html',
                      content_id: 'content_1',
                    },
                    interaction: {
                      answer_groups: [],
                      confirmed_unclassified_answers: [],
                      customization_args: {},
                      default_outcome: {
                        dest: null,
                        dest_if_really_stuck: null,
                        feedback: {html: '', content_id: ''},
                        labelled_as_correct: false,
                        param_changes: [],
                        refresher_exploration_id: null,
                        missing_prerequisite_skill_id: null,
                      },
                      hints: [],
                      solution: null,
                      id: 'TextInput' as const,
                    },
                    param_changes: [],
                    solicit_answer_details: false,
                  },
                  language_code: 'en',
                  version: 1,
                  linked_skill_ids: [],
                  next_content_id_index: 1,
                  inapplicable_skill_misconception_ids: [],
                },
                skill_difficulty: ['Medium'],
              },
              target_id: 'string;,',
              suggestion_id: 'suggestion_id',
              author_name: 'string;',
              status: 'review',
              suggestion_type: 'string',
              entity_content_html: 'html',
            },
            details: {
              skill_description: 'skill_description',
              topic_name: 'topic_name',
              story_title: 'story_title',
              chapter_title: 'chapter_title',
              skill_rubrics: [],
            },
          };
        }

        getReviewableQuestionSuggestionsAsyncSpy.and.returnValues(
          Promise.resolve({
            suggestionIdToDetails: Object.fromEntries(
              Object.entries(mockSuggestions).slice(
                0,
                AppConstants.OPPORTUNITIES_PAGE_SIZE
              ) // First AppConstants.OPPORTUNITIES_PAGE_SIZE suggestions.
            ),
            more: true,
          }),
          Promise.resolve({
            suggestionIdToDetails: Object.fromEntries(
              Object.entries(mockSuggestions).slice(
                AppConstants.OPPORTUNITIES_PAGE_SIZE,
                totalOpportunitiesToBeFetched
              ) // Remaining suggestions.
            ),
            more: false,
          })
        );

        component.switchToTab(component.TAB_TYPE_REVIEWS, 'add_question');

        // First call to loadContributions, should get AppConstants.OPPORTUNITIES_PAGE_SIZE questions and "more" flag true.
        component.loadContributions(true).then(({opportunitiesDicts, more}) => {
          const availableQuestionSuggestions = Object.keys(
            component.contributions
          ).length;
          const expectedQuestionSuggestions =
            AppConstants.OPPORTUNITIES_PAGE_SIZE;
          const fetchedQuestionSuggestions = opportunitiesDicts.length;
          expect(availableQuestionSuggestions).toBe(
            expectedQuestionSuggestions
          );
          expect(fetchedQuestionSuggestions).toBe(expectedQuestionSuggestions);
          expect(more).toBe(true);

          component
            .loadContributions(false)
            .then(({opportunitiesDicts, more}) => {
              const updatedAvailableQuestionSuggestions = Object.keys(
                component.contributions
              ).length;
              const newlyFetchedQuestionSuggestions = opportunitiesDicts.length;
              expect(updatedAvailableQuestionSuggestions).toBe(
                totalOpportunitiesToBeFetched
              );
              expect(newlyFetchedQuestionSuggestions).toBe(
                totalOpportunitiesToBeFetched - availableQuestionSuggestions
              );
              expect(more).toBe(false);
            });
        });
      }));
    });

    it('should load reviewable translation opportunities correctly', fakeAsync(() => {
      component.languageCode = 'en';
      let response: GetOpportunitiesResponse | null = null;
      component.loadReviewableTranslationOpportunities().then(result => {
        response = result;
      });
      flushMicrotasks();
      const responseOpt = response as unknown as GetOpportunitiesResponse;
      expect(responseOpt.opportunitiesDicts).toEqual([
        {
          id: '1',
          heading: 'Chapter 1',
          subheading: 'Topic 1 - Story 1',
          labelText: '',
          labelColor: '',
          actionButtonTitle: 'Translations',
          isPinned: false,
          topicId: 'topic_id_1',
          topicName: 'Topic 1',
          totalCount: 1,
          translationsCount: 2,
          inReviewCount: 2,
          progressPercentage: '200.00',
          // These opportunities come from V1 dicts, which carry no entity
          // type, so they are treated as explorations.
          entityType: AppConstants.ENTITY_TYPE.EXPLORATION,
        } as unknown as Opportunity,
        {
          id: '2',
          heading: 'Chapter 2',
          subheading: 'Topic 2 - Story 2',
          labelText: '',
          labelColor: '',
          actionButtonTitle: 'Translations',
          isPinned: false,
          topicId: 'topic_id_2',
          topicName: 'Topic 2',
          totalCount: 2,
          translationsCount: 4,
          inReviewCount: 4,
          progressPercentage: '200.00',
          entityType: AppConstants.ENTITY_TYPE.EXPLORATION,
        } as unknown as Opportunity,
      ]);
      expect(responseOpt.more).toEqual(false);
    }));

    it('should fetch suggestions using the entity type of the opened opportunity', fakeAsync(() => {
      const getReviewableSuggestionsSpy =
        getReviewableTranslationSuggestionsAsyncSpy.and.returnValue(
          Promise.resolve({suggestionIdToDetails: {}, more: false})
        );
      component.switchToTab(component.TAB_TYPE_REVIEWS, 'translate_content');
      getReviewableSuggestionsSpy.calls.reset();
      // The dashboard filter is on "All", which mixes entity types in one
      // list, so the opened opportunity has to supply its own entity type.
      component.activeEntityType =
        ContributorDashboardConstants.ENTITY_TYPE_SENTINEL_ALL;
      component.opportunities = [
        {
          id: 'skill_1',
          entityType: AppConstants.ENTITY_TYPE.SKILL,
        },
      ] as unknown as ExplorationOpportunitySummary[];
      component.onClickReviewableTranslations('skill_1');

      component.loadContributions(true);
      flushMicrotasks();

      expect(component.activeExplorationId).toBe('skill_1');
      expect(getReviewableSuggestionsSpy).toHaveBeenCalledWith(
        true,
        component.reviewableTranslationsSortKey,
        'skill_1',
        AppConstants.ENTITY_TYPE.SKILL
      );
    }));

    it('should fall back to the selected filter when no opportunity is open', fakeAsync(() => {
      const getReviewableSuggestionsSpy =
        getReviewableTranslationSuggestionsAsyncSpy.and.returnValue(
          Promise.resolve({suggestionIdToDetails: {}, more: false})
        );
      component.switchToTab(component.TAB_TYPE_REVIEWS, 'translate_content');
      getReviewableSuggestionsSpy.calls.reset();
      component.activeEntityType = AppConstants.ENTITY_TYPE.SKILL;
      component.activeExplorationId = null as unknown as string;

      component.loadContributions(true);
      flushMicrotasks();

      expect(getReviewableSuggestionsSpy).toHaveBeenCalledWith(
        true,
        component.reviewableTranslationsSortKey,
        null,
        AppConstants.ENTITY_TYPE.SKILL
      );
    }));

    it('should open a snackbar if a pinned opportunity already exists', () => {
      const openSnackbarSpy = spyOn(component, 'openSnackbarWithAction');

      const dict = {
        topic_id: 'topic_id_1',
        exploration_id: '1',
      };
      component.opportunities = [
        new ExplorationOpportunitySummary(
          '1',
          'topic_id_1',
          'Topic 1',
          'Story 1',
          'heading',
          10,
          {},
          {},
          'en',
          true,
          0
        ),
        new ExplorationOpportunitySummary(
          '2',
          'topic_id_1',
          'Topic 1',
          'Story 1',
          'heading',
          10,
          {},
          {},
          'en',
          false,
          0
        ),
        new ExplorationOpportunitySummary(
          '3',
          'topic_id_1',
          'Topic 1',
          'Story 1',
          'heading',
          10,
          {},
          {},
          'en',
          false,
          0
        ),
      ];
      component.languageCode = 'en';

      component.pinReviewableTranslationOpportunity(dict);

      expect(openSnackbarSpy).toHaveBeenCalledWith(
        'topic_id_1',
        '1',
        'A pinned opportunity already exists for this topic and language.',
        'Pin Anyway'
      );
    });

    it(
      'should call pinReviewableTranslationOpportunityAsync if no pinned' +
        ' opportunity exists',
      fakeAsync(() => {
        const pinReviewableTranslationOpportunityAsyncSpy = spyOn(
          contributionOpportunitiesService,
          'pinReviewableTranslationOpportunityAsync'
        ).and.returnValue(Promise.resolve());

        const dict = {
          topic_id: 'topic_id_3',
          exploration_id: '8',
        };
        component.opportunities = [
          new ExplorationOpportunitySummary(
            '1',
            'topic_id_1',
            'Topic 1',
            'Story 1',
            'heading',
            10,
            {},
            {},
            'en',
            true,
            0
          ),
          new ExplorationOpportunitySummary(
            '2',
            'topic_id_1',
            'Topic 1',
            'Story 1',
            'heading',
            10,
            {},
            {},
            'en',
            false,
            0
          ),
          new ExplorationOpportunitySummary(
            '3',
            'topic_id_1',
            'Topic 1',
            'Story 1',
            'heading',
            10,
            {},
            {},
            'en',
            false,
            0
          ),
        ];
        component.languageCode = 'en';

        component.pinReviewableTranslationOpportunity(dict);
        tick();

        expect(
          pinReviewableTranslationOpportunityAsyncSpy
        ).toHaveBeenCalledWith('topic_id_3', component.languageCode, '8');
      })
    );

    it('should call unpinReviewableTranslationOpportunityAsync', fakeAsync(() => {
      const unpinReviewableTranslationOpportunityAsyncSpy = spyOn(
        contributionOpportunitiesService,
        'unpinReviewableTranslationOpportunityAsync'
      ).and.returnValue(Promise.resolve());

      component.languageCode = 'en';

      component.unpinReviewableTranslationOpportunity({
        topic_id: 'dummy_topic_id_1',
        exploration_id: '1',
      });
      tick();

      expect(
        unpinReviewableTranslationOpportunityAsyncSpy
      ).toHaveBeenCalledWith('dummy_topic_id_1', component.languageCode, '1');
    }));

    it('should open snackbar and handle action', fakeAsync(() => {
      const mockSnackBarRef = jasmine.createSpyObj<
        MatSnackBarRef<TextOnlySnackBar>
      >('MatSnackBarRef', ['dismiss', 'onAction']);
      spyOn(snackBar, 'open').and.callFake(
        (
          message: string,
          actionText: string,
          config: {duration?: number; verticalPosition?: string} | undefined
        ) => {
          const data = TestBed.inject(MAT_SNACK_BAR_DATA);
          data.onAction = of(null);
          mockSnackBarRef.onAction.and.returnValue(data.onAction);
          return mockSnackBarRef;
        }
      );
      const pinSpy = spyOn(
        contributionOpportunitiesService,
        'pinReviewableTranslationOpportunityAsync'
      ).and.returnValue(Promise.resolve());
      component.languageCode = 'en';

      component.openSnackbarWithAction(
        'testTopicId',
        'testExploration',
        'Test message',
        'Action text'
      );

      tick();
      fixture.detectChanges();
      tick();

      expect(pinSpy).toHaveBeenCalledWith(
        'testTopicId',
        'en',
        'testExploration'
      );
    }));

    // TODO(#9749): Rename and actually assert on something. This test currently
    // only exists to satisfy code coverage.
    it('should cover other code too', fakeAsync(() => {
      jasmine
        .createSpy('userReviewableSuggestionTypes.length')
        .and.returnValue(0);
      component.SUGGESTION_TYPE_TRANSLATE = '';
      component.SUGGESTION_TYPE_QUESTION = '';
      getUserContributionRightsDataAsyncSpy.and.returnValue(
        Promise.resolve({
          can_review_translation_for_language_codes: ['something', 'cool'],
          can_review_questions: false,
          can_review_voiceover_for_language_codes: ['something', 'cool'],
          can_suggest_questions: true,
        })
      );

      tick();
      component.ngOnInit();
      tick();

      expect(getUserContributionRightsDataAsyncSpy).toHaveBeenCalled();
    }));

    // TODO(#9749): Rename and actually assert on something. This test currently
    // only exists to satisfy code coverage.
    it('should cover other code too', fakeAsync(() => {
      jasmine
        .createSpy('userReviewableSuggestionTypes.length')
        .and.returnValue(0);
      component.SUGGESTION_TYPE_TRANSLATE = '';
      component.SUGGESTION_TYPE_QUESTION = '';
      getUserContributionRightsDataAsyncSpy.and.returnValue(
        Promise.resolve({
          can_review_translation_for_language_codes: [],
          can_review_questions: false,
          can_review_voiceover_for_language_codes: ['something', 'cool'],
          can_suggest_questions: true,
        })
      );

      tick();
      component.ngOnInit();
      tick();

      expect(getUserContributionRightsDataAsyncSpy).toHaveBeenCalled();
    }));

    // TODO(#9749): Split into multiple tests. Currently, this test only exists
    // to satisfy code coverage for ngOnInit() and
    // tabNameToOpportunityFetchFunction.
    it('should completely test onInIt', fakeAsync(() => {
      jasmine
        .createSpy('userReviewableSuggestionTypes.length')
        .and.returnValue(0);
      component.SUGGESTION_TYPE_TRANSLATE = '';
      component.SUGGESTION_TYPE_QUESTION = '';
      getUserContributionRightsDataAsyncSpy.and.returnValue(
        Promise.resolve({
          can_review_translation_for_language_codes: [],
          can_review_questions: false,
          can_review_voiceover_for_language_codes: ['something', 'cool'],
          can_suggest_questions: false,
        })
      );

      tick();
      component.ngOnInit();
      tick();

      component.tabNameToOpportunityFetchFunction[
        component.SUGGESTION_TYPE_QUESTION
      ][component.TAB_TYPE_CONTRIBUTIONS]();

      component.tabNameToOpportunityFetchFunction[
        component.SUGGESTION_TYPE_TRANSLATE
      ][component.TAB_TYPE_REVIEWS]();

      expect(
        contributionAndReviewService.getUserCreatedQuestionSuggestionsAsync
      ).toHaveBeenCalled();
      expect(
        contributionAndReviewService.getReviewableTranslationSuggestionsAsync
      ).toHaveBeenCalled();
    }));

    it('should load opportunities correctly', () => {
      component.loadOpportunities().then(({opportunitiesDicts, more}) => {
        expect(Object.keys(component.contributions)).toContain('suggestion_1');
        expect(opportunitiesDicts).toEqual([
          {
            id: 'suggestion_1',
            heading: 'Question 1',
            subheading: 'Skill description',
            labelText: 'Awaiting review',
            labelColor: '#eeeeee',
            actionButtonTitle: 'Review',
          },
        ]);
        expect(more).toEqual(false);
      });

      // Repeated calls should return the same results.
      component.loadOpportunities().then(({opportunitiesDicts, more}) => {
        expect(Object.keys(component.contributions)).toContain('suggestion_1');
        expect(opportunitiesDicts).toEqual([
          {
            id: 'suggestion_1',
            heading: 'Question 1',
            subheading: 'Skill description',
            labelText: 'Awaiting review',
            labelColor: '#eeeeee',
            actionButtonTitle: 'Review',
          },
        ]);
        expect(more).toEqual(false);
      });
    });

    it('should load more opportunities correctly', () => {
      spyOn(translationTopicService, 'getActiveTopicId').and.returnValue(
        'activeTopicId'
      );
      component.loadMoreOpportunities().then(({opportunitiesDicts, more}) => {
        expect(Object.keys(component.contributions)).toContain('suggestion_1');
        expect(opportunitiesDicts).toEqual([
          {
            id: 'suggestion_1',
            heading: 'Question 1',
            subheading: 'Skill description',
            labelText: 'Awaiting review',
            labelColor: '#eeeeee',
            actionButtonTitle: 'Review',
          },
        ]);
        expect(more).toEqual(false);
      });
      expect(getReviewableQuestionSuggestionsAsyncSpy).toHaveBeenCalledWith(
        false,
        'Date',
        'activeTopicId'
      );

      getReviewableQuestionSuggestionsAsyncSpy.and.returnValue(
        Promise.resolve({})
      );

      // Subsequent calls should return the next batch of results.
      component.loadMoreOpportunities().then(({opportunitiesDicts, more}) => {
        expect(Object.keys(component.contributions).length).toBe(0);
        expect(more).toEqual(false);
      });
    });

    // TODO(#9749): Actually check that returned subeadings are null when
    // suggestion details are null. Currently, this test does not assert on
    // anything and is only here to satisfy code coverage.
    it('should set getQuestionContributionsSummary summary', () => {
      let suggestion = {
        key: {
          suggestion: {
            change_cmd: {
              skill_id: 'string',
              content_html: 'string',
              translation_html: 'html',
              question_dict: {
                question_state_data: {
                  content: {
                    content_id: 'content_1',
                    html: 'html',
                  },
                },
              },
              skill_difficulty: null,
            },
            target_id: 'string;,',
            suggestion_id: 'suggestion_id',
            author_name: 'string;',
            status: 'review',
            suggestion_type: 'string',
          } as unknown as Suggestion,
          details: null,
        },
      };

      spyOn(formatRtePreviewPipe, 'transform').and.returnValue('heading');
      component.getQuestionContributionsSummary(
        suggestion as unknown as Record<string, SuggestionDetails>
      );
      component.getTranslationContributionsSummary(
        suggestion as unknown as Record<string, SuggestionDetails>
      );
    });

    it(
      'should open show translation suggestion modal when clicking on' +
        ' suggestion',
      () => {
        contributionOpportunitiesService.reloadOpportunitiesEventEmitter.subscribe(
          () => {
            component.loadContributions(false).then(() => {
              spyOn(ngbModal, 'open').and.callThrough();
              component.onClickViewSuggestion('suggestion_1');

              expect(ngbModal.open).toHaveBeenCalled();
            });
          }
        );

        component.switchToTab(
          component.TAB_TYPE_CONTRIBUTIONS,
          'translate_content'
        );
      }
    );

    describe('when navigating to review tab', () => {
      it('should get in-review translation suggestions', fakeAsync(() => {
        spyOn(formatRtePreviewPipe, 'transform').and.returnValue(
          'Traducáú &amp;'
        );
        spyOn(htmlEscaperService, 'escapedStrToUnescapedStr').and.returnValue(
          'Traducáú &'
        );
        let suggestionIdToSuggestions = {
          suggestion: {
            suggestion: {
              author_name: 'a',
              target_id: '1',
              suggestion_id: 'id',
              suggestion_type: 'translate_content',
              status: 'review',
              change_cmd: {
                content_html: ['<p>This is test para</p>'],
                translation_html: '<p>Traducáú &amp;</p>',
              },
            } as Suggestion,
            details: {
              skill_description: 'skill_description',
              topic_name: 'topic_name',
              story_title: 'story_title',
              chapter_title: 'chapter_title',
            } as ContributionDetails,
          },
        } as Record<string, SuggestionDetails>;

        component.activeTabType = component.TAB_TYPE_REVIEWS;
        component.activeTabSubtype = component.SUGGESTION_TYPE_TRANSLATE;
        component.activeExplorationId = 'id';
        tick();

        expect(
          component.getTranslationContributionsSummary(
            suggestionIdToSuggestions
          )
        ).toEqual([
          {
            id: 'id',
            heading: 'Traducáú &',
            subheading: 'topic_name / story_title / chapter_title',
            labelText: 'Awaiting review',
            labelColor: '#eeeeee',
            actionButtonTitle: 'Review',
            translationWordCount: 4,
          },
        ]);
      }));

      it(
        'should get in-review translation suggestions with' +
          'correct translation word count',
        fakeAsync(() => {
          spyOn(formatRtePreviewPipe, 'transform').and.returnValue(
            'Traducáú &amp;'
          );
          spyOn(htmlEscaperService, 'escapedStrToUnescapedStr').and.returnValue(
            'Traducáú &'
          );
          let suggestionIdToSuggestions = {
            suggestion: {
              suggestion: {
                author_name: 'a',
                target_id: '1',
                suggestion_id: 'id',
                suggestion_type: 'translate_content',
                status: 'review',
                change_cmd: {
                  content_html: '<p>This is test para</p>',
                  translation_html: '<p>Traducáú &amp;</p>',
                },
              } as Suggestion,
              details: {
                skill_description: 'skill_description',
                topic_name: 'topic_name',
                story_title: 'story_title',
                chapter_title: 'chapter_title',
              } as ContributionDetails,
            },
          } as Record<string, SuggestionDetails>;

          component.activeTabType = component.TAB_TYPE_REVIEWS;
          component.activeTabSubtype = component.SUGGESTION_TYPE_TRANSLATE;
          component.activeExplorationId = 'id';
          tick();

          expect(
            component.getTranslationContributionsSummary(
              suggestionIdToSuggestions
            )
          ).toEqual([
            {
              id: 'id',
              heading: 'Traducáú &',
              subheading: 'topic_name / story_title / chapter_title',
              labelText: 'Awaiting review',
              labelColor: '#eeeeee',
              actionButtonTitle: 'Review',
              translationWordCount: 4,
            },
          ]);

          suggestionIdToSuggestions = {
            suggestion: {
              suggestion: {
                author_name: 'a',
                target_id: '1',
                suggestion_id: 'id',
                suggestion_type: 'translate_content',
                status: 'review',
                change_cmd: {
                  content_html: [
                    '<p>This is test para</p>',
                    '<p>This is test para 2</p>',
                    '<p>Test para 3</p>',
                  ],
                  translation_html: '<p>Traducáú &amp;</p>',
                },
              } as Suggestion,
              details: {
                skill_description: 'skill_description',
                topic_name: 'topic_name',
                story_title: 'story_title',
                chapter_title: 'chapter_title',
              } as ContributionDetails,
            },
          } as Record<string, SuggestionDetails>;

          expect(
            component.getTranslationContributionsSummary(
              suggestionIdToSuggestions
            )
          ).toEqual([
            {
              id: 'id',
              heading: 'Traducáú &',
              subheading: 'topic_name / story_title / chapter_title',
              labelText: 'Awaiting review',
              labelColor: '#eeeeee',
              actionButtonTitle: 'Review',
              translationWordCount: 12,
            },
          ]);

          suggestionIdToSuggestions = {
            suggestion: {
              suggestion: {
                author_name: 'a',
                target_id: '1',
                suggestion_id: 'id',
                suggestion_type: 'translate_content',
                status: 'review',
                change_cmd: {
                  content_html: 1 as unknown,
                  translation_html: '<p>Traducáú &amp;</p>',
                },
              } as Suggestion,
              details: {
                skill_description: 'skill_description',
                topic_name: 'topic_name',
                story_title: 'story_title',
                chapter_title: 'chapter_title',
              } as ContributionDetails,
            },
          } as Record<string, SuggestionDetails>;

          expect(() => {
            component.getTranslationContributionsSummary(
              suggestionIdToSuggestions
            );
          }).toThrowError(
            'Invalid input: contentHtml must be a string or an array of ' +
              'strings.'
          );
        })
      );

      it('should get in-review question suggestions', fakeAsync(() => {
        spyOn(formatRtePreviewPipe, 'transform').and.returnValue('heading');
        let suggestionIdToSuggestions = {
          suggestion: {
            suggestion: {
              suggestion_type: null,
              target_id: null,
              suggestion_id: 'id',
              status: 'review',
              change_cmd: {
                question_dict: {
                  question_state_data: {
                    content: {
                      html: 'html',
                    },
                  },
                },
              },
            } as unknown as Suggestion,
            details: {
              skill_description: 'skill_description',
              topic_name: 'topic_name',
              story_title: 'story_title',
              chapter_title: 'chapter_title',
            } as ContributionDetails,
          },
        };

        component.activeTabType = component.TAB_TYPE_REVIEWS;
        tick();

        expect(
          component.getQuestionContributionsSummary(
            suggestionIdToSuggestions as Record<string, SuggestionDetails>
          )
        ).toEqual([
          {
            id: 'id',
            heading: 'heading',
            subheading: 'skill_description',
            labelText: 'Awaiting review',
            labelColor: '#eeeeee',
            actionButtonTitle: 'Review',
          },
        ]);
      }));
    });

    it('should resolve suggestion when closing show suggestion modal', () => {
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter.subscribe(
        () => {
          component.loadContributions(false).then(() => {
            spyOn(ngbModal, 'open').and.returnValue({
              result: Promise.resolve({
                action: 'add',
                reviewMessage: 'Review message',
                skillDifficulty: 'Easy',
              }),
            } as NgbModalRef);
            component.onClickViewSuggestion('suggestion_1');

            expect(ngbModal.open).toHaveBeenCalled();
          });
        }
      );
      component.switchToTab(
        component.TAB_TYPE_CONTRIBUTIONS,
        'translate_content'
      );
    });

    it('should not resolve suggestion when dismissing show suggestion modal', () => {
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter.subscribe(
        () => {
          component.loadContributions(false).then(() => {
            spyOn(ngbModal, 'open').and.returnValue({
              result: Promise.reject(),
            } as NgbModalRef);
            component.onClickViewSuggestion('suggestion_1');

            expect(ngbModal.open).toHaveBeenCalled();
          });
        }
      );
      component.switchToTab(
        component.TAB_TYPE_CONTRIBUTIONS,
        'translate_content'
      );
    });
    it('should update topicReady when active topic changes', fakeAsync(() => {
      const getActiveTopicIdSpy = spyOn(
        translationTopicService,
        'getActiveTopicId'
      );

      getActiveTopicIdSpy.and.returnValue(null);
      mockActiveTopicEventEmitter.emit();
      tick();

      expect(component.topicReady).toBe(false);

      getActiveTopicIdSpy.and.returnValue('math_topic_id');
      mockActiveTopicEventEmitter.emit();
      tick();

      expect(component.topicReady).toBe(true);
    }));
  });

  describe(
    'when user is allowed to review questions and ' + 'skill details are empty',
    () => {
      it(
        'should open suggestion modal when user clicks on ' + 'view suggestion',
        () => {
          contributionOpportunitiesService.reloadOpportunitiesEventEmitter.subscribe(
            () => {
              component.loadContributions(false).then(() => {
                spyOn(ngbModal, 'open').and.returnValue({
                  result: Promise.reject(),
                } as NgbModalRef);
                component.onClickViewSuggestion('suggestion_1');

                expect(ngbModal.open).toHaveBeenCalled();
              });
            }
          );
          component.switchToTab(
            component.TAB_TYPE_CONTRIBUTIONS,
            'translate_content'
          );
        }
      );
    }
  );

  // TODO(#9749): Refactor describe block, since the user *is* allowed to
  // review questions here.
  describe('when user is not allowed to review questions', () => {
    it(
      'should initialize component properties after component is' +
        ' initialized',
      () => {
        expect(component.activeTabType).toBe('reviews');
        expect(component.activeTabSubtype).toBe('add_question');
        expect(component.activeDropdownTabChoice).toBe('Review Questions');
        expect(component.userIsLoggedIn).toBe(true);
        expect(component.userDetailsLoading).toBe(false);
        expect(component.reviewTabs.length).toEqual(2);
      }
    );

    it(
      'should open show view question modal when clicking on' +
        ' question suggestion',
      () => {
        spyOn(ngbModal, 'open').and.callThrough();
        component.switchToTab(component.TAB_TYPE_REVIEWS, 'add_question');
        component.loadContributions(false).then(() => {
          component.onClickViewSuggestion('suggestion_1');

          expect(ngbModal.open).toHaveBeenCalled();
        });
      }
    );

    it(
      'should resolve suggestion to skill when closing show question' +
        ' suggestion modal',
      () => {
        spyOn(ngbModal, 'open').and.returnValue({
          result: Promise.resolve({}),
        } as NgbModalRef);

        component.switchToTab(component.TAB_TYPE_REVIEWS, 'add_question');
        component.loadContributions(false).then(() => {
          expect(Object.keys(component.contributions).length).toBe(1);
          component.onClickViewSuggestion('suggestion_1');
          flush();

          expect(ngbModal.open).toHaveBeenCalled();
        });
      }
    );

    it(
      'should not resolve suggestion to skill when dismissing show question' +
        ' suggestion modal',
      () => {
        component.switchToTab(component.TAB_TYPE_REVIEWS, 'add_question');
        spyOn(contributionAndReviewService, 'reviewQuestionSuggestion');
        spyOn(ngbModal, 'open').and.returnValue({
          result: Promise.reject({}),
        } as NgbModalRef);

        component.loadContributions(false).then(() => {
          component.onClickViewSuggestion('suggestion_1');

          expect(ngbModal.open).toHaveBeenCalled();
        });
      }
    );

    it('should return correctly check the active tab', () => {
      component.contributionTabs = [
        {
          tabType: 'contributions',
          tabSubType: 'translate_content',
          text: 'Questions',
          enabled: false,
        },
        {
          tabType: 'contributions',
          tabSubType: 'add_question',
          text: 'Translations',
          enabled: true,
        },
      ];
      component.reviewTabs = [
        {
          tabType: 'reviews',
          tabSubType: 'add_question',
          text: 'Review Questions',
          enabled: false,
        },
        {
          tabType: 'reviews',
          tabSubType: 'translate_content',
          text: 'Review Translations',
          enabled: false,
        },
      ];

      component.switchToTab('reviews', 'translate_content');
      component.isActiveTab('reviews', 'translate_content');

      component.switchToTab('contributions', 'add_question');
      component.isActiveTab('contributions', 'add_question');
    });

    it('should toggle dropdown when it is clicked', () => {
      component.dropdownShown = false;

      component.toggleDropdown();
      expect(component.dropdownShown).toBe(true);

      component.toggleDropdown();
      expect(component.dropdownShown).toBe(false);
    });

    it('should set active dropdown choice correctly', () => {
      component.contributionTabs = [
        {
          tabType: 'contributions',
          tabSubType: 'translate_content',
          text: 'Translations',
          enabled: false,
        },
        {
          tabType: 'contributions',
          tabSubType: 'add_question',
          text: 'Questions',
          enabled: true,
        },
      ];
      component.accomplishmentsTabs = [
        {
          tabSubType: 'stats',
          tabType: 'accomplishments',
          text: 'Contribution Stats',
          enabled: true,
        },
        {
          tabSubType: 'badges',
          tabType: 'accomplishments',
          text: 'Badges',
          enabled: true,
        },
      ];
      component.reviewTabs = [
        {
          tabType: 'reviews',
          tabSubType: 'add_question',
          text: 'Review Questions',
          enabled: false,
        },
        {
          tabType: 'reviews',
          tabSubType: 'translate_content',
          text: 'Review Translations',
          enabled: false,
        },
      ];

      expect(
        component.getActiveDropdownTabText('reviews', 'add_question')
      ).toBe('Review Questions');
      expect(
        component.getActiveDropdownTabText('reviews', 'translate_content')
      ).toBe('Review Translations');

      expect(
        component.getActiveDropdownTabText('contributions', 'add_question')
      ).toBe('Questions');
      expect(
        component.getActiveDropdownTabText('contributions', 'translate_content')
      ).toBe('Translations');

      expect(
        component.getActiveDropdownTabText('accomplishments', 'stats')
      ).toBe('Contribution Stats');
      expect(
        component.getActiveDropdownTabText('accomplishments', 'badges')
      ).toBe('Badges');
    });

    it('should throw an error when invalid tab names given', () => {
      component.contributionTabs = [
        {
          tabType: 'contributions',
          tabSubType: 'translate_content',
          text: 'Translations',
          enabled: false,
        },
        {
          tabType: 'contributions',
          tabSubType: 'add_question',
          text: 'Questions',
          enabled: true,
        },
      ];
      component.accomplishmentsTabs = [
        {
          tabSubType: 'stats',
          tabType: 'accomplishments',
          text: 'Contribution Stats',
          enabled: true,
        },
        {
          tabSubType: 'badges',
          tabType: 'accomplishments',
          text: 'Badges',
          enabled: true,
        },
      ];
      component.reviewTabs = [
        {
          tabType: 'reviews',
          tabSubType: 'add_question',
          text: 'Review Questions',
          enabled: false,
        },
        {
          tabType: 'reviews',
          tabSubType: 'translate_content',
          text: 'Review Translations',
          enabled: false,
        },
      ];

      expect(() => {
        component.getActiveDropdownTabText('xxx', 'xxx');
        tick();
      }).toThrowError();
    });

    it('should close dropdown when a click is made outside', () => {
      const element = document.createElement('div');
      const clickEvent = {
        target: document.createElement('div'),
      };
      const querySelectorSpy = spyOn(document, 'querySelector').and.returnValue(
        null
      );
      const elementContainsSpy = spyOn(element, 'contains').and.returnValue(
        true
      );
      component.dropdownShown = true;

      component.closeDropdownWhenClickedOutside({target: document.body});
      expect(querySelectorSpy).toHaveBeenCalled();
      expect(elementContainsSpy).not.toHaveBeenCalled();
      expect(component.dropdownShown).toBe(true);

      querySelectorSpy.and.returnValue(element);

      component.closeDropdownWhenClickedOutside(clickEvent);
      expect(querySelectorSpy).toHaveBeenCalled();
      expect(elementContainsSpy).toHaveBeenCalled();
      expect(component.dropdownShown).toBe(true);

      elementContainsSpy.and.returnValue(false);

      component.closeDropdownWhenClickedOutside(clickEvent);
      expect(component.dropdownShown).toBe(false);
    });

    it('should return back when user click is made outside', () => {
      const clickEvent = {
        target: document.createElement('div'),
      };
      spyOn(document, 'querySelector').and.returnValue(null);

      component.closeDropdownWhenClickedOutside(clickEvent);
      expect(document.querySelector).toHaveBeenCalled();
    });
  });

  describe('when user is allowed to review translations', () => {
    it('should handle queued suggestions correctly when a new suggestion is emitted', fakeAsync(() => {
      let eventEmitter = new EventEmitter();
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: {
          authorName: undefined,
          contentHtml: undefined,
          reviewable: true,
          suggestionIdToContribution: {},
          initialSuggestionId: 'suggestion_1',
          subheading: 'Sub heading',
          editSuggestionEmitter: eventEmitter,
          queuedSuggestionSummaryEmit: eventEmitter,
          queuedSuggestionEmit: eventEmitter,
        },
        result: Promise.resolve(['id1', 'id2']),
      } as NgbModalRef);

      const removeSpy = spyOn(
        contributionOpportunitiesService.removeOpportunitiesEventEmitter,
        'emit'
      ).and.returnValue(null);
      const commitTimeoutSpy = spyOn(component, 'startCommitTimeout');
      const undoSnackbarSpy = spyOn(component, 'showUndoSnackbar');

      component.contributions = {
        suggestion_1: {
          suggestion: {
            suggestion_id: 'suggestion_1',
            target_id: '1',
            suggestion_type: 'translate_content',
            change_cmd: {
              skill_id: 'skill_1',
              content_html: 'Translation',
              translation_html: 'Tradução',
              question_dict: {} as QuestionBackendDict,
              skill_difficulty: [],
            },
            status: 'review',
            author_name: 'author',
            entity_content_html: null,
          },
          details: {
            skill_description: 'skill_description',
            skill_rubrics: [],
            chapter_title: 'skill_1',
            story_title: 'skill_1',
            topic_name: 'skill_1',
          },
        },
      };

      component.queuedSuggestionSummary = {
        target_id: 'id_1',
        target_type: AppConstants.ENTITY_TYPE.EXPLORATION,
        suggestion_id: 'suggestion_1',
        action_status: 'accepted',
        reviewer_message: 'test',
      };

      // Simulate opening the modal and the user actions.
      component.onClickViewSuggestion('suggestion_1');
      tick(); // Simulate any asynchronous effects of opening the view.

      // Now emit a new queued suggestion which should trigger the subscription logic.
      eventEmitter.emit({
        target_id: 'id_1',
        target_type: AppConstants.ENTITY_TYPE.EXPLORATION,
        suggestion_id: 'suggestion_2',
        action_status: 'accepted',
        reviewer_message: 'test',
      });
      tick();

      expect(commitTimeoutSpy).toHaveBeenCalled();
      expect(undoSnackbarSpy).toHaveBeenCalled();
      expect(removeSpy).toHaveBeenCalled();
    }));

    it('should handle dismiss when translation suggestion modal is closed', fakeAsync(() => {
      const mockModalRef = {
        componentInstance: {
          suggestionIdToContribution: {},
          initialSuggestionId: 'suggestion_1',
          subheading: 'Sub heading',
          queuedSuggestionSummaryEmit: new EventEmitter(),
          queuedSuggestionEmit: new EventEmitter(),
        },
        result: Promise.reject(),
      } as NgbModalRef;
      spyOn(ngbModal, 'open').and.returnValue(mockModalRef);

      component.contributions = {
        suggestion_1: {
          suggestion: {
            suggestion_id: 'suggestion_1',
            target_id: '1',
            suggestion_type: 'translate_content',
            change_cmd: {
              skill_id: 'skill_1',
              content_html: 'Translation',
              translation_html: 'Tradução',
              question_dict: {} as QuestionBackendDict,
              skill_difficulty: [],
            },
            status: 'review',
            author_name: 'author_1',
            entity_content_html: null,
          },
          details: {
            skill_description: 'skill_description',
            skill_rubrics: [],
            chapter_title: 'chapter',
            story_title: 'story',
            topic_name: 'topic',
          },
        },
      };

      component._showTranslationSuggestionModal({}, 'suggestion_1', false);
      tick();

      expect(ngbModal.open).toHaveBeenCalled();
    }));

    it('should commit queued suggestion when the commit timeout expires', fakeAsync(() => {
      spyOn(component, 'commitQueuedSuggestion');
      const COMMIT_TIMEOUT_DURATION = 32000;
      component.queuedSuggestionSummary = {
        target_id: 'id_1',
        target_type: AppConstants.ENTITY_TYPE.EXPLORATION,
        suggestion_id: 'suggestion_1',
        action_status: 'accepted',
        reviewer_message: 'test',
      };

      component.startCommitTimeout();
      expect(component.commitQueuedSuggestion).not.toHaveBeenCalled();

      tick(COMMIT_TIMEOUT_DURATION);
      expect(component.commitQueuedSuggestion).toHaveBeenCalled();
    }));

    it('should commit the queued Suggestion when commit function is called', function () {
      component.queuedSuggestionSummary = {
        target_id: 'id_1',
        target_type: AppConstants.ENTITY_TYPE.EXPLORATION,
        suggestion_id: 'suggestion_1',
        action_status: 'accepted',
        reviewer_message: 'test',
      };
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType: string,
          targetId: string,
          suggestionId: string,
          action: string,
          reviewMessage: string,
          commitMessage: string | null,
          successCallback: (id: string) => void,
          errorCallback: (error: string) => void
        ) => {
          return Promise.resolve(successCallback(''));
        }
      );
      component.contributions = {};
      spyOn(alertsService, 'addSuccessMessage');
      spyOn(alertsService, 'clearMessages');
      const removeSpy = spyOn(
        contributionOpportunitiesService.removeOpportunitiesEventEmitter,
        'emit'
      ).and.returnValue(null);

      component.commitQueuedSuggestion();
      expect(component.queuedSuggestionSummary).toBeNull();
      expect(removeSpy).toHaveBeenCalled();
    });

    it('should not commit the queued Suggestion when there is no queued Suggestion', function () {
      component.queuedSuggestionSummary = null;
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType: string,
          targetId: string,
          suggestionId: string,
          action: string,
          reviewMessage: string,
          commitMessage: string | null,
          successCallback: (id: string) => void,
          errorCallback: (error: string) => void
        ) => {
          return Promise.resolve(successCallback(''));
        }
      );
      component.contributions = {};
      spyOn(alertsService, 'addSuccessMessage');
      spyOn(alertsService, 'clearMessages');
      spyOn(
        contributionOpportunitiesService.removeOpportunitiesEventEmitter,
        'emit'
      ).and.returnValue(null);

      component.commitQueuedSuggestion();
      expect(
        contributionAndReviewService.reviewTranslationSuggestion
      ).not.toHaveBeenCalled();
    });

    it('should commit a queued skill suggestion', function () {
      component.queuedSuggestionSummary = {
        target_id: 'skill_1',
        target_type: AppConstants.ENTITY_TYPE.SKILL,
        suggestion_id: 'suggestion_1',
        action_status: 'accept',
        reviewer_message: 'test',
      };
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType: string,
          targetId: string,
          suggestionId: string,
          action: string,
          reviewMessage: string,
          skillDifficulty: string | null,
          successCallback: (id: string) => void,
          errorCallback: (error: string) => void
        ) => {
          return Promise.resolve(successCallback(suggestionId));
        }
      );
      component.contributions = {
        suggestion_1: {} as unknown as SuggestionDetails,
      };
      spyOn(alertsService, 'addSuccessMessage');
      spyOn(alertsService, 'clearMessages');
      const removeSpy = spyOn(
        contributionOpportunitiesService.removeOpportunitiesEventEmitter,
        'emit'
      ).and.returnValue(null);

      component.commitQueuedSuggestion();

      expect(
        contributionAndReviewService.reviewTranslationSuggestion
      ).toHaveBeenCalledWith(
        AppConstants.ENTITY_TYPE.SKILL,
        'skill_1',
        'suggestion_1',
        'accept',
        'test',
        null,
        jasmine.any(Function),
        jasmine.any(Function)
      );
      expect(alertsService.addSuccessMessage).toHaveBeenCalledWith(
        'Suggestion accepted.'
      );
      expect(removeSpy).toHaveBeenCalledWith(['suggestion_1']);
      expect(
        (component as unknown as {isCommitting: boolean}).isCommitting
      ).toBeFalsy();
    });

    it('should warn when committing a queued skill suggestion fails', function () {
      component.queuedSuggestionSummary = {
        target_id: 'skill_1',
        target_type: AppConstants.ENTITY_TYPE.SKILL,
        suggestion_id: 'suggestion_1',
        action_status: 'reject',
        reviewer_message: 'test',
      };
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType: string,
          targetId: string,
          suggestionId: string,
          action: string,
          reviewMessage: string,
          commitMessage: string | null,
          successCallback: (id: string) => void,
          errorCallback: (error: string) => void
        ) => {
          // The service supplies a generic message for a skill review
          // failure, because that endpoint reports no reason of its own.
          return Promise.reject(
            errorCallback(
              ContributorDashboardConstants.SUGGESTION_REVIEW_FAILURE_MESSAGE
            )
          );
        }
      );
      component.contributions = {};
      spyOn(alertsService, 'addWarning');
      spyOn(alertsService, 'clearWarnings');
      const removeSpy = spyOn(
        contributionOpportunitiesService.removeOpportunitiesEventEmitter,
        'emit'
      ).and.returnValue(null);

      component.commitQueuedSuggestion();

      expect(alertsService.clearWarnings).toHaveBeenCalled();
      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'Invalid Suggestion: Error updating suggestion'
      );
      expect(removeSpy).not.toHaveBeenCalled();
      expect(
        (component as unknown as {isCommitting: boolean}).isCommitting
      ).toBeFalsy();
    });

    it('should not call remove suggestion emitter if network call fails', function () {
      component.queuedSuggestionSummary = {
        target_id: 'id_1',
        target_type: AppConstants.ENTITY_TYPE.EXPLORATION,
        suggestion_id: 'suggestion_1',
        action_status: 'accepted',
        reviewer_message: 'test',
      };
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType: string,
          targetId: string,
          suggestionId: string,
          action: string,
          reviewMessage: string,
          commitMessage: string | null,
          successCallback: (id: string) => void,
          errorCallback: (error: string) => void
        ) => {
          return Promise.reject(errorCallback('error'));
        }
      );
      component.contributions = {};
      spyOn(alertsService, 'addWarning');
      spyOn(alertsService, 'clearWarnings');
      const removeSpy = spyOn(
        contributionOpportunitiesService.removeOpportunitiesEventEmitter,
        'emit'
      ).and.returnValue(null);

      component.commitQueuedSuggestion();
      expect(component.queuedSuggestionSummary).toBeNull();
      expect(removeSpy).not.toHaveBeenCalled();
    });

    it('should not call remove suggestion emitter if network call fails', function () {
      component.queuedSuggestionSummary = {
        target_id: 'id_1',
        target_type: AppConstants.ENTITY_TYPE.EXPLORATION,
        suggestion_id: 'suggestion_1',
        action_status: 'accepted',
        reviewer_message: 'test',
      };

      component.undoReviewAction();
      expect(component.queuedSuggestionSummary).toBeNull();
    });

    it('should show the pop up bar when suggestion is queued', () => {
      spyOn(component, 'commitQueuedSuggestion').and.callThrough();
      component.showUndoSnackbar();

      expect(snackBarSpy.calls.mostRecent().returnValue.instance.message).toBe(
        'Suggestion queued'
      );
    });

    it('should commit the queued suggestion when the snackbar is dismissed', () => {
      const commitQueuedSuggestionSpy = spyOn(
        component,
        'commitQueuedSuggestion'
      ).and.callThrough();

      let afterDismissedObservable = new Subject<void>();
      let snackBarRefMock = {
        instance: {message: ''},
        afterDismissed: () => afterDismissedObservable.asObservable(),
        onAction: () => of(null),
      };

      snackBarSpy.and.returnValue(snackBarRefMock);

      component.showUndoSnackbar();

      afterDismissedObservable.next();
      afterDismissedObservable.complete();

      expect(commitQueuedSuggestionSpy).toHaveBeenCalled();
    });

    it('should sort translation contributions by status', fakeAsync(() => {
      const suggestionIdToSuggestions = {
        suggestion_1: {
          suggestion: {
            suggestion_id: 'suggestion_1',
            status: 'review',
            change_cmd: {
              content_html: 'Content 1',
              translation_html: 'Translation 1',
            },
            entity_content_html: 'Content 1',
          },
          details: {
            topic_name: 'Topic',
            story_title: 'Story',
            chapter_title: 'Chapter',
          },
        },
        suggestion_2: {
          suggestion: {
            suggestion_id: 'suggestion_2',
            status: 'rejected',
            change_cmd: {
              content_html: 'Content 2',
              translation_html: 'Translation 2',
            },
            entity_content_html: 'Content 2',
          },
          details: {
            topic_name: 'Topic',
            story_title: 'Story',
            chapter_title: 'Chapter',
          },
        },
        suggestion_3: {
          suggestion: {
            suggestion_id: 'suggestion_3',
            status: 'accepted',
            change_cmd: {
              content_html: 'Content 3',
              translation_html: 'Translation 3',
            },
            entity_content_html: 'Content 3',
          },
          details: {
            topic_name: 'Topic',
            story_title: 'Story',
            chapter_title: 'Chapter',
          },
        },
        suggestion_4: {
          suggestion: {
            suggestion_id: 'suggestion_4',
            status: 'accepted',
            change_cmd: {
              content_html: 'Content 4',
              translation_html: 'Translation 4',
            },
            entity_content_html: null,
          },
          details: {
            topic_name: 'Topic',
            story_title: 'Story',
            chapter_title: 'Chapter',
          },
        },
      } as unknown as Record<string, SuggestionDetails>;

      const summaryList = component.getTranslationContributionsSummary(
        suggestionIdToSuggestions
      );

      expect(summaryList[0].id).toBe('suggestion_2');
      expect(summaryList[0].labelText).toBe('Revisions Requested');

      expect(summaryList[1].id).toBe('suggestion_1');
      expect(summaryList[1].labelText).toBe('Awaiting review');

      expect(summaryList[2].id).toBe('suggestion_3');
      expect(summaryList[2].labelText).toBe('Accepted');

      expect(summaryList[3].id).toBe('suggestion_4');
      expect(summaryList[3].labelText).toBe('Obsolete');
    }));

    it('should sort same-status translation contributions by lesson subheading', () => {
      const suggestionIdToSuggestions = {
        suggestion_b: {
          suggestion: {
            suggestion_id: 'suggestion_b',
            status: 'review',
            change_cmd: {
              content_html: 'Content B',
              translation_html: 'Translation B',
            },
            entity_content_html: 'Content B',
          },
          details: {
            topic_name: 'Zoo',
            story_title: 'Story',
            chapter_title: 'Chapter',
          },
        },
        suggestion_a: {
          suggestion: {
            suggestion_id: 'suggestion_a',
            status: 'review',
            change_cmd: {
              content_html: 'Content A',
              translation_html: 'Translation A',
            },
            entity_content_html: 'Content A',
          },
          details: {
            topic_name: 'Algebra',
            story_title: 'Story',
            chapter_title: 'Chapter',
          },
        },
      } as unknown as Record<string, SuggestionDetails>;

      const summaryList = component.getTranslationContributionsSummary(
        suggestionIdToSuggestions
      );

      expect(summaryList[0].id).toBe('suggestion_a');
      expect(summaryList[0].subheading).toBe('Algebra / Story / Chapter');
      expect(summaryList[1].id).toBe('suggestion_b');
      expect(summaryList[1].subheading).toBe('Zoo / Story / Chapter');
    });

    it('should get translation contributions summary correctly when EnableTranslationOppsWithNewOppModels is enabled', fakeAsync(() => {
      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        true;
      const suggestionIdToSuggestions = {
        suggestion_1: {
          suggestion: {
            suggestion_id: 'suggestion_1',
            status: 'review',
            change_cmd: {
              content_html: 'Content 1',
              translation_html: 'Translation 1',
            },
            entity_content_html: 'Content 1',
          },
          details: {
            topic_name: 'Topic',
            entity_description: 'Entity Description',
          },
        },
      } as unknown as Record<string, SuggestionDetails>;

      const summaryList = component.getTranslationContributionsSummary(
        suggestionIdToSuggestions
      );

      expect(summaryList[0].id).toBe('suggestion_1');
      expect(summaryList[0].subheading).toBe('Topic / Entity Description');

      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        false;
    }));

    it('should use the skill description as the subheading for skill translation suggestions', fakeAsync(() => {
      const suggestionIdToSuggestions = {
        suggestion_1: {
          suggestion: {
            suggestion_id: 'suggestion_1',
            target_type: 'skill',
            status: 'review',
            change_cmd: {
              content_html: 'Content 1',
              translation_html: 'Translation 1',
            },
            entity_content_html: 'Content 1',
          },
          details: {
            skill_description: 'Skill description',
          },
        },
        suggestion_2: {
          suggestion: {
            suggestion_id: 'suggestion_2',
            target_type: 'skill',
            status: 'review',
            change_cmd: {
              content_html: 'Content 2',
              translation_html: 'Translation 2',
            },
            entity_content_html: 'Content 2',
          },
          // A skill whose description has not loaded must fall back to an
          // empty subheading rather than rendering "undefined".
          details: {},
        },
      } as unknown as Record<string, SuggestionDetails>;

      const summaryList = component.getTranslationContributionsSummary(
        suggestionIdToSuggestions
      );

      expect(summaryList[0].subheading).toBe('');
      expect(summaryList[1].subheading).toBe('Skill description');
    }));

    it('should open translation suggestion modal with correct subheading when EnableTranslationOppsWithNewOppModels is enabled', fakeAsync(() => {
      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        true;
      const modalRef = {
        componentInstance: {
          suggestionIdToContribution: null,
          initialSuggestionId: null,
          reviewable: null,
          subheading: null,
          queuedSuggestionSummaryEmit: new EventEmitter(),
          queuedSuggestionEmit: new EventEmitter(),
        },
        result: Promise.resolve([]),
      } as NgbModalRef;
      const modalSpy = spyOn(ngbModal, 'open').and.returnValue(modalRef);
      component.contributions = {
        suggestion_1: {
          suggestion: {
            suggestion_id: 'suggestion_1',
            status: 'review',
            change_cmd: {
              content_html: 'Content 1',
              translation_html: 'Translation 1',
            },
          },
          details: {
            topic_name: 'Topic',
            entity_description: 'Entity Description',
          },
        },
      } as unknown as Record<string, SuggestionDetails>;

      component._showTranslationSuggestionModal(
        {
          suggestion_1: {
            suggestion: {
              suggestion_id: 'suggestion_1',
              status: 'review',
              change_cmd: {
                content_html: 'Content 1',
                translation_html: 'Translation 1',
              },
            } as unknown as ActiveSuggestionDict,
            details: {
              topic_name: 'Topic',
              entity_description: 'Entity Description',
            } as unknown as ContributionDetails,
          },
        },
        'suggestion_1',
        true
      );

      expect(modalSpy).toHaveBeenCalled();
      expect(modalRef.componentInstance.subheading).toBe(
        'Topic / Entity Description'
      );
      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        false;
    }));

    it('should open translation suggestion modal with the skill description as its subheading', fakeAsync(() => {
      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        true;
      const modalRef = {
        componentInstance: {
          suggestionIdToContribution: null,
          initialSuggestionId: null,
          reviewable: null,
          subheading: null,
          queuedSuggestionSummaryEmit: new EventEmitter(),
          queuedSuggestionEmit: new EventEmitter(),
        },
        result: Promise.resolve([]),
      } as NgbModalRef;
      spyOn(ngbModal, 'open').and.returnValue(modalRef);
      // A skill's opportunity carries a description instead of the topic and
      // chapter that an exploration's opportunity carries.
      const skillContribution = {
        suggestion: {
          suggestion_id: 'suggestion_1',
          target_type: AppConstants.ENTITY_TYPE.SKILL,
          status: 'review',
          change_cmd: {
            content_html: 'Content 1',
            translation_html: 'Translation 1',
          },
        } as unknown as Suggestion,
        details: {
          skill_description: 'Skill description',
        } as unknown as ContributionDetails,
      };
      component.contributions = {
        suggestion_1: skillContribution,
      } as unknown as Record<string, SuggestionDetails>;

      component._showTranslationSuggestionModal(
        {suggestion_1: skillContribution} as unknown as Record<
          string,
          ActiveContributionDict
        >,
        'suggestion_1',
        true
      );

      expect(modalRef.componentInstance.subheading).toBe('Skill description');
      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        false;
    }));

    it(
      'should return an empty list when the active tab subtype is neither ' +
        'translate nor question',
      () => {
        component.activeTabSubtype = '';
        expect(component.getContributionSummaries({})).toEqual([]);
      }
    );
  });

  it('should clear commitTimeout when startCommitTimeout is called and commitTimeout exists', () => {
    component.commitTimeout = setTimeout(() => {}, 1000);
    component.startCommitTimeout();
    expect(component.commitTimeout).toBeDefined();
  });

  it('should clear commit timeout when committing queued suggestion', () => {
    component.queuedSuggestionSummary = {
      target_id: 'target',
      target_type: AppConstants.ENTITY_TYPE.EXPLORATION,
      suggestion_id: 'sug_id',
      action_status: 'accept',
      reviewer_message: 'msg',
      commit_message: 'msg',
    };
    component.commitTimeout = setTimeout(() => {}, 1000);
    spyOn(
      contributionAndReviewService,
      'reviewTranslationSuggestion'
    ).and.callFake(
      (
        _targetType: string,
        _targetId: string,
        _suggestionId: string,
        _action: string,
        _message: string,
        _commitMessage: string | null,
        successCb: (id: string) => void,
        _errorCb: (err: string) => void
      ) => {
        successCb('');
        return Promise.resolve();
      }
    );
    component.commitQueuedSuggestion();
    expect(component.commitTimeout).toBeDefined();
  });

  it('should clear timeout in undoReviewAction', () => {
    component.commitTimeout = setTimeout(() => {}, 1000);
    component.undoReviewAction();
  });

  it('should return empty list from getContributionSummaries if subtype is unknown', () => {
    component.activeTabSubtype = 'UNKNOWN';
    expect(component.getContributionSummaries({})).toEqual([]);
  });

  it('should return early if user contribution rights is null', fakeAsync(() => {
    (
      userService.getUserContributionRightsDataAsync as jasmine.Spy
    ).and.returnValue(Promise.resolve(null));
    component.ngOnInit();
    tick();
  }));
});
