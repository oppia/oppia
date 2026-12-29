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
 * @fileoverview Unit tests for lesson player navbar breadcrumb component.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {
  ComponentFixture,
  TestBed,
  fakeAsync,
  flushMicrotasks,
  waitForAsync,
} from '@angular/core/testing';
import {ReadOnlyTopic} from '../../../../domain/topic_viewer/read-only-topic.model';
import {TopicViewerBackendApiService} from '../../../../domain/topic_viewer/topic-viewer-backend-api.service';
import {UrlService} from '../../../../services/contextual/url.service';
import {LoggerService} from '../../../../services/contextual/logger.service';
import {CapitalizePipe} from '../../../../filters/string-utility-filters/capitalize.pipe';
import {ClassroomBackendApiService} from '../../../../domain/classroom/classroom-backend-api.service';
import {I18nLanguageCodeService} from '../../../../services/i18n-language-code.service';
import {MockTranslatePipe} from '../../../../tests/unit-test-utils';
import {LessonPlayerNavbarBreadcrumbComponent} from './lesson-player-navbar-breadcrumb.component';

class MockCapitalizePipe {
  transform = jasmine.createSpy('transform').and.returnValue('Math Classroom');
}

class MockClassroomBackendApiService {
  fetchClassroomDataAsync = jasmine
    .createSpy('fetchClassroomDataAsync')
    .and.returnValue(
      Promise.resolve({
        getName: () => 'math classroom',
      })
    );
}

