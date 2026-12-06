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
 * @fileoverview Unit test for GuppyConfigurationService
 */

import {provideHttpClientTesting} from '@angular/common/http/testing';
import {Component, OnInit, ChangeDetectionStrategy} from '@angular/core';
import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';

import {GuppyConfigurationService} from 'services/guppy-configuration.service';
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';

class MockGuppy {
  constructor(id: string, config: Object) {}

  asciimath(): string {
    return 'Dummy value';
  }

  configure(name: string, val: Object): void {}
  static event(name: string, handler: Function): void {
    handler({focused: true});
  }

  static configure(name: string, val: Object): void {}
  static remove_global_symbol(symbol: string): void {}
  static add_global_symbol(name: string, symbol: Object): void {}
}

class MockComponent {
  guppyConfigService: GuppyConfigurationService;
  constructor(guppyConfigService: GuppyConfigurationService) {
    this.guppyConfigService = guppyConfigService;
  }

  onInit(): void {
    this.guppyConfigService.init();
  }
}

@Component({
  template: '',
  selector: 'mock-component-b',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
class MockComponentB implements OnInit {
  constructor(private guppyConfigService: GuppyConfigurationService) {}

  ngOnInit(): void {
    this.guppyConfigService.init();
  }
}

let guppyConfigurationService: GuppyConfigurationService;

describe('GuppyConfigurationService', () => {
  beforeEach(() => {
    guppyConfigurationService = TestBed.inject(GuppyConfigurationService);
    window.Guppy = MockGuppy as unknown as Guppy;
    Guppy.kb = {
      k_syms: {},
    } as unknown as Object;
  });

  describe('Individual service', () => {
    it('should configure guppy if service is not initialized', () => {
      GuppyConfigurationService.serviceIsInitialized = false;
      spyOn(Guppy, 'remove_global_symbol');
      spyOn(Guppy, 'configure');
      guppyConfigurationService.init();
      expect(Guppy.remove_global_symbol).toHaveBeenCalled();
      expect(Guppy.configure).toHaveBeenCalledWith(
        'empty_content',
        '\\color{grey}{\\small \\text{Type a formula here.}}'
      );
    });

    it('should not configure guppy if service is initialized', () => {
      GuppyConfigurationService.serviceIsInitialized = true;
      spyOn(Guppy, 'remove_global_symbol');
      guppyConfigurationService.init();
      expect(Guppy.remove_global_symbol).not.toHaveBeenCalled();
    });

    it('should configure slash symbol when value is true', () => {
      spyOn(Guppy, 'add_global_symbol');
      guppyConfigurationService.changeDivSymbol(true);

      expect(Guppy.add_global_symbol).toHaveBeenCalledWith(
        '/',
        jasmine.objectContaining({
          attrs: jasmine.objectContaining({
            type: 'fraction',
          }),
        })
      );
    });

    it('should configure division symbol when value is false', () => {
      spyOn(Guppy, 'add_global_symbol');
      guppyConfigurationService.changeDivSymbol({value: false});

      expect(Guppy.add_global_symbol).toHaveBeenCalledWith(
        '/',
        jasmine.objectContaining({
          output: jasmine.objectContaining({
            latex: '\\div',
          }),
        })
      );
    });

    it('should use fraction shortcut when value is true', () => {
      guppyConfigurationService.changeDivSymbol(true);

      expect((Guppy.kb as {k_syms: Record<string, string>}).k_syms['/']).toBe(
        'fraction'
      );
    });

    it('should use slash shortcut when value is false', () => {
      guppyConfigurationService.changeDivSymbol(false);

      expect((Guppy.kb as {k_syms: Record<string, string>}).k_syms['/']).toBe(
        '/'
      );
    });
  });
});

describe('GuppyConfigurationService', () => {
  describe('Components calling the service', () => {
    let component: MockComponentB;
    let fixture: ComponentFixture<MockComponentB>;

    beforeEach(waitForAsync(() => {
      TestBed.configureTestingModule({
        declarations: [MockComponentB],
        imports: [],
        providers: [
          provideHttpClient(withXhr(), withInterceptorsFromDi()),
          provideHttpClientTesting(),
        ],
      }).compileComponents();
      guppyConfigurationService = TestBed.inject(GuppyConfigurationService);
      window.Guppy = MockGuppy as unknown as Guppy;
    }));
    beforeEach(() => {
      fixture = TestBed.createComponent(MockComponentB);
      component = fixture.componentInstance;
    });

    it('should configure guppy on the first initialization', () => {
      GuppyConfigurationService.serviceIsInitialized = false;
      spyOn(Guppy, 'remove_global_symbol');
      component.ngOnInit();
      expect(Guppy.remove_global_symbol).toHaveBeenCalled();
    });

    it('should not configure guppy on multiple initializations', () => {
      component.ngOnInit();

      spyOn(Guppy, 'remove_global_symbol');
      component.ngOnInit();
      expect(Guppy.remove_global_symbol).not.toHaveBeenCalled();

      let mockComponent = new MockComponent(guppyConfigurationService);
      mockComponent.onInit();
      expect(Guppy.remove_global_symbol).not.toHaveBeenCalled();
    });
  });
});
