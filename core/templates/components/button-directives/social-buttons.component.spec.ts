// Copyright 2022 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for SocialButtonsComponent
 */

import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {MockTranslatePipe} from 'tests/unit-test-utils';
import {SocialButtonsComponent} from './social-buttons.component';

describe('SocialButtonsComponent', () => {
  let fixture: ComponentFixture<SocialButtonsComponent>;
  let component: SocialButtonsComponent;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [SocialButtonsComponent, MockTranslatePipe],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(SocialButtonsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should render the follow-us heading', () => {
    const nativeElement: HTMLElement = fixture.nativeElement;
    const heading = nativeElement.querySelector('.oppia-follow-us p');

    expect(heading?.textContent?.trim()).toBe('I18N_FOOTER_FOLLOW_US');
  });

  it('should render the social media links so they open in a new tab', () => {
    const nativeElement: HTMLElement = fixture.nativeElement;
    const links = nativeElement.querySelectorAll<HTMLAnchorElement>(
      '.oppia-footer-social-icons a'
    );

    expect(links.length).toBe(6);
    links.forEach(link => {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener');
      expect(link.getAttribute('href')?.startsWith('https://')).toBe(true);
    });
  });

  it('should link to the Android app on the Play Store', () => {
    const nativeElement: HTMLElement = fixture.nativeElement;
    const androidLink = nativeElement.querySelector<HTMLAnchorElement>(
      '.e2e-test-oppia-android-app'
    );

    expect(androidLink?.getAttribute('href')).toBe(
      'https://play.google.com/store/apps/details?id=org.oppia.android'
    );
  });
});