describe('Lesson player navbar breadcrumb component', () => {
  let fixture: ComponentFixture<LessonPlayerNavbarBreadcrumbComponent>;
  let componentInstance: LessonPlayerNavbarBreadcrumbComponent;
  let urlService: UrlService;
  let loggerService: LoggerService;
  let topicViewerBackendApiService: TopicViewerBackendApiService;
  let classroomBackendApiService: ClassroomBackendApiService;
  let capitalizePipe: CapitalizePipe;
  let fetchTopicDataAsyncSpy: jasmine.Spy;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [LessonPlayerNavbarBreadcrumbComponent, MockTranslatePipe],
      providers: [
        UrlService,
        LoggerService,
        TopicViewerBackendApiService,
        {provide: CapitalizePipe, useClass: MockCapitalizePipe},
        {
          provide: ClassroomBackendApiService,
          useClass: MockClassroomBackendApiService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LessonPlayerNavbarBreadcrumbComponent);
    componentInstance = fixture.componentInstance;
    urlService = TestBed.inject(UrlService);
    loggerService = TestBed.inject(LoggerService);
    topicViewerBackendApiService = TestBed.inject(TopicViewerBackendApiService);
    classroomBackendApiService = TestBed.inject(ClassroomBackendApiService);
    capitalizePipe = TestBed.inject(CapitalizePipe);

    fetchTopicDataAsyncSpy = spyOn(
      topicViewerBackendApiService,
      'fetchTopicDataAsync'
    ).and.resolveTo(
      ReadOnlyTopic.createFromBackendDict({
        subtopics: [],
        skill_descriptions: {},
        uncategorized_skill_ids: [],
        degrees_of_mastery: {},
        canonical_story_dicts: [],
        additional_story_dicts: [],
        topic_name: 'Topic Name 1',
        topic_id: 'topic1',
        topic_description: 'Description',
        practice_tab_is_displayed: false,
        meta_tag_content: 'content',
        page_title_fragment_for_web: 'title',
        classroom_name: 'math',
      })
    );
  });

  describe('ngOnInit', () => {
    it('should not fetch topic or classroom data when not linked to a topic', () => {
      spyOn(urlService, 'getTopicUrlFragmentFromLearnerUrl').and.throwError(
        'Invalid topic URL fragment'
      );
      spyOn(urlService, 'getClassroomUrlFragmentFromLearnerUrl').and.throwError(
        'Invalid classroom URL fragment'
      );

      componentInstance.ngOnInit();

      expect(componentInstance.topicName).toBe('');
      expect(componentInstance.classroomName).toBe('');
      expect(componentInstance.isLinkedToTopic).toBe(false);
      expect(
        topicViewerBackendApiService.fetchTopicDataAsync
      ).not.toHaveBeenCalled();
      expect(
        classroomBackendApiService.fetchClassroomDataAsync
      ).not.toHaveBeenCalled();
    });

    it('should fetch topic and classroom data when linked to a topic', fakeAsync(() => {
      spyOn(urlService, 'getTopicUrlFragmentFromLearnerUrl').and.returnValue(
        'topic1'
      );
      spyOn(
        urlService,
        'getClassroomUrlFragmentFromLearnerUrl'
      ).and.returnValue('classroom1');

      componentInstance.ngOnInit();
      flushMicrotasks();

      expect(componentInstance.isLinkedToTopic).toBe(true);
      expect(
        topicViewerBackendApiService.fetchTopicDataAsync
      ).toHaveBeenCalledWith('topic1', 'classroom1');
      expect(componentInstance.topicName).toBe('Topic Name 1');
      expect(
        classroomBackendApiService.fetchClassroomDataAsync
      ).toHaveBeenCalledWith('classroom1');
      expect(capitalizePipe.transform).toHaveBeenCalledWith('math classroom');
      expect(componentInstance.classroomName).toBe('Math Classroom');
      expect(componentInstance.topicNameTranslationKey).toBe(
        'I18N_TOPIC_topic1_TITLE'
      );
    }));

    it('should keep the breadcrumb hidden when the topic fetch fails', fakeAsync(() => {
      spyOn(urlService, 'getTopicUrlFragmentFromLearnerUrl').and.returnValue(
        'topic1'
      );
      spyOn(
        urlService,
        'getClassroomUrlFragmentFromLearnerUrl'
      ).and.returnValue('classroom1');
      fetchTopicDataAsyncSpy.and.returnValue(Promise.reject(new Error('404')));
      spyOn(loggerService, 'error');

      componentInstance.ngOnInit();
      flushMicrotasks();

      expect(loggerService.error).toHaveBeenCalledTimes(1);
      expect(componentInstance.topicName).toBe('');
      expect(componentInstance.shouldShowBreadcrumb()).toBe(false);
    }));

    it('should keep the breadcrumb hidden when the classroom fetch fails', fakeAsync(() => {
      spyOn(urlService, 'getTopicUrlFragmentFromLearnerUrl').and.returnValue(
        'topic1'
      );
      spyOn(
        urlService,
        'getClassroomUrlFragmentFromLearnerUrl'
      ).and.returnValue('classroom1');
      classroomBackendApiService.fetchClassroomDataAsync = jasmine
        .createSpy('fetchClassroomDataAsync')
        .and.returnValue(Promise.reject(new Error('404')));
      spyOn(loggerService, 'error');

      componentInstance.ngOnInit();
      flushMicrotasks();

      expect(loggerService.error).toHaveBeenCalledTimes(1);
      expect(componentInstance.classroomName).toBe('');
      expect(componentInstance.shouldShowBreadcrumb()).toBe(false);
    }));
  });

  describe('computeIsLinkedToTopic (via ngOnInit)', () => {
    it('should return false when the URL service throws', () => {
      spyOn(urlService, 'getTopicUrlFragmentFromLearnerUrl').and.throwError(
        'Test error'
      );

      componentInstance.ngOnInit();

      expect(componentInstance.isLinkedToTopic).toBe(false);
      expect(
        topicViewerBackendApiService.fetchTopicDataAsync
      ).not.toHaveBeenCalled();
    });

    it('should return false when only the classroom fragment lookup throws', () => {
      spyOn(urlService, 'getTopicUrlFragmentFromLearnerUrl').and.returnValue(
        'topic1'
      );
      spyOn(urlService, 'getClassroomUrlFragmentFromLearnerUrl').and.throwError(
        'Test error'
      );
      componentInstance.ngOnInit();
      expect(componentInstance.isLinkedToTopic).toBe(false);
      expect(
        topicViewerBackendApiService.fetchTopicDataAsync
      ).not.toHaveBeenCalled();
    });
  });

  describe('shouldShowBreadcrumb', () => {
    it('should return false when not linked to a topic', () => {
      componentInstance.isLinkedToTopic = false;
      componentInstance.classroomName = 'Math Classroom';
      componentInstance.topicName = 'Topic Name 1';

      expect(componentInstance.shouldShowBreadcrumb()).toBe(false);
    });

    it('should return false when classroom name has not arrived yet', () => {
      componentInstance.isLinkedToTopic = true;
      componentInstance.classroomName = '';
      componentInstance.topicName = 'Topic Name 1';

      expect(componentInstance.shouldShowBreadcrumb()).toBe(false);
    });

    it('should return false when topic name has not arrived yet', () => {
      componentInstance.isLinkedToTopic = true;
      componentInstance.classroomName = 'Math Classroom';
      componentInstance.topicName = '';

      expect(componentInstance.shouldShowBreadcrumb()).toBe(false);
    });

    it('should return true when linked to a topic and both names have arrived', () => {
      componentInstance.isLinkedToTopic = true;
      componentInstance.classroomName = 'Math Classroom';
      componentInstance.topicName = 'Topic Name 1';

      expect(componentInstance.shouldShowBreadcrumb()).toBe(true);
    });
  });

  describe('isLanguageRTL', () => {
    it('should delegate to the language code service', () => {
      const i18nLanguageCodeService = TestBed.inject(I18nLanguageCodeService);
      const rtlSpy = spyOn(
        i18nLanguageCodeService,
        'isCurrentLanguageRTL'
      ).and.returnValue(true);

      expect(componentInstance.isLanguageRTL()).toBeTrue();

      rtlSpy.and.returnValue(false);
      expect(componentInstance.isLanguageRTL()).toBeFalse();
    });
  });

  describe('getClassroomUrl', () => {
    it('should return the classroom URL', () => {
      componentInstance.classroomUrlFragment = 'classroom1';

      expect(componentInstance.getClassroomUrl()).toBe('/learn/classroom1');
    });
  });

  describe('getTopicUrl', () => {
    it('should return the topic URL', () => {
      componentInstance.classroomUrlFragment = 'classroom1';
      componentInstance.topicUrlFragment = 'topic1';

      expect(componentInstance.getTopicUrl()).toBe('/learn/classroom1/topic1');
    });
  });

  describe('template', () => {
    const renderNames = (translatedKeys: string[]): string[] => {
      const service = TestBed.inject(I18nLanguageCodeService);
      spyOn(service, 'isCurrentLanguageEnglish').and.returnValue(false);
      spyOn(service, 'isHackyTranslationAvailable').and.callFake(key =>
        translatedKeys.includes(key)
      );
      componentInstance.isLinkedToTopic = true;
      componentInstance.classroomName = 'Math Classroom';
      componentInstance.topicName = 'Topic Name 1';
      componentInstance.classroomNameTranslationKey = 'CLASSROOM_KEY';
      componentInstance.topicNameTranslationKey = 'TOPIC_KEY';
      fixture.detectChanges();
      return Array.from<HTMLElement>(
        fixture.nativeElement.querySelectorAll('a')
      ).map(link => link.textContent?.trim() ?? '');
    };

    beforeEach(() => {
      spyOn(urlService, 'getTopicUrlFragmentFromLearnerUrl').and.throwError(
        'Invalid topic URL fragment'
      );
      // The first change detection runs ngOnInit, which leaves the component
      // unlinked and therefore not ready to be shown.
      fixture.detectChanges();
    });

    it('should show translated names when available', () => {
      expect(renderNames(['CLASSROOM_KEY', 'TOPIC_KEY'])).toEqual([
        'CLASSROOM_KEY',
        'TOPIC_KEY',
      ]);
    });

    it('should fall back to the raw name of an untranslated topic', () => {
      expect(renderNames(['CLASSROOM_KEY'])).toEqual([
        'CLASSROOM_KEY',
        'Topic Name 1',
      ]);
    });

    it('should not render the breadcrumb while it is not ready', () => {
      expect(fixture.nativeElement.querySelector('nav')).toBeNull();
    });

    it('should not render the breadcrumb until both names have arrived', () => {
      componentInstance.isLinkedToTopic = true;
      componentInstance.classroomName = 'Math Classroom';
      componentInstance.topicName = '';
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('nav')).toBeNull();
    });

    it('should render the breadcrumb links once both names have arrived', () => {
      componentInstance.isLinkedToTopic = true;
      componentInstance.classroomUrlFragment = 'classroom1';
      componentInstance.topicUrlFragment = 'topic1';
      componentInstance.classroomName = 'Math Classroom';
      componentInstance.topicName = 'Topic Name 1';
      fixture.detectChanges();

      const nav = fixture.nativeElement.querySelector('nav');
      expect(nav).not.toBeNull();
      const links = nav.querySelectorAll('a');
      expect(links.length).toBe(2);
      expect(links[0].getAttribute('href')).toBe('/learn/classroom1');
      expect(links[0].textContent).toContain('Math Classroom');
      expect(links[1].getAttribute('href')).toBe('/learn/classroom1/topic1');
      expect(links[1].textContent).toContain('Topic Name 1');
    });
  });
});
