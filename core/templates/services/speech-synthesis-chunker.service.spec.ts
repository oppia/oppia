// Copyright 2017 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for SpeechSynthesisChunkerService.
 */

import {TestBed, fakeAsync, flush} from '@angular/core/testing';

import {SpeechSynthesisChunkerService} from 'services/speech-synthesis-chunker.service';

describe('Speech Synthesis Chunker Service', () => {
  let speechSynthesisChunkerService: SpeechSynthesisChunkerService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SpeechSynthesisChunkerService],
    });

    speechSynthesisChunkerService = TestBed.inject(
      SpeechSynthesisChunkerService
    );
  });

  describe('formatLatexToSpeakableText', () => {
    it('should properly convert subtraction in LaTeX to speakable text', () => {
      var latex1 = '5 - 3';
      var latex2 = 'i - j';
      var speakableLatex1 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex1);
      var speakableLatex2 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex2);
      expect(speakableLatex1).toEqual('5 minus 3');
      expect(speakableLatex2).toEqual('i minus j');
    });

    it('should properly convert fractions in LaTeX to speakable text', () => {
      var latex1 = '\\\\frac{2}{3}';
      var latex2 = '\\\\frac{abc}{xyz}';
      var latex3 = '\\\\frac{3n}{5}';
      var latex4 = '\\\\frac{ijk}{5xy}';
      var speakableLatex1 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex1);
      var speakableLatex2 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex2);
      var speakableLatex3 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex3);
      var speakableLatex4 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex4);
      expect(speakableLatex1).toEqual('2 over 3');
      expect(speakableLatex2).toEqual(
        'open group a b c close group over open group x y z close group'
      );
      expect(speakableLatex3).toEqual('open group 3 n close group over 5');
      expect(speakableLatex4).toEqual(
        'open group i j k close group over open group 5 x y close group'
      );
    });

    it('should preserve every term in multiple fractions and equations', () => {
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(
          '\\frac{1}{2} + \\frac{1}{4}'
        )
      ).toEqual('1 over 2 plus 1 over 4');
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(
          '\\frac{3}{4} = 0.75'
        )
      ).toEqual('3 over 4 equals 0.75');
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(
          'c_1 = -(1/a_1 + 1/a_2 + ... + 1/a_n)'
        )
      ).toEqual(
        'c subscript 1 equals minus open parenthesis 1 over a subscript 1 ' +
          'plus 1 over a subscript 2 plus and so on plus ' +
          '1 over a subscript n close parenthesis'
      );
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(
          '\\left(\\frac{1}{a_1} + \\frac{1}{a_2} + ' +
            '\\ldots + \\frac{1}{a_n}\\right)'
        )
      ).toEqual(
        'open parenthesis 1 over open group a subscript 1 close group ' +
          'plus 1 over open group a subscript 2 close group plus and so on ' +
          'plus 1 over open group a subscript n close group close parenthesis'
      );
    });

    it('should describe multiplication and division commands', () => {
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(
          '2 \\times 3 = 6'
        )
      ).toEqual('2 times 3 equals 6');
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(
          '6 \\div 3 = 2'
        )
      ).toEqual('6 divided by 3 equals 2');
    });

    it('should keep compound fraction terms and exponents grouped', () => {
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(
          '\\frac{1 + x}{\\frac{2}{3}}'
        )
      ).toEqual(
        'start fraction numerator open group 1 plus x close group ' +
          'denominator open group 2 over 3 close group end fraction'
      );
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(
          'x^{n+1} + y^2'
        )
      ).toEqual(
        'x to the power of open group n plus 1 close group end power ' +
          'plus y squared'
      );
    });

    it('should retain raw LaTeX for unsupported or malformed input', () => {
      const unsupportedLatex = '\\int_0^1 x';
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(
          unsupportedLatex
        )
      ).toEqual(unsupportedLatex);
      const malformedLatex = '\\frac{1}';
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(malformedLatex)
      ).toEqual(malformedLatex);
      const indexedRoot = '\\sqrt[3]{8}';
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText(indexedRoot)
      ).toEqual(indexedRoot);
    });

    it('should not misread unbraced numeric arguments', () => {
      const math = speechSynthesisChunkerService;
      expect(math.formatLatexToSpeakableText('\\sqrt12')).toEqual('\\sqrt12');
      expect(math.formatLatexToSpeakableText('x^12')).toEqual('x^12');
      expect(math.formatLatexToSpeakableText('x_12')).toEqual('x_12');
      expect(math.formatLatexToSpeakableText('\\sqrt2')).toEqual(
        'the square root of 2'
      );
      expect(math.formatLatexToSpeakableText('\\sqrt{12}')).toEqual(
        'the square root of 12'
      );
      expect(math.formatLatexToSpeakableText('x^{12}')).toEqual(
        'x to the power of 12'
      );
    });

    it('should preserve the boundaries of braced arguments', () => {
      const math = speechSynthesisChunkerService;
      expect(math.formatLatexToSpeakableText('\\sqrt{xy}')).toEqual(
        'the square root of open group x y close group'
      );
      expect(math.formatLatexToSpeakableText('\\sqrt{x}y')).toEqual(
        'the square root of x y'
      );
      expect(math.formatLatexToSpeakableText('x^{ab}c')).toEqual(
        'x to the power of open group a b close group c'
      );
      expect(math.formatLatexToSpeakableText('x^{abc}')).toEqual(
        'x to the power of open group a b c close group'
      );
    });

    it('should skip spacing and sizing commands before trig arguments', () => {
      const math = speechSynthesisChunkerService;
      expect(math.formatLatexToSpeakableText('\\sin x')).toEqual(
        'the sine of x'
      );
      expect(math.formatLatexToSpeakableText('\\sin\\,x')).toEqual(
        'the sine of x'
      );
      expect(math.formatLatexToSpeakableText('\\sin\\left(x\\right)')).toEqual(
        'the sine of open parenthesis x close parenthesis'
      );
      expect(math.formatLatexToSpeakableText('\\sin\\,')).toEqual('\\sin\\,');
    });

    it('should handle braced groups, compound roots, and unmatched braces', () => {
      const math = speechSynthesisChunkerService;
      expect(math.formatLatexToSpeakableText('{a + b}')).toEqual(
        'open group a plus b close group'
      );
      expect(math.formatLatexToSpeakableText('{a + b')).toEqual('{a + b');
      expect(math.formatLatexToSpeakableText('a + b}')).toEqual('a + b}');
      expect(math.formatLatexToSpeakableText('\\sqrt{x + 1}')).toEqual(
        'the square root of open group x plus 1 close group end root'
      );
    });

    it('should read full numeric arguments of trigonometric functions', () => {
      const math = speechSynthesisChunkerService;
      const cases: [string, string][] = [
        ['\\sin 90', 'the sine of 90'],
        ['\\sin{90}', 'the sine of 90'],
        ['\\cos 0.5', 'the cosine of 0.5'],
        ['\\cos{0.5}', 'the cosine of 0.5'],
        ['\\tan 45', 'the tangent of 45'],
        ['\\tan{45}', 'the tangent of 45'],
        ['\\sin90', 'the sine of 90'],
        ['\\cos .5', 'the cosine of .5'],
        ['\\tan\\,45', 'the tangent of 45'],
        ['\\sin 0', 'the sine of 0'],
        ['\\cos 2', 'the cosine of 2'],
        ['\\sin -90', 'the sine of minus 90'],
        ['\\sin 90 + x^2', 'the sine of 90 plus x squared'],
        ['\\sin 90 + \\sqrt12', '\\sin 90 + \\sqrt12'],
        ['\\cos 0.5 + x^12', '\\cos 0.5 + x^12'],
        ['\\tan 45 + x_12', '\\tan 45 + x_12'],
      ];
      cases.forEach(([latex, expected]) => {
        expect(math.formatLatexToSpeakableText(latex)).toEqual(expected);
      });
    });

    it('should properly convert square roots in LaTeX to speakable text', () => {
      var latex1 = '\\\\sqrt{3}';
      var latex2 = '\\\\sqrt{xy}';
      var speakableLatex1 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex1);
      var speakableLatex2 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex2);
      expect(speakableLatex1).toEqual('the square root of 3');
      expect(speakableLatex2).toEqual(
        'the square root of open group x y close group'
      );
    });

    it('should properly convert exponents in LaTeX to speakable text', () => {
      var latex1 = 'x ^ 2';
      var latex2 = '42 ^ 4';
      var latex3 = 'x ^ {62}';
      var latex4 = '3n ^ 4x';
      var speakableLatex1 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex1);
      var speakableLatex2 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex2);
      var speakableLatex3 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex3);
      var speakableLatex4 =
        speechSynthesisChunkerService.formatLatexToSpeakableText(latex4);
      expect(speakableLatex1).toEqual('x squared');
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText('x^{2}')
      ).toEqual('x squared');
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText('x^{3}')
      ).toEqual('x cubed');
      expect(
        speechSynthesisChunkerService.formatLatexToSpeakableText('x = 11')
      ).toEqual('x equals 11');
      expect(speakableLatex2).toEqual('42 to the power of 4');
      expect(speakableLatex3).toEqual('x to the power of 62');
      expect(speakableLatex4).toEqual('3 n to the power of 4 x');
    });

    it(
      'should properly convert trigonometric functions in LaTeX to ' +
        'speakable text',
      () => {
        var latex1 = '\\\\sin{90}';
        var latex2 = '\\\\cos{0}';
        var latex3 = '\\\\tan{uv}';
        var speakableLatex1 =
          speechSynthesisChunkerService.formatLatexToSpeakableText(latex1);
        var speakableLatex2 =
          speechSynthesisChunkerService.formatLatexToSpeakableText(latex2);
        var speakableLatex3 =
          speechSynthesisChunkerService.formatLatexToSpeakableText(latex3);
        expect(speakableLatex1).toEqual('the sine of 90');
        expect(speakableLatex2).toEqual('the cosine of 0');
        expect(speakableLatex3).toEqual(
          'the tangent of open group u v close group'
        );
      }
    );
  });

  describe('convertToSpeakableText', () => {
    it(
      'should properly convert the raw_latex-with-value attribute to' +
        ' speakable text',
      () => {
        const html =
          '<oppia-noninteractive-math math_content-with-value="{&amp;quot;' +
          'raw_latex&amp;quot;:&amp;quot;5-1&amp;quot;,&amp;quot;svg_filename&' +
          'amp;quot;:&amp;quot;&amp;quot;}"></oppia-noninteractive-math>' +
          '<li>Speech</li>' +
          '<li>Text</li>';

        expect(speechSynthesisChunkerService.convertToSpeakableText(html)).toBe(
          '5 minus 1 Speech. Text. '
        );
      }
    );

    it(
      'should properly convert the text-with-value attribute to' +
        ' speakable text',
      () => {
        const html =
          '<oppia-noninteractive-link text-with-value="Testing&quot;">' +
          '</oppia-noninteractive-link>' +
          '<li>"Speech"</li>' +
          '<li>Text</li>';

        expect(speechSynthesisChunkerService.convertToSpeakableText(html)).toBe(
          'Testing Speech. Text. '
        );
      }
    );
  });

  describe('speak', function () {
    const MockSpeechSynthesisUtteranceConstructor = SpeechSynthesisUtterance;
    class MockSpeechSynthesisUtterance implements SpeechSynthesisUtterance {
      lang: string = '';
      pitch: number = 1;
      rate: number = 1;
      text: string = '';
      voice: SpeechSynthesisVoice | null = null;
      volume: number = 1;
      onboundary:
        | ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisEvent) => void)
        | null = null;

      onend:
        | ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisEvent) => void)
        | null = null;

      onerror:
        | ((
            this: SpeechSynthesisUtterance,
            ev: SpeechSynthesisErrorEvent
          ) => void)
        | null = null;

      onmark:
        | ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisEvent) => void)
        | null = null;

      onpause:
        | ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisEvent) => void)
        | null = null;

      onresume:
        | ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisEvent) => void)
        | null = null;

      onstart:
        | ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisEvent) => void)
        | null = null;

      addEventListener(
        type: string,
        listener: EventListenerOrEventListenerObject
      ): void {
        if (type === 'end' && typeof listener === 'function') {
          this.onend = listener as (
            this: SpeechSynthesisUtterance,
            ev: SpeechSynthesisEvent
          ) => void;
        }
      }

      removeEventListener(): void {}
      dispatchEvent(): boolean {
        return true;
      }
    }

    beforeEach(() => {
      spyOn(window, 'SpeechSynthesisUtterance').and.returnValues(
        new MockSpeechSynthesisUtterance(),
        new MockSpeechSynthesisUtterance()
      );
    });

    it('should not speak when chunk is too short', () => {
      const speakSpy = spyOn(window.speechSynthesis, 'speak').and.callFake(
        function (utterance: SpeechSynthesisUtterance) {
          utterance.onend?.(
            new SpeechSynthesisEvent('end', {
              utterance,
              charIndex: 0,
              elapsedTime: 0,
              name: '',
            })
          );
        }
      );
      const speechSynthesisUtterance =
        new MockSpeechSynthesisUtteranceConstructor('a');
      const callbackSpy = jasmine.createSpy('callback');
      speechSynthesisChunkerService.speak(
        speechSynthesisUtterance,
        callbackSpy
      );

      expect(callbackSpy).toHaveBeenCalled();
      expect(speakSpy).not.toHaveBeenCalled();
    });

    it('should not speak when chunk is a falsy value', () => {
      const speakSpy = spyOn(window.speechSynthesis, 'speak').and.callFake(
        function (utterance: SpeechSynthesisUtterance) {
          utterance.onend?.({} as SpeechSynthesisEvent);
        }
      );
      const speechSynthesisUtterance =
        new MockSpeechSynthesisUtteranceConstructor('');
      const callbackSpy = jasmine.createSpy('callback');
      speechSynthesisChunkerService.speak(
        speechSynthesisUtterance,
        callbackSpy
      );

      expect(callbackSpy).toHaveBeenCalled();
      expect(speakSpy).not.toHaveBeenCalled();
    });

    it('should speak two phrases at a time', fakeAsync(() => {
      const speakSpy = spyOn(window.speechSynthesis, 'speak').and.callFake(
        function (utterance: SpeechSynthesisUtterance) {
          utterance.onend?.({} as SpeechSynthesisEvent);
        }
      );

      const speechSynthesisUtterance =
        new MockSpeechSynthesisUtteranceConstructor(
          'Value inside utterance for testing purposes.' +
            ' This is the next chunk'
        );
      const callbackSpy = jasmine.createSpy('callback');
      speechSynthesisChunkerService.speak(
        speechSynthesisUtterance,
        callbackSpy
      );

      // Wait for 2 setTimeout calls to finished because there are
      // two chuncks in speechSynthesisUtterance.
      flush(2);

      expect(callbackSpy).toHaveBeenCalled();
      expect(speakSpy).toHaveBeenCalledTimes(2);
    }));

    it('should speak only one phrase when cancel is requested', fakeAsync(() => {
      const speakSpy = spyOn(window.speechSynthesis, 'speak').and.callFake(
        function (utterance: SpeechSynthesisUtterance) {
          utterance.onend?.({} as SpeechSynthesisEvent);
        }
      );
      const speechSynthesisUtterance =
        new MockSpeechSynthesisUtteranceConstructor(
          'Value inside utterance for testing purposes.' +
            ' This is the next chunk'
        );
      const callbackSpy = jasmine.createSpy('callback');
      speechSynthesisChunkerService.speak(
        speechSynthesisUtterance,
        callbackSpy
      );
      speechSynthesisChunkerService.cancel();

      // Wait for 1 setTimeout call to finished.
      flush(1);

      expect(callbackSpy).not.toHaveBeenCalled();
      expect(speakSpy).toHaveBeenCalledTimes(1);
    }));
  });
});
