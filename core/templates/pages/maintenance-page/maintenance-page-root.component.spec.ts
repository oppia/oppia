// Copyright 2024 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for Maintenance Page Root component.
 */

import {NO_ERRORS_SCHEMA} from '@angular/core';
import {
  ComponentFixture,
  DeferBlockBehavior,
  TestBed,
} from '@angular/core/testing';
import {PageHeadService} from 'services/page-head.service';

import {
  MAINTENANCE_PAGE_META,
  MAINTENANCE_PAGE_TITLE,
  MaintenancePageRootComponent,
} from './maintenance-page-root.component';

describe('MaintenancePageRootComponent', () => {
  let fixture: ComponentFixture<MaintenancePageRootComponent>;
  let component: MaintenancePageRootComponent;
  let pageHeadService: PageHeadService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MaintenancePageRootComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [PageHeadService],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(MaintenancePageRootComponent);
    component = fixture.componentInstance;
    pageHeadService = TestBed.inject(PageHeadService);
  });

  it('should successfully instantiate the component', () => {
    expect(component).toBeDefined();
  });

  it('should have the title and meta tags set', () => {
    expect(MAINTENANCE_PAGE_TITLE).toEqual('Oppia Maintenance Page');
    expect(MAINTENANCE_PAGE_META.length).toEqual(2);
  });

  it('should set the static title and meta tags', () => {
    spyOn(pageHeadService, 'updateTitleAndMetaTags');

    component.ngOnInit();

    expect(pageHeadService.updateTitleAndMetaTags).toHaveBeenCalledWith(
      MAINTENANCE_PAGE_TITLE,
      MAINTENANCE_PAGE_META
    );
  });
});
