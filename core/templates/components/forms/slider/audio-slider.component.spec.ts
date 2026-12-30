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
 * @fileoverview Unit tests for audio slider component.
 */

import {NO_ERRORS_SCHEMA, SimpleChange} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {AudioSliderComponent} from './audio-slider.component';

describe('Audio Slider Component', () => {
  let fixture: ComponentFixture<AudioSliderComponent>;
  let component: AudioSliderComponent;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [AudioSliderComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(waitForAsync(() => {
    fixture = TestBed.createComponent(AudioSliderComponent);
    component = fixture.componentInstance;
  }));

  it('should emit value and end sliding when slider value changes', fakeAsync(() => {
    const valueChangeSpy = spyOn(component.valueChange, 'emit');
    const slidingSpy = spyOn(component.slidingStateChange, 'emit');
    const eventPayload = {value: 5};
    component.onSlideStart();
    expect(slidingSpy).toHaveBeenCalledWith(true);

    component.onSlideInput({value: 3});
    expect(component.value).toBe(3);

    component.setDuration(eventPayload);
    expect(slidingSpy).toHaveBeenCalledWith(false);
    expect(valueChangeSpy).toHaveBeenCalledWith(eventPayload);
  }));

  it('should finish an unchanged gesture outside the slider', fakeAsync(() => {
    fixture.detectChanges();
    const slidingSpy = spyOn(component.slidingStateChange, 'emit');
    const valueSpy = spyOn(component.valueChange, 'emit');
    component.onSlideStart();
    component.onSlideStart();
    window.dispatchEvent(new Event('pointerup'));
    expect(slidingSpy.calls.allArgs()).toEqual([[true]]);
    tick(0);
    expect(slidingSpy.calls.allArgs()).toEqual([[true], [false]]);
    expect(valueSpy).not.toHaveBeenCalled();

    component.onSlideStart();
    window.dispatchEvent(new Event('pointercancel'));
    tick(0);
    expect(slidingSpy.calls.allArgs()).toEqual([
      [true],
      [false],
      [true],
      [false],
    ]);
  }));

  it('should emit valueChange before ending slide when pointerup precedes change', fakeAsync(() => {
    fixture.detectChanges();
    const order: string[] = [];
    component.slidingStateChange.subscribe((v: boolean) =>
      order.push(`slide:${v}`)
    );
    component.valueChange.subscribe((e: {value: number}) =>
      order.push(`value:${e.value}`)
    );

    component.onSlideStart();
    window.dispatchEvent(new Event('pointerup'));
    expect(order).toEqual(['slide:true']);

    component.setDuration({value: 12});
    tick(0);
    expect(order).toEqual(['slide:true', 'value:12', 'slide:false']);
  }));

  it('should not paint a buffer when the native range list is empty', () => {
    component.max = 100;
    component.buffered = 50;
    component.bufferedRanges = [];
    component.ngOnChanges({
      bufferedRanges: new SimpleChange([[0, 50]], [], false),
    });
    expect(component.bufferedRangeStyles).toEqual([]);
  });

  it('should calculate buffered percentage correctly', () => {
    component.max = 0;
    component.buffered = 10;
    component.ngOnChanges({
      max: new SimpleChange(undefined, 0, true),
      buffered: new SimpleChange(0, 10, true),
    });
    expect(component.bufferedPercentage).toBe(0);

    component.max = 100;
    component.buffered = 45;
    component.ngOnChanges({
      max: new SimpleChange(0, 100, false),
      buffered: new SimpleChange(10, 45, false),
    });
    expect(component.bufferedPercentage).toBe(45);

    component.buffered = 150;
    component.ngOnChanges({
      buffered: new SimpleChange(45, 150, false),
    });
    expect(component.bufferedPercentage).toBe(100);

    component.buffered = -10;
    component.ngOnChanges({
      buffered: new SimpleChange(150, -10, false),
    });
    expect(component.bufferedPercentage).toBe(0);
    expect(component.bufferedRangeStyles).toEqual([]);
  });

  it('should render disjoint buffered ranges without filling unbuffered gaps', () => {
    component.max = 200;
    component.bufferedRanges = [
      [0, 20],
      [140, 180],
    ];
    component.ngOnChanges({
      max: new SimpleChange(undefined, 200, true),
      bufferedRanges: new SimpleChange(
        undefined,
        component.bufferedRanges,
        true
      ),
    });

    expect(component.bufferedRangeStyles).toEqual([
      {leftPercent: 0, widthPercent: 10},
      {leftPercent: 70, widthPercent: 20},
    ]);

    component.dir = 'rtl';
    fixture.detectChanges();
    const bars = Array.from(
      fixture.nativeElement.querySelectorAll('.oppia-audio-slider-buffered')
    ) as HTMLElement[];
    expect(bars.length).toBe(2);
    expect(bars[0].style.right).toBe('0%');
    expect(bars[0].style.left).toBe('');
    expect(bars[1].style.right).toBe('70%');
    expect(bars[1].style.left).toBe('');
  });
});
