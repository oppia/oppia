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
 * @fileoverview Unit tests for the maintenance page component.
 */

import {NO_ERRORS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';

import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {MaintenancePageComponent} from 'pages/maintenance-page/maintenance-page.component';

describe('Maintenance page', () => {
  let component: MaintenancePageComponent;
  let fixture: ComponentFixture<MaintenancePageComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MaintenancePageComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    spyOnProperty(
      TestBed.inject(UrlInterpolationService),
      'DEV_MODE'
    ).and.returnValue(true);
    fixture = TestBed.createComponent(MaintenancePageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should successfully instantiate the component', () => {
    expect(component).toBeDefined();
  });

  it('should render the maintenance message', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain(
      'The Oppia site is temporarily unavailable.'
    );
  });

  it('should show the Oppia logo linking to the home page', () => {
    const element = fixture.nativeElement as HTMLElement;
    const homeLink = element.querySelector('nav a');
    const logo = homeLink?.querySelector('img');

    expect(homeLink?.getAttribute('href')).toBe('/');
    expect(logo?.getAttribute('alt')).toBe('Oppia Home');
    expect(logo?.getAttribute('src')).toBe(
      '/assets/images/logo/288x128_logo_white.png'
    );
    expect(
      homeLink
        ?.querySelector('source[type="image/webp"]')
        ?.getAttribute('srcset')
    ).toBe('/assets/images/logo/288x128_logo_white.webp');
  });
});
