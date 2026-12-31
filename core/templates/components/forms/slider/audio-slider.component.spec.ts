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

import {TestbedHarnessEnvironment} from '@angular/cdk/testing/testbed';
import {MatSliderModule} from '@angular/material/slider';
import {MatSliderThumbHarness} from '@angular/material/slider/testing';
import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {AudioSliderComponent} from './audio-slider.component';

describe('Audio Slider Component', () => {
  let fixture: ComponentFixture<AudioSliderComponent>;
  let component: AudioSliderComponent;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [AudioSliderComponent],
      imports: [MatSliderModule],
    }).compileComponents();
  }));

  beforeEach(waitForAsync(() => {
    fixture = TestBed.createComponent(AudioSliderComponent);
    component = fixture.componentInstance;
  }));

  it('should emit the new duration when the thumb changes', async () => {
    component.value = 0;
    component.max = 10;
    const valueChangeSpy = spyOn(component.valueChange, 'emit');
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const thumb = await loader.getHarness(MatSliderThumbHarness);

    await thumb.setValue(5);

    expect(valueChangeSpy).toHaveBeenCalledWith({value: 5});
  });
});
