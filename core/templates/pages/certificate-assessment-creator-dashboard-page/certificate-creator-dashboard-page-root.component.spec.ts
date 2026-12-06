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
 * @fileoverview Unit tests for CertificateCreatorDashboardPageRootComponent.
 */

import {provideHttpClientTesting} from '@angular/common/http/testing';
import {CUSTOM_ELEMENTS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {TranslateModule} from '@ngx-translate/core';

import {AppConstants} from 'app.constants';
import {CertificateCreatorDashboardPageRootComponent} from './certificate-creator-dashboard-page-root.component';
import {PageHeadService} from 'services/page-head.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {RouterTestingModule} from '@angular/router/testing';
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';

describe('CertificateCreatorDashboardPageRootComponent', () => {
  let component: CertificateCreatorDashboardPageRootComponent;
  let fixture: ComponentFixture<CertificateCreatorDashboardPageRootComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CertificateCreatorDashboardPageRootComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      imports: [TranslateModule.forRoot(), RouterTestingModule],
      providers: [
        PageHeadService,
        {
          provide: PlatformFeatureService,
          useValue: {
            status: {
              EnableCertificateAssessment: {
                isEnabled: true,
              },
            },
          },
        },
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      CertificateCreatorDashboardPageRootComponent
    );
    component = fixture.componentInstance;
  });

  it('should create the component', () => {
    expect(
      component instanceof CertificateCreatorDashboardPageRootComponent
    ).toBeTrue();
  });

  it('should have the title and meta tags set', () => {
    expect(component.title).toEqual(
      AppConstants.PAGES_REGISTERED_WITH_FRONTEND.CERTIFICATE_CREATOR_DASHBOARD
        .TITLE
    );
    expect(component.meta).toEqual(
      AppConstants.PAGES_REGISTERED_WITH_FRONTEND.CERTIFICATE_CREATOR_DASHBOARD
        .META
    );
  });
});
