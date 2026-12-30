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
 * @fileoverview Spec for rte output component.
 */

import {DOCUMENT} from '@angular/common';
import {DebugElement, SimpleChanges} from '@angular/core';
import {
  ComponentFixture,
  discardPeriodicTasks,
  fakeAsync,
  flush,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {EventEmitter} from '@angular/core';
import {
  OppiaRteNode,
  OppiaRteParserService,
} from 'services/oppia-rte-parser.service';
import {RichTextComponentsModule} from './rich-text-components.module';
import {RteOutputDisplayComponent} from './rte-output-display.component';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {FeatureStatusChecker} from 'domain/feature-flag/feature-status-summary.model';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {AutomaticVoiceoverHighlightService} from '../../core/templates/services/automatic-voiceover-highlight-service';
import {EntityVoiceoversService} from '../../core/templates/services/entity-voiceovers.services';
import {PageContextService} from '../../core/templates/services/page-context.service';
import {TranslationTabActiveContentIdService} from '../../core/templates/pages/exploration-editor-page/translation-tab/services/translation-tab-active-content-id.service';
import {VoiceoverPlayerService} from '../../core/templates/pages/exploration-player-page/services/voiceover-player.service';
import {LocalStorageService} from '../../core/templates/services/local-storage.service';
import {AudioPlayerService} from 'services/audio-player.service';
import {
  EntityVoiceovers,
  EntityVoiceoversBackendDict,
} from 'domain/voiceover/entity-voiceovers.model';

class MockPlatformFeatureService {
  get status(): object {
    return {
      HighlightSentencesDuringAutomaticVoiceoverPlayback: {
        isEnabled: true,
      },
    };
  }
}

describe('RTE display component', () => {
  let fixture: ComponentFixture<RteOutputDisplayComponent>;
  let component: RteOutputDisplayComponent;
  let rteParserService: OppiaRteParserService;
  let platformFeatureService: PlatformFeatureService;
  let automaticVoiceoverHighlightService: AutomaticVoiceoverHighlightService;
  let entityVoiceoversService: EntityVoiceoversService;
  let pageContextService: PageContextService;
  let translationTabActiveContentIdService: TranslationTabActiveContentIdService;
  let voiceoverPlayerService: VoiceoverPlayerService;
  let localStorageService: LocalStorageService;
  let audioplayerService: AudioPlayerService;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [RichTextComponentsModule, HttpClientTestingModule],
      providers: [
        {
          provide: PlatformFeatureService,
          useClass: MockPlatformFeatureService,
        },
      ],
    }).compileComponents();
    rteParserService = TestBed.inject(OppiaRteParserService);
    platformFeatureService = TestBed.inject(PlatformFeatureService);
    automaticVoiceoverHighlightService = TestBed.inject(
      AutomaticVoiceoverHighlightService
    );
    translationTabActiveContentIdService = TestBed.inject(
      TranslationTabActiveContentIdService
    );
    voiceoverPlayerService = TestBed.inject(VoiceoverPlayerService);
    pageContextService = TestBed.inject(PageContextService);
    entityVoiceoversService = TestBed.inject(EntityVoiceoversService);
    fixture = TestBed.createComponent(RteOutputDisplayComponent);
    localStorageService = TestBed.inject(LocalStorageService);
    audioplayerService = TestBed.inject(AudioPlayerService);
    component = fixture.componentInstance;

    spyOn(
      entityVoiceoversService,
      'onLanguageAccentCodeChange'
    ).and.returnValue(new EventEmitter<void>());
  }));
  const createElementCollection = (
    elements: HTMLElement[]
  ): HTMLCollectionOf<Element> => {
    const container = document.createElement('div');
    elements.forEach(element => container.appendChild(element));
    return container.getElementsByTagName('*');
  };

  // Remove all HTML comments safely, doing a multi-pass to handle incomplete
  // matches.
  var removeHtmlComments = function (input: string): string {
    let previous: string;
    do {
      previous = input;
      input = input.replace(/<!--[^>]*-->/g, '');
    } while (input !== previous);
    return input;
  };

  // NOTE: Debugging might be a bit confusing sometimes, especially if this the
  // first time you are looking at component tests that test html. To access
  // the html of the component, you can do so by using
  // fixture.nativeElement.innerHTML. fixture.nativeElement is of type any
  // because angular supports multiple platforms including DOM. You can typecast
  // it to HTMLElement to get autocomplete and intellisense.
  it('should display a rte string', fakeAsync(() => {
    let rteString =
      '<p>Hi<em>Hello</em>Hello</p>' +
      '<pre> Hello </pre>' +
      '<oppia-noninteractive-link ' +
      'url-with-value="&quot;https://oppia.org&quot;" ' +
      'text-with-value="&quot;Oppia&quot;">' +
      '</oppia-noninteractive-link>';
    let rteComponentDe: DebugElement = fixture.debugElement;

    // eslint-disable-next-line oppia/no-inner-html
    let html = removeHtmlComments(fixture.nativeElement.innerHTML);
    expect(html).toBe('');

    fixture.detectChanges();
    let changes: SimpleChanges = {
      rteString: {
        previousValue: '',
        currentValue: rteString,
        firstChange: true,
        isFirstChange: () => true,
      },
    };
    component.rteString = rteString;
    component.ngOnChanges(changes);
    component.ngAfterViewInit();
    fixture.detectChanges();
    flush();
    discardPeriodicTasks();

    const attrs = rteComponentDe.query(
      By.css('oppia-noninteractive-link')
    ).attributes;
    expect(attrs['url-with-value']).toBe('"https://oppia.org"');
    expect(attrs['text-with-value']).toBe('"Oppia"');
    const link = rteComponentDe.query(By.css('a')).nativeElement;
    expect(link.attributes.href.nodeValue).toEqual('https://oppia.org');
    // eslint-disable-next-line oppia/no-inner-html
    expect(link.innerHTML.replace(/\s/g, '')).toEqual('Oppia');
  }));

  it('should display content inside a div tag', fakeAsync(() => {
    let rteString =
      '<div class="oppia-custom-div">' +
      '<p>Paragraph inside div</p>' +
      '</div>';
    fixture.detectChanges();
    let changes: SimpleChanges = {
      rteString: {
        previousValue: '',
        currentValue: rteString,
        firstChange: true,
        isFirstChange: () => true,
      },
    };
    component.rteString = rteString;
    component.ngOnChanges(changes);
    component.ngAfterViewInit();
    fixture.detectChanges();
    flush();
    discardPeriodicTasks();

    const divElement: HTMLElement = fixture.nativeElement.querySelector(
      'div.oppia-custom-div'
    );
    expect(divElement).not.toBeNull();
    expect(divElement.classList.contains('oppia-custom-div')).toBe(true);

    const pElement = divElement.querySelector('p');
    expect(pElement).not.toBeNull();
    expect(pElement?.textContent?.trim()).toBe('Paragraph inside div');
  }));

  it('should report errors when parsing', fakeAsync(() => {
    spyOn(rteParserService, 'constructFromDomParser').and.throwError('error');
    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');
    let rteString =
      '<p>Hi<em>Hello</em>Hello</p>' +
      '<pre> Hello </pre>' +
      '<oppia-noninteractive-link ' +
      'url-with-value="&quot;https://oppia.org&quot;" ' +
      'text-with-value="&quot;Oppia&quot;">' +
      '</oppia-noninteractive-link>';

    expect(() => {
      // eslint-disable-next-line oppia/no-inner-html
      let html = removeHtmlComments(fixture.nativeElement.innerHTML);
      expect(html).toBe('');

      fixture.detectChanges();
      let changes: SimpleChanges = {
        rteString: {
          previousValue: '',
          currentValue: rteString,
          firstChange: true,
          isFirstChange: () => true,
        },
      };
      component.rteString = rteString;
      component.ngOnChanges(changes);
      component.ngAfterViewInit();
    }).toThrowError();
    discardPeriodicTasks();
  }));

  it('should report non-Error errors when parsing', fakeAsync(() => {
    const nonError = 'error';
    const parserSpy = spyOn(
      rteParserService,
      'constructFromDomParser'
    ).and.callFake(() => {
      throw nonError;
    });
    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');
    let rteString = '<p>Hi</p>';

    expect(() => {
      let changes: SimpleChanges = {
        rteString: {
          previousValue: '',
          currentValue: rteString,
          firstChange: true,
          isFirstChange: () => true,
        },
      };
      component.rteString = rteString;
      component.ngOnChanges(changes);
      component.ngAfterViewInit();
    }).toThrowError(
      'error\nRTE String: <p><span class="highlightBlock1">Hi</span></p>'
    );

    parserSpy.and.callThrough();
    const validRteString = '<p>Valid content</p>';
    const validChanges: SimpleChanges = {
      rteString: {
        previousValue: rteString,
        currentValue: validRteString,
        firstChange: false,
        isFirstChange: () => false,
      },
    };
    component.rteString = validRteString;
    component.ngOnChanges(validChanges);
    component.ngAfterViewInit();
    fixture.detectChanges();
    flush();
    expect(fixture.nativeElement.textContent).toContain('Valid content');
    discardPeriodicTasks();
  }));

  it('should not display type 3 nodes', fakeAsync(() => {
    const removeChildSpy = jasmine.createSpy('Remove child node');

    component.elementRef = {
      nativeElement: {
        childNodes: [
          {
            nodeType: 3,
            parentElement: {
              removeChild: removeChildSpy,
            },
          },
        ],
        querySelectorAll: () => [],
      },
    };
    let rteString = '<p>Hi<em>Hello</em>Hello</p>' + '<pre> Hello </pre>';

    let changes: SimpleChanges = {
      rteString: {
        previousValue: '',
        currentValue: rteString,
        firstChange: true,
        isFirstChange: () => true,
      },
    };

    component.ngOnChanges(changes);
    tick(100);

    expect(removeChildSpy).toHaveBeenCalled();
  }));

  it('should return early when rteString is null', () => {
    (component as {rteString: string | null}).rteString = null;

    expect(() => {
      // This throws "Property '_updateNode' is private". We need to
      // suppress this error because we are testing the private method.
      // @ts-expect-error
      component._updateNode();
    }).not.toThrowError();
  });

  it('should remove text nodes which are outside ng container bounds', fakeAsync(() => {
    let rteString = '<p>Hi<em>Hello</em>Hello</p>';
    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');

    let changes: SimpleChanges = {
      rteString: {
        previousValue: '',
        currentValue: rteString,
        firstChange: true,
        isFirstChange: () => true,
      },
    };

    const node = document.createTextNode('Congratulations! You have finished');
    component.elementRef.nativeElement.parentNode.insertBefore(
      node,
      component.elementRef.nativeElement
    );
    component.rteString = rteString;

    fixture.detectChanges();

    component.ngOnChanges(changes);

    tick(100);
    fixture.detectChanges();
    discardPeriodicTasks();

    expect(component.elementRef.nativeElement.innerText).toEqual(
      'HiHelloHello'
    );
  }));

  it('should disable voiceover regeneration feature flag', fakeAsync(() => {
    spyOnProperty(platformFeatureService, 'status', 'get').and.returnValue({
      HighlightSentencesDuringAutomaticVoiceoverPlayback: {
        isEnabled: false,
      },
    } as FeatureStatusChecker);

    expect(component.isHighlightSentencesFeatureEnabled()).toBe(false);
  }));

  it('should enable voiceover regeneration feature flag', fakeAsync(() => {
    spyOnProperty(platformFeatureService, 'status', 'get').and.returnValue({
      HighlightSentencesDuringAutomaticVoiceoverPlayback: {
        isEnabled: true,
      },
    } as FeatureStatusChecker);

    expect(component.isHighlightSentencesFeatureEnabled()).toBe(true);
  }));

  it('should correctly wrap html content inside span tag for highlighting', fakeAsync(() => {
    let rteString = '<p>Hi<em>Hello</em>Hello</p>';
    let expectedOutputWrappedString =
      '<p><span class="highlightBlock1">Hi<em>Hello</em>Hello</span></p>';

    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');
    let outputWrappedString =
      component.wrapSentencesInSpansForHighlighting(rteString);
    expect(outputWrappedString).toBe(expectedOutputWrappedString);
  }));

  it('should correctly wrap html content inside span tag for highlighting', fakeAsync(() => {
    let rteString = '<li><p>Hello world!</p></li>';
    let expectedOutputWrappedString =
      '<li><p><span class="highlightBlock1">Hello world!</span></p></li>';

    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');
    let outputWrappedString =
      component.wrapSentencesInSpansForHighlighting(rteString);
    expect(outputWrappedString).toBe(expectedOutputWrappedString);
  }));

  it('should preserve ordered list structure while wrapping list items', fakeAsync(() => {
    let rteString =
      '<ol><li>First item.</li><li>Second item.</li><li>Third item.</li></ol>';
    let expectedOutputWrappedString =
      '<ol><li><span class="highlightBlock1">First item.</span></li><li><span class="highlightBlock2">Second item.</span></li><li><span class="highlightBlock3">Third item.</span></li></ol>';

    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');
    let outputWrappedString =
      component.wrapSentencesInSpansForHighlighting(rteString);

    expect(outputWrappedString).toBe(expectedOutputWrappedString);
  }));

  it('should correctly wrap custom oppia tags inside span tag for highlighting', fakeAsync(() => {
    let rteString =
      '<p><oppia-noninteractive-link url-with-value="&quot;https://oppia.org&quot;" text-with-value="&quot;Oppia&quot;"></oppia-noninteractive-link></p>' +
      '<p>Hello world. This is the second sentence.</p>';

    let expectedOutputWrappedString =
      '<p><span class="highlightBlock1"><oppia-noninteractive-link url-with-value="&quot;https://oppia.org&quot;" text-with-value="&quot;Oppia&quot;"></oppia-noninteractive-link></span></p>' +
      '<p><span class="highlightBlock2">Hello world.</span> <span class="highlightBlock3">This is the second sentence.</span></p>';

    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');
    let outputWrappedString =
      component.wrapSentencesInSpansForHighlighting(rteString);

    expect(outputWrappedString).toBe(expectedOutputWrappedString);
  }));

  it('should correctly wrap html multiple sentences inside span tag for highlighting', fakeAsync(() => {
    let rteString = '<p>Hi world! I am a content creator.</p>';
    let expectedOutputWrappedString =
      '<p><span class="highlightBlock1">Hi world!</span>' +
      ' <span class="highlightBlock2">I am a content creator.</span></p>';

    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');
    let outputWrappedString =
      component.wrapSentencesInSpansForHighlighting(rteString);
    expect(outputWrappedString).toBe(expectedOutputWrappedString);
  }));

  it('should return BR node directly while traversing', () => {
    const brElement = document.createElement('br');
    const result = component.traverseNodeAndWrapSpanTags(brElement, /\s+/g) as
      | Node[]
      | Node;

    expect(Array.isArray(result)).toBe(true);
    expect((result as Node[]).length).toBe(1);
    expect((result as Node[])[0]).toBe(brElement);
  });

  it('should skip empty sentence fragments for empty text nodes', () => {
    const textNode = document.createTextNode('');
    const result = component.traverseNodeAndWrapSpanTags(
      textNode,
      /(?<=[.!?])\s+/g
    ) as Text[];

    expect(result.length).toBe(0);
  });

  it('should append pending whitespace nodes after traversal loop', fakeAsync(() => {
    let rteString = '<p>Hello world.<br></p>';
    let expectedOutputWrappedString =
      '<p><span class="highlightBlock1">Hello world.</span><br></p>';

    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');
    let outputWrappedString =
      component.wrapSentencesInSpansForHighlighting(rteString);

    expect(outputWrappedString).toBe(expectedOutputWrappedString);
  }));

  it('should preserve unmatched trailing nodes when sentence match is incomplete', () => {
    const paragraph = document.createElement('p');
    paragraph.appendChild(document.createTextNode('abc'));

    // This regex creates empty split fragments so sentence matching is not
    // completed, exercising the fallback path that appends leftover nodes.
    const traversedNode = component.traverseNodeAndWrapSpanTags(
      paragraph,
      /abc/g
    ) as HTMLElement;

    expect(traversedNode.nodeName).toBe('P');
    expect(traversedNode.textContent).toBe('abc');
    expect(traversedNode.querySelector('span')).toBeNull();
  });

  it('should preserve multiple spaces between sentences while wrapping', fakeAsync(() => {
    let rteString = '<p>My Name is Nikhil.     Thanks!</p>';
    let expectedOutputWrappedString =
      '<p><span class="highlightBlock1">My Name is Nikhil.</span>' +
      '     <span class="highlightBlock2">Thanks!</span></p>';

    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');
    let outputWrappedString =
      component.wrapSentencesInSpansForHighlighting(rteString);
    expect(outputWrappedString).toBe(expectedOutputWrappedString);
  }));

  it('should preserve space after punctuation around custom tags', fakeAsync(() => {
    let rteString =
      '<p><oppia-noninteractive-link url-with-value="&quot;https://oppia.org&quot;" text-with-value="&quot;Oppia&quot;"></oppia-noninteractive-link>. My name is Nikhil.</p>';
    let expectedOutputWrappedString =
      '<p><span class="highlightBlock1"><oppia-noninteractive-link url-with-value="&quot;https://oppia.org&quot;" text-with-value="&quot;Oppia&quot;"></oppia-noninteractive-link>. My name is Nikhil.</span></p>';
    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('en');
    let outputWrappedString =
      component.wrapSentencesInSpansForHighlighting(rteString);
    expect(outputWrappedString).toBe(expectedOutputWrappedString);
  }));

  it('should correctly set data for sentence highlighting during voiceover playback in ngOnInit', fakeAsync(() => {
    spyOn(
      component,
      'isManualVoiceoverAvailableForActiveContent'
    ).and.returnValue(false);
    let regenerateVoiceoverFeatureSpy = spyOn(
      component,
      'isHighlightSentencesFeatureEnabled'
    );
    spyOn(
      automaticVoiceoverHighlightService,
      'setAutomatedVoiceoversAudioOffsets'
    );
    let entityVoiceoverSpy = spyOn(
      entityVoiceoversService,
      'getActiveEntityVoiceovers'
    );
    entityVoiceoverSpy.and.returnValue(
      new EntityVoiceovers('entity_id', 'exploration', 1, 'en-US', {}, {})
    );

    regenerateVoiceoverFeatureSpy.and.returnValue(false);
    component.ngOnInit();
    tick(2000);
    flush();
    discardPeriodicTasks();

    expect(
      automaticVoiceoverHighlightService.setAutomatedVoiceoversAudioOffsets
    ).not.toHaveBeenCalled();
    expect(
      entityVoiceoversService.getActiveEntityVoiceovers
    ).not.toHaveBeenCalled();

    entityVoiceoverSpy.and.returnValue(
      new EntityVoiceovers(
        'entity_id',
        'exploration',
        1,
        'en-US',
        {},
        {
          content0: [
            {token: 'Nic', audioOffsetMsecs: 0.0},
            {token: 'took', audioOffsetMsecs: 100.0},
            {token: 'Jaime', audioOffsetMsecs: 200.0},
            {token: 'to', audioOffsetMsecs: 300.0},
            {token: 'the', audioOffsetMsecs: 400.0},
            {token: 'arcade', audioOffsetMsecs: 500.0},
          ],
        }
      )
    );
    regenerateVoiceoverFeatureSpy.and.returnValue(true);
    component.ngOnInit();
    entityVoiceoversService.onLanguageAccentCodeChange.emit();

    tick(5000);
    flush();
    discardPeriodicTasks();

    expect(
      automaticVoiceoverHighlightService.setAutomatedVoiceoversAudioOffsets
    ).toHaveBeenCalled();
    expect(
      entityVoiceoversService.getActiveEntityVoiceovers
    ).toHaveBeenCalled();
  }));

  it('should correctly set data for sentence highlighting during voiceover playback in ngOnChanges', fakeAsync(() => {
    let rteString = '<p>Hi<em>Hello</em>Hello</p>';
    let regenerateVoiceoverFeatureSpy = spyOn(
      component,
      'isHighlightSentencesFeatureEnabled'
    );
    spyOn(automaticVoiceoverHighlightService, 'setHighlightIdToSentenceMap');
    spyOn(automaticVoiceoverHighlightService, 'setActiveContentId');

    let changes: SimpleChanges = {
      rteString: {
        previousValue: '',
        currentValue: rteString,
        firstChange: true,
        isFirstChange: () => true,
      },
    };

    const node = document.createTextNode('Congratulations! You have finished');
    component.elementRef.nativeElement.parentNode.insertBefore(
      node,
      component.elementRef.nativeElement
    );
    component.rteString = rteString;

    regenerateVoiceoverFeatureSpy.and.returnValue(false);
    component.ngOnChanges(changes);
    tick(1000);

    expect(
      automaticVoiceoverHighlightService.setHighlightIdToSentenceMap
    ).not.toHaveBeenCalled();
    expect(
      automaticVoiceoverHighlightService.setActiveContentId
    ).not.toHaveBeenCalled();

    fixture.detectChanges();

    regenerateVoiceoverFeatureSpy.and.returnValue(true);
    component.ngOnChanges(changes);
    tick(1000);

    expect(
      automaticVoiceoverHighlightService.setHighlightIdToSentenceMap
    ).toHaveBeenCalled();
    expect(
      automaticVoiceoverHighlightService.setActiveContentId
    ).toHaveBeenCalled();
  }));

  it('should be able to get contentId for specific pages', fakeAsync(() => {
    let ttacSpy = spyOn(
      translationTabActiveContentIdService,
      'getActiveContentId'
    );
    let vpsSpy = spyOn(voiceoverPlayerService, 'getActiveContentId');
    let explorationPlayerPageSpy = spyOn(
      pageContextService,
      'isInExplorationPlayerPage'
    );
    let explorationEditorPageSpy = spyOn(
      pageContextService,
      'isInExplorationEditorPage'
    );
    let editorTabContextSpy = spyOn(pageContextService, 'getEditorTabContext');

    // Exploration editor page (translation tab).
    explorationPlayerPageSpy.and.returnValue(false);
    explorationEditorPageSpy.and.returnValue(true);
    editorTabContextSpy.and.returnValue('editor');
    vpsSpy.and.returnValue('undefined');
    ttacSpy.and.returnValue('contentId');

    expect(component.getActiveContentId()).toBe('contentId');

    // Exploration editor page (preview tab).
    explorationPlayerPageSpy.and.returnValue(false);
    explorationEditorPageSpy.and.returnValue(true);
    editorTabContextSpy.and.returnValue('preview');
    vpsSpy.and.returnValue('contentId');
    ttacSpy.and.returnValue('undefined');

    expect(component.getActiveContentId()).toBe('contentId');

    // Exploration player page.
    explorationPlayerPageSpy.and.returnValue(true);
    vpsSpy.and.returnValue('contentId');
    ttacSpy.and.returnValue('undefined');

    expect(component.getActiveContentId()).toBe('contentId');
  }));

  it('should be able to decode HTML string', () => {
    let htmlString = '&quot;Hello world, this is a sample string!&quot';
    let expectedDecodedString = '"Hello world, this is a sample string!"';
    let decodedString = component.decodeHtmlEntities(htmlString);

    expect(decodedString).toBe(expectedDecodedString);
  });

  it('should parse latex expressions successfully', () => {
    let latexString = '\\frac{3}{4} + \\frac{5}{8}';
    let expectedString = '3/4 + 5/8';
    let parsedString = component.parseAndConvertLatex(latexString);
    expect(parsedString).toBe(expectedString);
  });

  it('should be able to get readable text from text node', () => {
    let node = document.createElement('p');
    // eslint-disable-next-line oppia/no-inner-html
    node.innerHTML = 'Hello world';
    let expectedString = 'Hello world';
    let readableText = component.getReadableTextFromNode(node.childNodes[0]);
    expect(readableText).toBe(expectedString);
  });

  it('should be able to get readable text from non-interactive link node', () => {
    let node = document.createElement('p');
    // eslint-disable-next-line oppia/no-inner-html
    node.innerHTML =
      '<oppia-noninteractive-link ' +
      'url-with-value="&quot;https://oppia.org&quot;" ' +
      'text-with-value="&quot;Oppia&quot;">' +
      '</oppia-noninteractive-link>';
    let expectedString = 'Oppia';
    let readableText = component.decodeHtmlEntities(
      component.getReadableTextFromNode(node.childNodes[0])
    );
    expect(readableText).toBe(expectedString);
  });

  it('should return empty string when link node has no text-with-value attribute', () => {
    const node = document.createElement('oppia-noninteractive-link');

    expect(component.getReadableTextFromNode(node)).toBe('');
  });

  it('should be able to get empty text from div node', () => {
    let node = document.createElement('div');
    // eslint-disable-next-line oppia/no-inner-html
    node.innerHTML =
      '<oppia-noninteractive-image ' +
      'alt-with-value="Oppia Arabic Blogpost Graphic" ' +
      'caption-with-value="&amp;quot;&amp;quot;" ' +
      'filepath-with-value="&amp;quot;' +
      'blog_post_image_height_326_width_490.svg&amp;quot;">' +
      '</oppia-noninteractive-image>';
    let expectedString = '';
    let readableText = component.decodeHtmlEntities(
      component.getReadableTextFromNode(node.childNodes[0])
    );
    expect(readableText).toBe(expectedString);
  });

  it('should be able to get readable text from non-interactive math node', () => {
    let node = document.createElement('p');
    // eslint-disable-next-line oppia/no-inner-html
    node.innerHTML =
      '<oppia-noninteractive-math math_content-with-value="' +
      '{&amp;quot;raw_latex&amp;quot;:&amp;quot;x^2 + y^2 = z^2&amp;' +
      'quot;,&amp;quot;svg_filename&amp;quot;:&amp;quot;' +
      'mathImg_20250120_160257_55t4cfik6h_height_2d85_width_12d757_verti' +
      'cal_0d715.svg&amp;quot;}" ng-version="11.2.14">' +
      '</oppia-noninteractive-math>';
    let expectedString = 'x^2 + y^2 = z^2';
    let readableText = component.getReadableTextFromNode(node.childNodes[0]);
    expect(readableText).toBe(expectedString);
  });

  it('should return empty string when math node has no math_content-with-value attribute', () => {
    const node = document.createElement('oppia-noninteractive-math');

    expect(component.getReadableTextFromNode(node)).toBe('');
  });

  it('should return empty string when math node has no math_content-with-value attribute', () => {
    const node = document.createElement('oppia-noninteractive-math');

    expect(component.getReadableTextFromNode(node)).toBe('');
  });

  it('should return empty string when math node has non-string raw_latex', () => {
    let node = document.createElement('p');
    // eslint-disable-next-line oppia/no-inner-html
    node.innerHTML =
      '<oppia-noninteractive-math math_content-with-value="' +
      '{&amp;quot;svg_filename&amp;quot;:&amp;quot;' +
      'mathImg_20250120_160257_55t4cfik6h_height_2d85_width_12d757_verti' +
      'cal_0d715.svg&amp;quot;}" ng-version="11.2.14">' +
      '</oppia-noninteractive-math>';

    expect(component.getReadableTextFromNode(node.childNodes[0])).toBe('');
  });

  it('should return space character for unknown tag', () => {
    let node = document.createElement('span');
    // eslint-disable-next-line oppia/no-inner-html
    node.innerHTML = ' ';
    let expectedString = ' ';
    let readableText = component.getReadableTextFromNode(node.childNodes[0]);
    expect(readableText).toBe(expectedString);
  });

  it('should not change bg highlight color when prev and current element are same during voiceover playback', fakeAsync(() => {
    spyOn(
      component,
      'isManualVoiceoverAvailableForActiveContent'
    ).and.returnValue(false);
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
    let audioPlayingSpy = spyOn(audioplayerService, 'isPlaying');
    audioPlayingSpy.and.returnValue(true);

    component.highlightIdToSentenceText = {
      highlightBlock1: 'Hello world',
    };

    let document = TestBed.inject(DOCUMENT);
    let previousElement = document.createElement('p');
    // eslint-disable-next-line oppia/no-inner-html
    previousElement.innerHTML = 'Hello world';
    previousElement.style.backgroundColor =
      component.backgroundColorOfHighlightedSentence;

    component.previousHighlightedElementId = 'highlightBlock1';

    spyOn(
      automaticVoiceoverHighlightService,
      'getCurrentSentenceIdToHighlight'
    ).and.returnValue('highlightBlock1');

    spyOn(document, 'getElementById').and.returnValue(previousElement);

    component.highlightSentenceDuringVoiceoverPlay();

    let highlightedElement = document.getElementById('highlightBlock1');
    expect((highlightedElement as HTMLElement).style.backgroundColor).toBe(
      'rgb(243, 209, 64)'
    );
  }));

  it('should remove previous highlight element if current element is not found', fakeAsync(() => {
    spyOn(
      component,
      'isManualVoiceoverAvailableForActiveContent'
    ).and.returnValue(false);
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
    let audioPlayingSpy = spyOn(audioplayerService, 'isPlaying');
    audioPlayingSpy.and.returnValue(true);

    component.highlightIdToSentenceText = {
      highlightBlock2: 'New element',
    };

    let document = TestBed.inject(DOCUMENT);

    let previousElement = document.createElement('span');
    // eslint-disable-next-line oppia/no-inner-html
    previousElement.innerHTML = 'Hello world';
    previousElement.style.backgroundColor =
      component.backgroundColorOfHighlightedSentence;

    component.previousHighlightedElementId = 'highlightBlock1';

    spyOn(
      automaticVoiceoverHighlightService,
      'getCurrentSentenceIdToHighlight'
    ).and.returnValue('highlightBlock2');

    spyOn(
      automaticVoiceoverHighlightService,
      'getUnmodifiedSentenceByHighlightId'
    ).and.callFake((className: string) => {
      if (className === 'highlightBlock1') {
        return 'Hello world';
      } else if (className === 'highlightBlock2') {
        return 'New element';
      }
      return null;
    });

    spyOn(document, 'getElementsByClassName').and.callFake(
      (className: string) => {
        if (className === 'highlightBlock1') {
          return createElementCollection([previousElement]);
        }
        return createElementCollection([]);
      }
    );

    component.highlightSentenceDuringVoiceoverPlay();

    expect(
      (document.getElementsByClassName('highlightBlock1')[0] as HTMLElement)
        .style.backgroundColor
    ).toBe('');
  }));

  it(
    'should highlight the current element and remove highlighting from ' +
      'previous element during voiceover playback',
    fakeAsync(() => {
      spyOn(
        component,
        'isManualVoiceoverAvailableForActiveContent'
      ).and.returnValue(false);
      spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
      let audioPlayingSpy = spyOn(audioplayerService, 'isPlaying');
      audioPlayingSpy.and.returnValue(true);

      component.highlightIdToSentenceText = {
        highlightBlock2: 'New element',
      };

      let document = TestBed.inject(DOCUMENT);

      let previousElement = document.createElement('span');
      // eslint-disable-next-line oppia/no-inner-html
      previousElement.innerHTML = 'Hello world';
      previousElement.style.backgroundColor =
        component.backgroundColorOfHighlightedSentence;

      let currentElement = document.createElement('span');
      // eslint-disable-next-line oppia/no-inner-html
      currentElement.innerHTML = 'New element';
      currentElement.style.backgroundColor = '';

      component.previousHighlightedElementId = 'highlightBlock1';

      spyOn(
        automaticVoiceoverHighlightService,
        'getCurrentSentenceIdToHighlight'
      ).and.returnValue('highlightBlock2');

      spyOn(
        automaticVoiceoverHighlightService,
        'getUnmodifiedSentenceByHighlightId'
      ).and.callFake((className: string) => {
        if (className === 'highlightBlock1') {
          return 'Hello world';
        } else if (className === 'highlightBlock2') {
          return 'New element';
        }
        return null;
      });

      spyOn(document, 'getElementsByClassName').and.callFake(
        (className: string) => {
          if (className === 'highlightBlock1') {
            return createElementCollection([previousElement]);
          } else if (className === 'highlightBlock2') {
            return createElementCollection([currentElement]);
          }
          return createElementCollection([]);
        }
      );

      component.highlightSentenceDuringVoiceoverPlay();

      expect(
        (document.getElementsByClassName('highlightBlock1')[0] as HTMLElement)
          .style.backgroundColor
      ).toBe('');

      expect(
        (document.getElementsByClassName('highlightBlock2')[0] as HTMLElement)
          .style.backgroundColor
      ).toBe('rgb(243, 209, 64)');
      expect(component.previousHighlightedElementId).toBe('highlightBlock2');
    })
  );

  it('should remove highlight when audio is not playing', fakeAsync(() => {
    spyOn(
      component,
      'isManualVoiceoverAvailableForActiveContent'
    ).and.returnValue(false);
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
    let audioPlayingSpy = spyOn(audioplayerService, 'isPlaying');
    audioPlayingSpy.and.returnValue(false);

    let document = TestBed.inject(DOCUMENT);
    let previousElement = document.createElement('p');
    // eslint-disable-next-line oppia/no-inner-html
    previousElement.innerHTML = 'Hello world';
    previousElement.style.backgroundColor =
      component.backgroundColorOfHighlightedSentence;

    component.previousHighlightedElementId = 'highlightBlock1';

    spyOn(
      automaticVoiceoverHighlightService,
      'getCurrentSentenceIdToHighlight'
    ).and.returnValue('highlightBlock1');

    spyOn(document, 'getElementsByClassName').and.returnValue(
      createElementCollection([previousElement])
    );

    component.highlightSentenceDuringVoiceoverPlay();

    expect(
      (document.getElementsByClassName('highlightBlock1')[0] as HTMLElement)
        .style.backgroundColor
    ).toBe('');
  }));

  it('should return null when className is undefined', () => {
    expect(
      component.getElementMatchingClassAndTextContent(undefined)
    ).toBeNull();
  });

  it('should not highlight sentence when manual voiceover is available in player page', () => {
    component.previousHighlightedElementId = undefined;
    spyOn(
      component,
      'isManualVoiceoverAvailableForActiveContent'
    ).and.returnValue(true);
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
    component.highlightSentenceDuringVoiceoverPlay();
    // No updates were made to the previously highlighted element ID.
    expect(component.previousHighlightedElementId).toBe(undefined);
  });

  it('should not highlight sentence when manual voiceover is playing in editor page', () => {
    component.previousHighlightedElementId = undefined;
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(false);
    let audioPlayingSpy = spyOn(audioplayerService, 'isPlaying');
    audioPlayingSpy.and.returnValue(true);
    voiceoverPlayerService.isAutomaticVoiceoverPlaying = false;

    component.highlightSentenceDuringVoiceoverPlay();
    // No updates were made to the previously highlighted element ID.
    expect(component.previousHighlightedElementId).toBe(undefined);
  });

  it('should be able to return manual voiceover status correctly', () => {
    const voiceover = {
      filename: 'a.mp3',
      file_size_bytes: 200000,
      needs_update: false,
      duration_secs: 10.0,
    };
    let contentIdToVoiceoversMapping = {
      content0: {
        manual: voiceover,
        auto: voiceover,
      },
    };
    const entityVoiceoversBackendDict: EntityVoiceoversBackendDict = {
      entity_id: 'exp_1',
      entity_type: 'exploration',
      entity_version: 1,
      language_accent_code: 'en-US',
      voiceovers_mapping: contentIdToVoiceoversMapping,
      automated_voiceovers_audio_offsets_msecs: {},
    };
    const entityVoiceovers = EntityVoiceovers.createFromBackendDict(
      entityVoiceoversBackendDict
    );

    spyOn(component, 'getActiveContentId').and.returnValue('content0');
    spyOn(entityVoiceoversService, 'getActiveEntityVoiceovers').and.returnValue(
      entityVoiceovers
    );

    expect(component.isManualVoiceoverAvailableForActiveContent()).toBe(true);
  });

  it('should return true when page context is subtopic_preview', () => {
    spyOn(pageContextService, 'getSubtopicPreviewIsOpen').and.returnValue(true);
    const result = component.isSolutionCollapsedForWorkedexample();
    expect(result).toBe(true);
  });

  it('should return true when page context is studyguide', () => {
    spyOn(pageContextService, 'getPageContext').and.returnValue('studyguide');
    const result = component.isSolutionCollapsedForWorkedexample();
    expect(result).toBe(true);
  });

  it('should return false when page context is neither topic_editor nor studyguide', () => {
    spyOn(pageContextService, 'getPageContext').and.returnValue(
      'exploration_player'
    );
    const result = component.isSolutionCollapsedForWorkedexample();
    expect(result).toBe(false);
  });

  it('should return false for excluded interactive tags in editor mode', () => {
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(false);

    const excludedTopLevelTags = [
      'OPPIA-INTERACTIVE-DRAG-AND-DROP-SORT-INPUT',
      'OPPIA-INTERACTIVE-MULTIPLE-CHOICE-INPUT',
      'OPPIA-INTERACTIVE-ITEM-SELECTION-INPUT',
    ];

    excludedTopLevelTags.forEach(tagName => {
      component.topLevelHtmlNodename = tagName;
      expect(component.shouldHighlightContent()).toBe(false);
    });
  });

  it('should return true for non-excluded tags in editor mode', () => {
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(false);

    component.topLevelHtmlNodename = 'P';

    expect(component.shouldHighlightContent()).toBe(true);
  });

  it('should return true for content section in player or preview mode', () => {
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
    spyOn(component, 'getActiveContentId').and.returnValue('content_0');

    component.rteStringContext = 'content';

    expect(component.shouldHighlightContent()).toBe(true);
  });

  it('should return false for content section with non-content context in player or preview mode', () => {
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
    spyOn(component, 'getActiveContentId').and.returnValue('content_0');

    component.rteStringContext = 'feedback';

    expect(component.shouldHighlightContent()).toBe(false);
  });

  it('should return true for default outcome feedback section in player or preview mode', () => {
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
    spyOn(component, 'getActiveContentId').and.returnValue('default_outcome_1');

    component.rteStringContext = 'feedback';

    expect(component.shouldHighlightContent()).toBe(true);
  });

  it('should return true for feedback section in supplemental card context in player or preview mode', () => {
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
    spyOn(component, 'getActiveContentId').and.returnValue('feedback_2');

    component.rteStringContext = 'supplemental-card';

    expect(component.shouldHighlightContent()).toBe(true);
  });

  it('should return false for feedback section with content context in player or preview mode', () => {
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
    spyOn(component, 'getActiveContentId').and.returnValue('feedback_2');

    component.rteStringContext = 'content';

    expect(component.shouldHighlightContent()).toBe(false);
  });

  it('should return false for unknown section in player or preview mode', () => {
    spyOn(component, 'isInPlayerOrPreviewPage').and.returnValue(true);
    spyOn(component, 'getActiveContentId').and.returnValue('hint_0');

    component.rteStringContext = 'content';

    expect(component.shouldHighlightContent()).toBe(false);
  });

  it('should return null when getting element matching class and text content with undefined classname', () => {
    expect(
      component.getElementMatchingClassAndTextContent(undefined)
    ).toBeNull();
  });

  it('should not create a portal for unknown oppia-noninteractive component selector', fakeAsync(() => {
    const mockNode = new OppiaRteNode('oppia-noninteractive-image');
    // Override the readonly selector property to simulate an unknown
    // component selector that is not in the supported component map.
    Object.defineProperty(mockNode, 'selector', {
      value: 'oppia-noninteractive-unknown',
      writable: false,
      configurable: true,
    });
    mockNode.children = [];

    spyOn(rteParserService, 'constructFromDomParser').and.returnValue(mockNode);
    spyOn(component, 'isHighlightSentencesFeatureEnabled').and.returnValue(
      false
    );

    component.rteString = '<p>test</p>';
    const changes: SimpleChanges = {
      rteString: {
        previousValue: '',
        currentValue: '<p>test</p>',
        firstChange: true,
        isFirstChange: () => true,
      },
    };

    component.ngOnChanges(changes);
    tick(100);

    expect(mockNode.portal).toBeUndefined();
    discardPeriodicTasks();
  }));
});
