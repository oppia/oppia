// Copyright 2018 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for EditableTopicBackendApiService.
 */

import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import {TestBed, fakeAsync, flushMicrotasks} from '@angular/core/testing';

import {EditableTopicBackendApiService} from 'domain/topic/editable-topic-backend-api.service';
import {CsrfTokenService} from 'services/csrf-token.service';
import {
  StorySummary,
  StorySummaryBackendDict,
} from 'domain/story/story-summary.model';
import {
  StudyGuide,
  StudyGuideBackendDict,
} from 'domain/topic/study-guide.model';
import {
  SubtopicPage,
  SubtopicPageBackendDict,
} from 'domain/topic/subtopic-page.model';
import {Topic, TopicBackendDict} from 'domain/topic/topic-object.model';

describe('Editable topic backend API service', () => {
  let httpTestingController: HttpTestingController;
  let editableTopicBackendApiService: EditableTopicBackendApiService;
  let sampleTopicDict: TopicBackendDict = {
    id: '0',
    name: 'Topic Name',
    abbreviated_name: 'Topic',
    description: 'Topic Description',
    language_code: 'en',
    uncategorized_skill_ids: ['skill_id_1'],
    next_subtopic_id: 1,
    version: 1,
    thumbnail_filename: 'img.svg',
    thumbnail_bg_color: '#FFFFFF',
    subtopics: [],
    canonical_story_references: [
      {
        story_id: 'story_1',
        story_is_published: true,
      },
    ],
    additional_story_references: [
      {
        story_id: 'story_2',
        story_is_published: true,
      },
    ],
    url_fragment: 'topic-name',
    practice_tab_is_displayed: false,
    meta_tag_content: 'meta content',
    page_title_fragment_for_web: 'page title',
    skill_ids_for_diagnostic_test: ['skill_id_1'],
  };
  let sampleStorySummaryDict: StorySummaryBackendDict = {
    id: '0',
    title: 'Title',
    node_titles: ['Chapter 1'],
    thumbnail_filename: 'img.svg',
    thumbnail_bg_color: '#F8BF74',
    description: 'Description',
    story_is_published: false,
    completed_node_titles: [],
    url_fragment: 'story-title',
    all_node_dicts: [],
  };
  let sampleSubtopicPageDict: SubtopicPageBackendDict = {
    id: 'topicId-1',
    topic_id: 'topicId',
    page_contents: {
      subtitled_html: {
        html: '<p>Data</p>',
        content_id: 'content',
      },
      recorded_voiceovers: {
        voiceovers_mapping: {
          content: {},
        },
      },
    },
    language_code: 'en',
  };
  let sampleStudyGuideDict: StudyGuideBackendDict = {
    id: 'topicId-1',
    topic_id: 'topicId',
    sections: [
      {
        heading: {
          content_id: 'section_heading_0',
          unicode_str: 'heading 1',
        },
        content: {
          content_id: 'section_content_0',
          html: '<p>content 1</p>',
        },
      },
    ],
    next_content_id_index: 2,
    language_code: 'en',
  };
  // Sample data returnable from the backend.
  let sampleDataResults = {
    topic_dict: sampleTopicDict,
    canonical_story_summary_dicts: [sampleStorySummaryDict],
    grouped_skill_summary_dicts: {},
    skill_id_to_description_dict: {
      skill_id_1: 'Description 1',
    },
    skill_id_to_rubrics_dict: {
      skill_id_1: [],
    },
    classroom_url_fragment: 'math',
    classroom_name: 'math',
    curriculum_admin_usernames: ['admin1'],
    skill_question_count_dict: {},
    subtopic_page_dict: sampleSubtopicPageDict,
    study_guide_dict: sampleStudyGuideDict,
    skill_creation_is_allowed: true,
  };
  let csrfService: CsrfTokenService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    httpTestingController = TestBed.inject(HttpTestingController);
    editableTopicBackendApiService = TestBed.inject(
      EditableTopicBackendApiService
    );
    csrfService = TestBed.inject(CsrfTokenService);

    spyOn(csrfService, 'getTokenAsync').and.callFake(async () => {
      return Promise.resolve('sample-csrf-token');
    });
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should successfully fetch an existing topic from the backend', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .fetchTopicAsync('0')
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_handler/data/0');
    expect(req.request.method).toEqual('GET');
    req.flush(sampleDataResults);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({
      topic: Topic.create(
        sampleTopicDict,
        sampleDataResults.skill_id_to_description_dict
      ),
      groupedSkillSummaries: sampleDataResults.grouped_skill_summary_dicts,
      skillIdToRubricsDict: sampleDataResults.skill_id_to_rubrics_dict,
      skillQuestionCountDict: sampleDataResults.skill_question_count_dict,
      classroomUrlFragment: sampleDataResults.classroom_url_fragment,
      classroomName: sampleDataResults.classroom_name,
      curriculumAdminUsernames: sampleDataResults.curriculum_admin_usernames,
      skillCreationIsAllowed: true,
    });
    expect(successHandler.calls.mostRecent().args[0].topic).toBeInstanceOf(
      Topic
    );
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should use the rejection handler if the fetched topic is invalid', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .fetchTopicAsync('0')
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_handler/data/0');
    req.flush({
      ...sampleDataResults,
      topic_dict: {...sampleTopicDict, subtopics: null},
    });

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith(jasmine.any(String));
  }));

  it('should use the rejection handler if building the topic throws a non-Error value', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');
    spyOn(Topic, 'create').and.callFake(() => {
      // The eslint error is suppressed since we need to throw a non-Error
      // value to test how it is converted to a message.
      // eslint-disable-next-line no-throw-literal
      throw 'Invalid topic data';
    });

    editableTopicBackendApiService
      .fetchTopicAsync('0')
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_handler/data/0');
    req.flush(sampleDataResults);

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith('Invalid topic data');
  }));

  it('should use the rejection handler if the backend request failed', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .fetchTopicAsync('1')
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_handler/data/1');
    expect(req.request.method).toEqual('GET');
    req.flush('Error loading topic 1.', {
      status: 500,
      statusText: 'Error loading topic 1.',
    });

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith('Error loading topic 1.');
  }));

  it('should successfully fetch an existing subtopic page from the backend', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .fetchSubtopicPageAsync('topicId', 1)
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne(
      '/subtopic_page_editor_handler/data/topicId/1'
    );
    expect(req.request.method).toEqual('GET');
    req.flush(sampleDataResults);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(
      SubtopicPage.createFromBackendDict(sampleSubtopicPageDict)
    );
    expect(successHandler.calls.mostRecent().args[0]).toBeInstanceOf(
      SubtopicPage
    );
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should use the rejection handler if the fetched subtopic page is invalid', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .fetchSubtopicPageAsync('topicId', 1)
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne(
      '/subtopic_page_editor_handler/data/topicId/1'
    );
    req.flush({...sampleDataResults, subtopic_page_dict: null});

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith(jasmine.any(String));
  }));

  it('should use the rejection handler if building the subtopic page throws a non-Error value', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');
    spyOn(SubtopicPage, 'createFromBackendDict').and.callFake(() => {
      // The eslint error is suppressed since we need to throw a non-Error
      // value to test how it is converted to a message.
      // eslint-disable-next-line no-throw-literal
      throw 'Invalid subtopic page data';
    });

    editableTopicBackendApiService
      .fetchSubtopicPageAsync('topicId', 1)
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne(
      '/subtopic_page_editor_handler/data/topicId/1'
    );
    req.flush(sampleDataResults);

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith('Invalid subtopic page data');
  }));

  it(
    'should use the rejection handler when fetching an existing subtopic' +
      ' page fails',
    fakeAsync(() => {
      let successHandler = jasmine.createSpy('success');
      let failHandler = jasmine.createSpy('fail');

      editableTopicBackendApiService
        .fetchSubtopicPageAsync('topicId', 1)
        .then(successHandler, failHandler);
      let req = httpTestingController.expectOne(
        '/subtopic_page_editor_handler/data/topicId/1'
      );
      expect(req.request.method).toEqual('GET');
      req.flush('Error loading subtopic 1.', {
        status: 500,
        statusText: 'Error loading subtopic 1.',
      });

      flushMicrotasks();

      expect(successHandler).not.toHaveBeenCalled();
      expect(failHandler).toHaveBeenCalledWith('Error loading subtopic 1.');
    })
  );

  it('should successfully fetch an existing study guide from the backend', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .fetchStudyGuideAsync('topicId', 1)
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne(
      '/study_guide_editor_handler/data/topicId/1'
    );
    expect(req.request.method).toEqual('GET');
    req.flush(sampleDataResults);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(
      StudyGuide.createFromBackendDict(sampleStudyGuideDict)
    );
    expect(successHandler.calls.mostRecent().args[0]).toBeInstanceOf(
      StudyGuide
    );
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should use the rejection handler if the fetched study guide is invalid', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .fetchStudyGuideAsync('topicId', 1)
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne(
      '/study_guide_editor_handler/data/topicId/1'
    );
    req.flush({...sampleDataResults, study_guide_dict: null});

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith(jasmine.any(String));
  }));

  it('should use the rejection handler if building the study guide throws a non-Error value', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');
    spyOn(StudyGuide, 'createFromBackendDict').and.callFake(() => {
      // The eslint error is suppressed since we need to throw a non-Error
      // value to test how it is converted to a message.
      // eslint-disable-next-line no-throw-literal
      throw 'Invalid study guide data';
    });

    editableTopicBackendApiService
      .fetchStudyGuideAsync('topicId', 1)
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne(
      '/study_guide_editor_handler/data/topicId/1'
    );
    req.flush(sampleDataResults);

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith('Invalid study guide data');
  }));

  it(
    'should use the rejection handler when fetching an existing study' +
      ' guide fails',
    fakeAsync(() => {
      let successHandler = jasmine.createSpy('success');
      let failHandler = jasmine.createSpy('fail');

      editableTopicBackendApiService
        .fetchStudyGuideAsync('topicId', 1)
        .then(successHandler, failHandler);
      let req = httpTestingController.expectOne(
        '/study_guide_editor_handler/data/topicId/1'
      );
      expect(req.request.method).toEqual('GET');
      req.flush('Error loading subtopic 1.', {
        status: 500,
        statusText: 'Error loading subtopic 1.',
      });

      flushMicrotasks();

      expect(successHandler).not.toHaveBeenCalled();
      expect(failHandler).toHaveBeenCalledWith('Error loading subtopic 1.');
    })
  );

  it('should update a topic and return the updated topic', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');
    let updatedTopicDict: TopicBackendDict = {
      ...sampleTopicDict,
      name: 'New Name',
      version: 2,
    };
    let topicWrapper = {
      topic_dict: updatedTopicDict,
      skill_id_to_description_dict: {
        skill_id_1: 'Description 1',
      },
      skill_id_to_rubrics_dict: {
        skill_id_1: [],
      },
    };

    editableTopicBackendApiService
      .updateTopicAsync('0', 1, 'Name is updated', [])
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_handler/data/0');
    expect(req.request.method).toEqual('PUT');
    req.flush(topicWrapper);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({
      topic: Topic.create(
        updatedTopicDict,
        topicWrapper.skill_id_to_description_dict
      ),
      skillIdToRubricsDict: topicWrapper.skill_id_to_rubrics_dict,
    });
    let updatedTopic: Topic = successHandler.calls.mostRecent().args[0].topic;
    expect(updatedTopic).toBeInstanceOf(Topic);
    expect(updatedTopic.getName()).toEqual('New Name');
    expect(updatedTopic.getVersion()).toEqual(2);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should use the rejection handler if the updated topic is invalid', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .updateTopicAsync('0', 1, 'Name is updated', [])
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_handler/data/0');
    req.flush({
      topic_dict: {...sampleTopicDict, subtopics: null},
      skill_id_to_description_dict: {},
      skill_id_to_rubrics_dict: {},
    });

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith(jasmine.any(String));
  }));

  it('should use the rejection handler if building the updated topic throws a non-Error value', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');
    spyOn(Topic, 'create').and.callFake(() => {
      // The eslint error is suppressed since we need to throw a non-Error
      // value to test how it is converted to a message.
      // eslint-disable-next-line no-throw-literal
      throw 'Invalid topic data';
    });

    editableTopicBackendApiService
      .updateTopicAsync('0', 1, 'Name is updated', [])
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_handler/data/0');
    req.flush({
      topic_dict: sampleTopicDict,
      skill_id_to_description_dict: {},
      skill_id_to_rubrics_dict: {},
    });

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith('Invalid topic data');
  }));

  it("should use the rejection handler if the topic to update doesn't exist", fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    // Loading a topic the first time should fetch it from the backend.
    editableTopicBackendApiService
      .updateTopicAsync('1', 1, 'Update an invalid topic.', [])
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_handler/data/1');
    expect(req.request.method).toEqual('PUT');
    req.flush(
      {error: "Topic with given id doesn't exist."},
      {
        status: 404,
        statusText: "Topic with given id doesn't exist.",
      }
    );

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith(
      "Topic with given id doesn't exist."
    );
  }));

  it('should check if a topic name already exists', fakeAsync(() => {
    editableTopicBackendApiService
      .doesTopicWithNameExistAsync('topic-name')
      .then(topicNameExists => {
        expect(topicNameExists).toBeTrue();
      });
    let req = httpTestingController.expectOne('/topic_name_handler/topic-name');
    expect(req.request.method).toEqual('GET');
    req.flush({
      topic_name_exists: true,
    });

    flushMicrotasks();
  }));

  it('should use the rejection handler if the topic name already exists', fakeAsync(() => {
    editableTopicBackendApiService
      .doesTopicWithNameExistAsync('topic-name')
      .then(
        () => {},
        error => {
          expect(error).toEqual('Error: Failed to check topic name.');
        }
      );
    let req = httpTestingController.expectOne('/topic_name_handler/topic-name');
    expect(req.request.method).toEqual('GET');
    req.flush('Error: Failed to check topic name.', {
      status: 500,
      statusText: 'Error: Failed to check topic name.',
    });

    flushMicrotasks();
  }));

  it('should check if a topic url fragment already exists', fakeAsync(() => {
    editableTopicBackendApiService
      .doesTopicWithUrlFragmentExistAsync('topic-url-fragment')
      .then(topicUrlFragmentExists => {
        expect(topicUrlFragmentExists).toBeTrue();
      });
    let req = httpTestingController.expectOne(
      '/topic_url_fragment_handler/topic-url-fragment'
    );
    expect(req.request.method).toEqual('GET');
    req.flush({
      topic_url_fragment_exists: true,
    });

    flushMicrotasks();
  }));

  it('should use the rejection handler if the url fragment already exists', fakeAsync(() => {
    editableTopicBackendApiService
      .doesTopicWithUrlFragmentExistAsync('topic-url-fragment')
      .then(
        () => {},
        errorResponse => {
          expect(errorResponse.statusText).toEqual(
            'Error: Failed to check topic url fragment.'
          );
        }
      );
    let req = httpTestingController.expectOne(
      '/topic_url_fragment_handler/topic-url-fragment'
    );
    expect(req.request.method).toEqual('GET');
    req.flush('Error: Failed to check topic url fragment.', {
      status: 500,
      statusText: 'Error: Failed to check topic url fragment.',
    });

    flushMicrotasks();
  }));

  it('should sucessfully fetch stories from a topic', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .fetchStoriesAsync('0')
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne(
      '/topic_editor_story_handler/' + '0'
    );
    expect(req.request.method).toEqual('GET');
    req.flush(sampleDataResults);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith([
      StorySummary.createFromBackendDict(sampleStorySummaryDict),
    ]);
    expect(successHandler.calls.mostRecent().args[0][0]).toBeInstanceOf(
      StorySummary
    );
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should resolve with an empty list if the topic has no stories', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .fetchStoriesAsync('0')
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_story_handler/0');
    expect(req.request.method).toEqual('GET');
    req.flush({canonical_story_summary_dicts: []});

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith([]);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should use the rejection handler if the fetched stories are invalid', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .fetchStoriesAsync('0')
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_story_handler/0');
    req.flush({canonical_story_summary_dicts: null});

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith(jasmine.any(String));
  }));

  it('should use the rejection handler if building the stories throws a non-Error value', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');
    spyOn(StorySummary, 'createFromBackendDict').and.callFake(() => {
      // The eslint error is suppressed since we need to throw a non-Error
      // value to test how it is converted to a message.
      // eslint-disable-next-line no-throw-literal
      throw 'Invalid story data';
    });

    editableTopicBackendApiService
      .fetchStoriesAsync('0')
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne('/topic_editor_story_handler/0');
    req.flush(sampleDataResults);

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith('Invalid story data');
  }));

  it(
    'should use the rejection handler when fetching stories from a' +
      ' topic fails',
    fakeAsync(() => {
      let successHandler = jasmine.createSpy('success');
      let failHandler = jasmine.createSpy('fail');

      editableTopicBackendApiService
        .fetchStoriesAsync('0')
        .then(successHandler, failHandler);
      let req = httpTestingController.expectOne(
        '/topic_editor_story_handler/' + '0'
      );
      expect(req.request.method).toEqual('GET');
      req.flush('Error loading story with id 0.', {
        status: 500,
        statusText: 'Error loading story with id 0.',
      });

      flushMicrotasks();

      expect(successHandler).not.toHaveBeenCalled();
      expect(failHandler).toHaveBeenCalledWith(
        'Error loading story with id 0.'
      );
    })
  );

  it('should sucessfully delete a topic', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .deleteTopicAsync('0')
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne(
      '/topic_editor_handler/data/' + '0'
    );
    expect(req.request.method).toEqual('DELETE');
    req.flush({
      status: 200,
    });

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(200);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should use the rejection handler when deleting a topic fails', fakeAsync(() => {
    var successHandler = jasmine.createSpy('success');
    var failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .deleteTopicAsync('1')
      .then(successHandler, failHandler);
    let req = httpTestingController.expectOne(
      '/topic_editor_handler/data/' + '1'
    );
    expect(req.request.method).toEqual('DELETE');
    req.flush('Error deleting topic 1.', {
      status: 500,
      statusText: 'Error deleting topic 1.',
    });

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith('Error deleting topic 1.');
  }));

  it('should sucessfully get topic id to topic name', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .getTopicIdToTopicNameAsync(['topicId'])
      .then(successHandler, failHandler);
    const topicIdToTopicName = {
      topicId: 'topicName',
    };

    let req = httpTestingController.expectOne(
      '/topic_id_to_topic_name_handler/?comma_separated_topic_ids=topicId'
    );
    expect(req.request.method).toEqual('GET');
    req.flush({
      topic_id_to_topic_name: topicIdToTopicName,
    });

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(topicIdToTopicName);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should use the rejection handler for getting topic id to topic name', fakeAsync(() => {
    var successHandler = jasmine.createSpy('success');
    var failHandler = jasmine.createSpy('fail');

    editableTopicBackendApiService
      .getTopicIdToTopicNameAsync(['topicId'])
      .then(successHandler, failHandler);

    let req = httpTestingController.expectOne(
      '/topic_id_to_topic_name_handler/?comma_separated_topic_ids=topicId'
    );
    expect(req.request.method).toEqual('GET');

    req.flush(
      {
        error: 'Error in fetching topic id to topic name count.',
      },
      {
        status: 400,
        statusText: 'Invalid request',
      }
    );

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith(
      'Error in fetching topic id to topic name count.'
    );
  }));
});
