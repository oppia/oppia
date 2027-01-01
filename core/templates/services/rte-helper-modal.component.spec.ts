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
 * @fileoverview Unit tests for RteHelperModalController.
 */

// @ts-nocheck

import {
  TestBed,
  ComponentFixture,
  waitForAsync,
  fakeAsync,
  flush,
} from '@angular/core/testing';
import {AppConstants} from 'app.constants';
import {
  RteHelperModalComponent,
  CustomizationArgsSpecsType,
  CustomizationArgsForRteType,
} from './rte-helper-modal.component';
import {ExternalRteSaveService} from './external-rte-save.service';
import {AlertsService} from './alerts.service';
import {PageContextService} from './page-context.service';
import {ImageLocalStorageService} from './image-local-storage.service';
import {AssetsBackendApiService} from './assets-backend-api.service';
import {ImageUploadHelperService} from './image-upload-helper.service';
import {SharedFormsModule} from 'components/forms/shared-forms.module';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {DirectivesModule} from 'directives/directives.module';
import {NgbActiveModal, NgbModalModule} from '@ng-bootstrap/ng-bootstrap';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {EventEmitter} from '@angular/core';
import {
  TranslateFakeLoader,
  TranslateLoader,
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';
import {
  MatBottomSheetRef,
  MAT_BOTTOM_SHEET_DATA,
} from '@angular/material/bottom-sheet';
import {Subject} from 'rxjs';

describe('RteHelperModalComponent', () => {
  let component: RteHelperModalComponent;
  let fixture: ComponentFixture<RteHelperModalComponent>;
  let pageContextService: PageContextService;
  let assetsBackendApiService: AssetsBackendApiService;
  let imageUploadHelperService: ImageUploadHelperService;
  let alertsService: AlertsService;
  let mockExternalRteSaveEventEmitter = new EventEmitter();
  let activeModal: NgbActiveModal;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [
        SharedFormsModule,
        FormsModule,
        ReactiveFormsModule,
        DirectivesModule,
        NgbModalModule,
        HttpClientTestingModule,
        TranslateModule.forRoot({
          loader: {
            provide: TranslateLoader,
            useClass: TranslateFakeLoader,
          },
        }),
      ],
      declarations: [RteHelperModalComponent],
      providers: [
        AlertsService,
        PageContextService,
        ImageLocalStorageService,
        AssetsBackendApiService,
        ImageUploadHelperService,
        {
          provide: NgbActiveModal,
          useValue: jasmine.createSpyObj('activeModal', ['close', 'dismiss']),
        },
        {
          provide: ExternalRteSaveService,
          useValue: {onExternalRteSave: mockExternalRteSaveEventEmitter},
        },
        TranslateService,
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RteHelperModalComponent);
    component = fixture.componentInstance;
    pageContextService = TestBed.inject(PageContextService);
    assetsBackendApiService = TestBed.inject(AssetsBackendApiService);
    imageUploadHelperService = TestBed.inject(ImageUploadHelperService);
    alertsService = TestBed.inject(AlertsService);
    activeModal = TestBed.inject(NgbActiveModal);

    // The save() method reads the entity context and image save destination from
    // static fields on PageContextService. Pin them so the math save flow never
    // depends on the Karma URL or on state left behind by another spec (see
    // #27555). Tests that need a different value override it with their own
    // per-test spy.
    pageContextService.removeCustomEntityContext();
    pageContextService.resetImageSaveDestination();
    pageContextService.setCustomEntityContext(
      AppConstants.ENTITY_TYPE.EXPLORATION,
      'explorationId'
    );
  });

  describe('when customization args has a valid youtube video', function () {
    var customizationArgSpecs = [
      {
        name: 'heading',
        default_value: 'default value',
      },
      {
        name: 'video_id',
        default_value: 'https://www.youtube.com/watch?v=Ntcw0H0hwPU',
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      component.componentId = 'video';
      component.attrsCustomizationArgsDict = {
        heading: 'This value is not default.',
      } as unknown as CustomizationArgsForRteType;
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should load modal correctly', fakeAsync(() => {
      expect(component.customizationArgSpecs).toEqual(customizationArgSpecs);
      expect(component.modalIsLoading).toBe(true);
      component.ngOnInit();
      flush();
      expect(component.modalIsLoading).toBe(false);
    }));

    it('should close modal when clicking on cancel button', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.cancel();
      expect(activeModal.dismiss).toHaveBeenCalledWith(false);
    }));

    it('should save modal customization args when closing it', fakeAsync(() => {
      spyOn(mockExternalRteSaveEventEmitter, 'emit').and.callThrough();
      spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
      component.ngOnInit();
      flush();
      component.onCustomizationArgsFormChange(
        component.attrsCustomizationArgsDict.heading
      );
      expect(component.isErrorMessageNonempty()).toBe(false);
      component.save();
      flush();
      expect(mockExternalRteSaveEventEmitter.emit).toHaveBeenCalled();
      expect(activeModal.close).toHaveBeenCalledWith({
        heading: 'This value is not default.',
        video_id: 'Ntcw0H0hwPU',
      });
    }));
  });

  describe('when there are validation errors in any form control', function () {
    var customizationArgSpecs = [
      {
        name: 'alt',
        default_value: 'def',
        schema: {
          type: 'unicode',
          validators: [
            {
              id: 'has_length_at_least',
              min_value: 5,
            },
          ],
        },
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      component.attrsCustomizationArgsDict = {
        heading: 'This value is not default.',
      } as unknown as CustomizationArgsForRteType;
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should disable save button', fakeAsync(() => {
      component.ngOnInit();
      flush();
    }));
  });

  describe('when the editor is Math expression editor', function () {
    var customizationArgSpecs = [
      {
        name: 'math_content',
        default_value: {
          raw_latex: '',
          svg_filename: '',
        },
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      component.componentId = 'math';
      component.attrsCustomizationArgsDict = {
        math_content: {
          raw_latex: '',
          svg_filename: '',
        },
      } as unknown as CustomizationArgsForRteType;
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should load modal correctly', fakeAsync(() => {
      expect(component.customizationArgSpecs).toEqual(customizationArgSpecs);
      expect(component.componentId).toBe('math');
      expect(component.modalIsLoading).toBe(true);
      component.ngOnInit();
      flush();
      expect(component.modalIsLoading).toBe(false);
    }));

    it('should close modal when clicking on cancel button', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.cancel();
      expect(activeModal.dismiss).toHaveBeenCalledWith(false);
    }));

    it('should close modal when clicking on cancel button when it is newly created', fakeAsync(() => {
      component.ngOnInit();
      component.componentIsNewlyCreated = true;
      flush();
      component.cancel();
      expect(activeModal.dismiss).toHaveBeenCalledWith(true);
    }));

    it('should save modal customization args when closing it', fakeAsync(() => {
      spyOn(mockExternalRteSaveEventEmitter, 'emit').and.callThrough();
      spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
        AppConstants.IMAGE_SAVE_DESTINATION_SERVER
      );
      spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
      component.ngOnInit();
      flush();

      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2',
        svgFile: 'Svg Data',
        svg_filename: 'mathImage.svg',
        mathExpressionSvgIsBeingProcessed: true,
      };
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      component.customizationArgsForm.value[0].mathExpressionSvgIsBeingProcessed =
        false;
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(false);
      var response = {
        filename: 'mathImage.svg',
      };
      var imageFile = new Blob();
      spyOn(assetsBackendApiService, 'saveMathExpressionImage').and.returnValue(
        Promise.resolve(response)
      );
      spyOn(
        imageUploadHelperService,
        'convertImageDataToImageFile'
      ).and.returnValue(imageFile);
      component.save();
      flush();

      expect(mockExternalRteSaveEventEmitter.emit).toHaveBeenCalled();
      expect(activeModal.close).toHaveBeenCalledWith({
        math_content: {
          raw_latex: 'x^2',
          svg_filename: 'mathImage.svg',
        },
      });
    }));

    it('should not re-upload math SVG if raw_latex is unchanged and svg_filename exists', fakeAsync(() => {
      component.attrsCustomizationArgsDict = {
        math_content: {
          raw_latex: 'x^2',
          svg_filename: 'mathImage_existing.svg',
        },
      } as unknown as CustomizationArgsForRteType;
      spyOn(assetsBackendApiService, 'saveMathExpressionImage');
      component.ngOnInit();
      flush();

      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2',
        svgFile: 'Svg Data',
        svg_filename: 'mathImage_newly_generated.svg',
        mathExpressionSvgIsBeingProcessed: false,
      };

      component.save();
      flush();

      expect(
        assetsBackendApiService.saveMathExpressionImage
      ).not.toHaveBeenCalled();
      expect(activeModal.close).toHaveBeenCalledWith({
        math_content: {
          raw_latex: 'x^2',
          svg_filename: 'mathImage_existing.svg',
        },
      });
    }));

    it('should re-upload math SVG if raw_latex has changed', fakeAsync(() => {
      component.attrsCustomizationArgsDict = {
        math_content: {
          raw_latex: 'x^2',
          svg_filename: 'mathImage_existing.svg',
        },
      } as unknown as CustomizationArgsForRteType;
      spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
        AppConstants.IMAGE_SAVE_DESTINATION_SERVER
      );
      spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
      spyOn(
        imageUploadHelperService,
        'convertImageDataToImageFile'
      ).and.returnValue(new Blob());
      spyOn(assetsBackendApiService, 'saveMathExpressionImage').and.returnValue(
        Promise.resolve({filename: 'mathImage_new.svg'})
      );
      component.ngOnInit();
      flush();

      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^3',
        svgFile: 'Svg Data',
        svg_filename: 'mathImage_new.svg',
        mathExpressionSvgIsBeingProcessed: false,
      };

      component.save();
      flush();

      expect(
        assetsBackendApiService.saveMathExpressionImage
      ).toHaveBeenCalledTimes(1);
      expect(activeModal.close).toHaveBeenCalledWith({
        math_content: {
          raw_latex: 'x^3',
          svg_filename: 'mathImage_new.svg',
        },
      });
    }));

    it('should ignore subsequent save calls while upload is pending and reset isSaving after completion', fakeAsync(() => {
      spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
        AppConstants.IMAGE_SAVE_DESTINATION_SERVER
      );
      spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
      spyOn(
        imageUploadHelperService,
        'convertImageDataToImageFile'
      ).and.returnValue(new Blob());
      let resolveUpload!: (value: {filename: string}) => void;
      spyOn(assetsBackendApiService, 'saveMathExpressionImage').and.returnValue(
        new Promise<{filename: string}>(resolve => {
          resolveUpload = resolve;
        })
      );
      component.ngOnInit();
      flush();

      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2',
        svgFile: 'Svg Data',
        svg_filename: 'mathImage.svg',
        mathExpressionSvgIsBeingProcessed: false,
      };

      component.save();
      expect(component.isSaving).toBeTrue();
      component.save();
      expect(
        assetsBackendApiService.saveMathExpressionImage
      ).toHaveBeenCalledTimes(1);

      resolveUpload({filename: 'mathImage.svg'});
      flush();

      expect(component.isSaving).toBeFalse();
      expect(activeModal.close).toHaveBeenCalledWith({
        math_content: {
          raw_latex: 'x^2',
          svg_filename: 'mathImage.svg',
        },
      });
    }));

    it('should handle being unable to communicate to server and show error while saving', fakeAsync(() => {
      spyOn(alertsService, 'addWarning');
      spyOn(mockExternalRteSaveEventEmitter, 'emit').and.callThrough();
      spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
        AppConstants.IMAGE_SAVE_DESTINATION_SERVER
      );
      spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
      component.ngOnInit();
      flush();

      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2',
        svgFile: 'Svg Data',
        svg_filename: 'mathImage.svg',
        mathExpressionSvgIsBeingProcessed: false,
      };

      var response = {
        error: 'Error communicating with server.',
      };
      var imageFile = new Blob();
      spyOn(assetsBackendApiService, 'saveMathExpressionImage').and.returnValue(
        Promise.reject(response)
      );
      spyOn(
        imageUploadHelperService,
        'convertImageDataToImageFile'
      ).and.returnValue(imageFile);
      component.save();
      flush();

      expect(mockExternalRteSaveEventEmitter.emit).toHaveBeenCalled();
      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'Error communicating with server.'
      );
      expect(activeModal.dismiss).toHaveBeenCalledWith('cancel');
      expect(component.isSaving).toBeFalse();
    }));

    it('should handle missing entity context when saving math SVG', fakeAsync(() => {
      spyOn(alertsService, 'addWarning');
      spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
        AppConstants.IMAGE_SAVE_DESTINATION_SERVER
      );
      spyOn(pageContextService, 'getEntityType').and.returnValue(
        undefined as unknown as string
      );
      spyOn(pageContextService, 'getEntityId').and.returnValue(
        undefined as unknown as string
      );
      spyOn(
        imageUploadHelperService,
        'convertImageDataToImageFile'
      ).and.returnValue(new Blob());

      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2',
        svgFile: 'svgFile',
        svg_filename: 'svg_filename',
        mathExpressionSvgIsBeingProcessed: false,
      };
      component.tmpCustomizationArgs = [
        {
          name: 'math_content',
          value: {
            raw_latex: 'x^2',
            svg_filename: 'mathImage.svg',
            svgFile: 'Svg Data',
            mathExpressionSvgIsBeingProcessed: false,
          },
        },
      ];

      component.save();
      flush();

      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'Error: Could not retrieve entity type or entity ID.'
      );
      expect(activeModal.dismiss).toHaveBeenCalledWith('cancel');
    }));

    it('should cancel the modal when math SVG exceeds 100 KB', fakeAsync(() => {
      spyOn(mockExternalRteSaveEventEmitter, 'emit').and.callThrough();
      spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
        AppConstants.IMAGE_SAVE_DESTINATION_SERVER
      );
      spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2 + y^2 + x^2 + y^2 + x^2 + y^2 + x^2 + y^2 + x^2',
        svgFile: 'Svg Data',
        svg_filename: 'mathImage.svg',
      };
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      var imageFile = new Blob([new ArrayBuffer(102 * 1024)], {
        type: 'application/octet-stream',
      });
      spyOn(
        imageUploadHelperService,
        'convertImageDataToImageFile'
      ).and.returnValue(imageFile);
      component.save();
      flush();

      expect(mockExternalRteSaveEventEmitter.emit).toHaveBeenCalled();
      expect(activeModal.dismiss).toHaveBeenCalledWith('cancel');
    }));

    it('should cancel the modal when SVG exceeds 1 MB for blog post', fakeAsync(() => {
      spyOn(mockExternalRteSaveEventEmitter, 'emit').and.callThrough();
      spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
        AppConstants.IMAGE_SAVE_DESTINATION_SERVER
      );
      spyOn(pageContextService, 'getEntityType').and.returnValue(
        AppConstants.ENTITY_TYPE.BLOG_POST
      );
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2 + y^2 + x^2 + y^2 + x^2 + y^2 + x^2 + y^2 + x^2',
        svgFile: 'Svg Data',
        svg_filename: 'mathImage.svg',
      };
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      var imageFile = new Blob([new ArrayBuffer(102 * 1024 * 1024)], {
        type: 'application/octet-stream',
      });

      spyOn(
        imageUploadHelperService,
        'convertImageDataToImageFile'
      ).and.returnValue(imageFile);
      component.save();
      flush();

      expect(mockExternalRteSaveEventEmitter.emit).toHaveBeenCalled();
      expect(activeModal.dismiss).toHaveBeenCalledWith('cancel');
    }));

    it(
      'should cancel the modal when if the rawLatex or filename field is' +
        'empty for a math expression',
      fakeAsync(() => {
        spyOn(mockExternalRteSaveEventEmitter, 'emit').and.callThrough();
        spyOn(pageContextService, 'getEntityType').and.returnValue(
          'exploration'
        );
        component.ngOnInit();
        flush();
        component.customizationArgsForm.value[0] = {
          raw_latex: '',
          svgFile: null,
          svg_filename: '',
        };
        component.onCustomizationArgsFormChange(
          component.customizationArgsForm.value
        );
        component.save();
        flush();

        expect(mockExternalRteSaveEventEmitter.emit).toHaveBeenCalled();
        expect(activeModal.dismiss).toHaveBeenCalledWith('cancel');
      })
    );

    it('should save modal customization args while in local storage', fakeAsync(() => {
      spyOn(mockExternalRteSaveEventEmitter, 'emit').and.callThrough();
      spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2',
        svgFile: 'Svg Data',
        svg_filename: 'mathImage.svg',
        mathExpressionSvgIsBeingProcessed: true,
      };
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );

      var imageFile = new Blob();
      spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
        AppConstants.IMAGE_SAVE_DESTINATION_LOCAL_STORAGE
      );
      spyOn(
        imageUploadHelperService,
        'convertImageDataToImageFile'
      ).and.returnValue(imageFile);

      component.save();
      flush();

      expect(mockExternalRteSaveEventEmitter.emit).toHaveBeenCalled();
      expect(activeModal.close).toHaveBeenCalledWith({
        math_content: {
          raw_latex: 'x^2',
          svg_filename: 'mathImage.svg',
        },
      });
    }));
  });

  describe('when the editor is Link editor', function () {
    const customizationArgSpecs = [
      {
        name: 'url',
        default_value: 'google.com',
      },
      {
        name: 'text',
        default_value: '',
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      component.componentId = 'link';
      component.attrsCustomizationArgsDict = {
        url: 'google.com',
        text: 'google.com',
      } as unknown as CustomizationArgsForRteType;
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should load modal correctly', fakeAsync(() => {
      expect(component.customizationArgSpecs).toEqual(customizationArgSpecs);
      expect(component.componentId).toBe('link');
    }));

    it('should disable save button when text may be misleading', fakeAsync(() => {
      const URLs = [
        'malicious.com',
        'www.malicious.com',
        'https://malicious.com',
        'https://www.malicious.com',
      ];
      const texts = ['google.com', 'friendly.org', 'https://www.happy.gov'];

      for (const URL of URLs) {
        for (const text of texts) {
          component.ngOnInit();
          flush();
          component.customizationArgsForm.value[0] = URL;
          component.customizationArgsForm.value[1] = text;

          component.onCustomizationArgsFormChange(
            component.customizationArgsForm.value
          );
          expect(component.isErrorMessageNonempty()).toBe(true);
        }
      }
    }));

    it('should enable save button when text matches url', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = 'www.google.com';
      component.customizationArgsForm.value[1] = 'https://google.com';

      expect(component.isErrorMessageNonempty()).toBe(false);
    }));

    it('should enable save butoon when text is not a URL', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = 'www.google.com';
      component.customizationArgsForm.value[1] = 'click here';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(false);
    }));

    it('should save modal customization args when closing it', fakeAsync(() => {
      spyOn(mockExternalRteSaveEventEmitter, 'emit').and.callThrough();
      spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
      component.ngOnInit();
      flush();
      expect(component.isErrorMessageNonempty()).toBe(false);

      component.save();

      expect(mockExternalRteSaveEventEmitter.emit).toHaveBeenCalled();
      expect(activeModal.close).toHaveBeenCalledWith({
        url: 'google.com',
        text: 'google.com',
      });
    }));

    it('should display error message when link exceeds length limit', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] =
        'asdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasafdssdfgsdfgsdfgasdfasdfzxcvzxcvzxcvasdfasdfasdfzxcvzxcvzxcvzxcvasdfgsadfasdfzxcvzxcvzxcvasdfasdfasdfzxcvzxcvasdfdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdf.com';
      component.customizationArgsForm.value[1] = 'click';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
    }));

    it('should display error message when text exceeds length limit', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = 'google.com';
      component.customizationArgsForm.value[1] =
        'Lorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputate';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
    }));
  });

  describe("when customization args doesn't have a valid youtube video", function () {
    var customizationArgSpecs = [
      {
        name: 'video_id',
        default_value: 'https://www.youtube.com/watch?v=Ntcw0H0hwPU',
      },
      {
        name: 'start',
        default_value: 0,
      },
      {
        name: 'end',
        default_value: 10,
      },
      {
        name: 'autoplay',
        default_value: false,
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      (component.componentId = 'video'),
        (component.attrsCustomizationArgsDict = {
          video_id: 'Ntcw0H0hwPU',
          start: 0,
          end: 10,
          autoplay: false,
        } as unknown as CustomizationArgsForRteType);
      component.customizationArgSpecs = customizationArgSpecs;
    });
    it('should disable save button and display error message', fakeAsync(() => {
      component.ngOnInit();
      flush();

      component.customizationArgsForm.value[0] = '';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      expect(component.errorMessage).toBe(
        'Please ensure that the Youtube URL or id is valid.'
      );
      flush();
    }));
  });

  describe('when the editor is updated', function () {
    var customizationArgSpecs = [
      {
        name: 'filepath',
        default_value: '',
      },
      {
        name: 'caption',
        default_value: '',
      },
      {
        name: 'alt',
        default_value: '',
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      component.attrsCustomizationArgsDict = {
        alt: '',
        caption: '',
        filepath: '',
      } as unknown as CustomizationArgsForRteType;
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should call onCustomizationArgsFormChange when customizationArgsForm value changes', fakeAsync(() => {
      component.ngOnInit();
      flush();
      spyOn(component, 'onCustomizationArgsFormChange').and.callThrough();

      component.customizationArgsForm.setValue({
        0: 'alt',
        1: 'caption',
        2: 'filepath',
      });

      expect(component.onCustomizationArgsFormChange).toHaveBeenCalledWith({
        0: 'alt',
        1: 'caption',
        2: 'filepath',
      });
    }));
  });

  describe('when delete is clicked', function () {
    var customizationArgSpecs = [
      {
        name: 'filepath',
        default_value: '',
      },
      {
        name: 'caption',
        default_value: '',
      },
      {
        name: 'alt',
        default_value: '',
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      component.componentId = 'link';
      component.attrsCustomizationArgsDict = {
        alt: '',
        caption: '',
        filepath: '',
      } as unknown as CustomizationArgsForRteType;
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should delete the RTE component', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.delete();
      expect(activeModal.dismiss).toHaveBeenCalledWith(true);
    }));
  });

  describe('when there are validation errors in link form control', function () {
    var customizationArgSpecs = [
      {
        name: 'url',
        default_value: 'oppia.org',
      },
      {
        name: 'text',
        default_value: 'oppia',
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      (component.componentId = 'link'),
        (component.attrsCustomizationArgsDict = {
          url: 'oppia.org',
          text: 'oppia',
        } as unknown as CustomizationArgsForRteType);
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should disable save button and display error message', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = 'oppia.org';
      component.customizationArgsForm.value[1] = 'oppia.com';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      expect(component.errorMessage).toBe(
        'It seems like clicking on this link will lead the user to a ' +
          'different URL than the text specifies. Please change the text.'
      );
      flush();
    }));
  });

  describe('when the text is empty in link form control', function () {
    var customizationArgSpecs = [
      {
        name: 'url',
        default_value: 'oppia.org',
      },
      {
        name: 'text',
        default_value: ' ',
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      (component.componentId = 'link'),
        (component.attrsCustomizationArgsDict = {
          url: 'oppia.org',
          text: ' ',
        } as unknown as CustomizationArgsForRteType);
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should make the text equal to url when text is empty', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = 'oppia.org';
      component.customizationArgsForm.value[1] = '';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(false);
      expect(component.customizationArgsForm.value[1]).toBe('oppia.org');
      flush();
    }));

    it('should make the text equal to url when text contain only whitespace', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = 'oppia.org';
      component.customizationArgsForm.value[1] = ' ';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(false);
      expect(component.customizationArgsForm.value[1]).toBe('oppia.org');
      flush();
    }));

    it('should make the text equal to url when text contain only whitespace', fakeAsync(() => {
      const whitespaceChars =
        '\u0009\u000A\u000B\u000C\u000D\u0020\u00A0\u1680\u2000' +
        '\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008' +
        '\u2009\u200A\u2028\u2029\u202F\u205F\u3000';

      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = 'oppia.org';
      component.customizationArgsForm.value[1] = whitespaceChars;
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(false);
      expect(component.customizationArgsForm.value[1]).toBe('oppia.org');
      flush();
    }));
  });

  describe('when there are validation errors in video form control', function () {
    var customizationArgSpecs = [
      {
        name: 'video_id',
        default_value: 'https://www.youtube.com/watch?v=Ntcw0H0hwPU',
      },
      {
        name: 'start',
        default_value: 0,
      },
      {
        name: 'end',
        default_value: 0,
      },
      {
        name: 'autoplay',
        default_value: false,
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      (component.componentId = 'video'),
        (component.attrsCustomizationArgsDict = {
          video_id: 'Ntcw0H0hwPU',
          start: 0,
          end: 0,
          autoplay: false,
        } as unknown as CustomizationArgsForRteType);
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should disable save button and display error message', fakeAsync(() => {
      component.ngOnInit();
      flush();

      component.customizationArgsForm.value[1] = 10;
      component.customizationArgsForm.value[2] = 0;
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      expect(component.errorMessage).toBe(
        'Please ensure that the start time of the video is earlier than ' +
          'the end time.'
      );
      flush();
    }));
  });

  describe('when there are validation errors in tabs form control', function () {
    var customizationArgSpecs = [
      {
        name: 'tab_contents',
        default_value: [
          {
            title: 'Tab 1',
            content: 'Content for Tab 1',
          },
          {
            title: 'Tab 2',
            content: 'Content for Tab 2',
          },
        ],
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      (component.componentId = 'tabs'),
        (component.attrsCustomizationArgsDict = {
          tabs_contents: [
            {
              title: 'Tab 1',
              content: 'Content for Tab 1',
            },
            {
              title: 'Tab 2',
              content: 'Content for Tab 2',
            },
          ],
        } as unknown as CustomizationArgsForRteType);
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should disable save button and display error message', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0][0].title = '';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      expect(component.errorMessage).toBe(
        'Please ensure that the title of tab 1 is filled.'
      );
      flush();
    }));

    it('should disable save button and display error message', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0][0].title = 'Tab 1';
      component.customizationArgsForm.value[0][1].content = '';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      expect(component.errorMessage).toBe(
        'Please ensure that the content of tab 2 is filled.'
      );
      flush();
    }));

    it('should display error message when heading length exceeds limit', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0][0].title =
        'asdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfaszxcvzxcvzxcvzxdfgdsfgsdfgsdfgvbxcvbcvzxcvsdfsdafzxcvzxcvzxcvzxcvzxcvsdzfasdafzxcvzxcvzxcvdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcom';
      (component.customizationArgsForm.value[0][1].content =
        'Lorem ipsum dolor sit amet'),
        component.onCustomizationArgsFormChange(
          component.customizationArgsForm.value
        );
      expect(component.isErrorMessageNonempty()).toBe(true);
      flush();
    }));

    it('should display error message when content length exceeds limit', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0][0].title = 'Tab 1';
      component.customizationArgsForm.value[0][1].content =
        'Lorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputate';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      flush();
    }));
  });

  describe('when there are validation errors in collapsible form control', function () {
    var customizationArgSpecs = [
      {
        name: 'heading',
        default_value: 'Collapsible 1',
      },
      {
        name: 'content',
        default_value: 'Hello',
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      (component.componentId = 'collapsible'),
        (component.attrsCustomizationArgsDict = {
          heading: 'Collapsible 1',
          content: 'Hello',
        } as unknown as CustomizationArgsForRteType);
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should display error message when heading length exceeds limit', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] =
        'sdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcom';
      component.customizationArgsForm.value[1] = 'Hello!';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      flush();
    }));

    it('should display error message when content length exceeds limit', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = 'Collapsible 1';
      component.customizationArgsForm.value[1] =
        'Lorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputate';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      flush();
    }));
  });

  describe('when there are validation errors in workedexample form control', function () {
    var customizationArgSpecs = [
      {
        name: 'question',
        default_value: 'sample question',
      },
      {
        name: 'answer',
        default_value: 'sample answer',
      },
    ] as unknown as CustomizationArgsSpecsType;

    beforeEach(() => {
      fixture = TestBed.createComponent(RteHelperModalComponent);
      component = fixture.componentInstance;
      (component.componentId = 'workedexample'),
        (component.attrsCustomizationArgsDict = {
          heading: 'sample question',
          content: 'sample answer',
        } as unknown as CustomizationArgsForRteType);
      component.customizationArgSpecs = customizationArgSpecs;
    });

    it('should display error message when question length exceeds limit', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] =
        'sdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomsdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomsdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomsdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomLorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputatesdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomsdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomLorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputatesdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomsdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomLorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputatesdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomsdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcom';
      component.customizationArgsForm.value[1] = 'Hello!';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      flush();
    }));

    it('should display error message when answer length exceeds limit', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = 'question 1';
      component.customizationArgsForm.value[1] =
        'Lorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputatesdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomsdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomLorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputatesdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomsdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomLorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputatesdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomsdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomLorem ipsum dolor sit amet, consectetuer adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. Cum sociis natoque penatibus et magnis dis parturient montes, nascetur ridiculus mus. Donec quam felis, ultricies nec, pellentesque eu, pretium quis, sem. Nulla consequat massa quis enim. Donec pede justo, fringilla vel, aliquet nec, vulputate eget, arcu. In enim justo, rhoncus ut, imperdiet a, venenatis vitae, justo. Nullam dictum felis eu pede mollis pretium. Integer tincidunt. Cras dapibus. Vivamus elementum semper nisi. Aenean vulputatesdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcomsdfgsdfgsdfgasdfasdfasdfasdfasdfasdfasfdasfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfgasdfasdfxzcvzxcvasdfsdafzxcvzxcvzxcvzxccvasdfasdfzxcvasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfasdfcom';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      flush();
    }));

    it('should display error message when question is blank', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = '';
      component.customizationArgsForm.value[1] = 'an answer';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      flush();
    }));

    it('should display error message when answer is blank', fakeAsync(() => {
      component.ngOnInit();
      flush();
      component.customizationArgsForm.value[0] = 'question 1';
      component.customizationArgsForm.value[1] = '';
      component.onCustomizationArgsFormChange(
        component.customizationArgsForm.value
      );
      expect(component.isErrorMessageNonempty()).toBe(true);
      flush();
    }));
  });

  it('should dismiss modal if svg file is missing when saving', fakeAsync(() => {
    spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
    component.componentId = 'math';
    component.customizationArgSpecs = [
      {
        name: 'math_content',
        default_value: '',
      },
    ] as unknown as CustomizationArgsSpecsType;
    component.attrsCustomizationArgsDict = {
      math_content: {
        raw_latex: '',
        svg_filename: '',
      },
    } as unknown as CustomizationArgsForRteType;
    component.ngOnInit();
    flush();
    component.customizationArgsForm.value[0] = {
      raw_latex: 'x^2',
      svgFile: null,
      svg_filename: 'mathImage.svg',
    };
    spyOn(alertsService, 'addWarning');
    component.save();
    expect(alertsService.addWarning).toHaveBeenCalledWith(
      'SVG file is missing.'
    );
    expect(activeModal.dismiss).toHaveBeenCalledWith('cancel');
  }));

  it('should dismiss modal if resampled svg file is null when saving', fakeAsync(() => {
    spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
    component.componentId = 'math';
    component.customizationArgSpecs = [
      {
        name: 'math_content',
        default_value: '',
      },
    ] as unknown as CustomizationArgsSpecsType;
    component.attrsCustomizationArgsDict = {
      math_content: {
        raw_latex: '',
        svg_filename: '',
      },
    } as unknown as CustomizationArgsForRteType;
    component.ngOnInit();
    flush();
    component.customizationArgsForm.value[0] = {
      raw_latex: 'x^2',
      svgFile: 'some_svg_file',
      svg_filename: 'mathImage.svg',
    };
    spyOn(
      imageUploadHelperService,
      'convertImageDataToImageFile'
    ).and.returnValue(null);
    spyOn(alertsService, 'addWarning');
    component.save();
    expect(alertsService.addWarning).toHaveBeenCalledWith(
      'Failed to process SVG file.'
    );
    expect(activeModal.dismiss).toHaveBeenCalledWith('cancel');
  }));
});

const rteSaveEmitter = new EventEmitter<void>();
describe('RteHelperModalComponent in bottom sheet mode', () => {
  let component: RteHelperModalComponent;
  let fixture: ComponentFixture<RteHelperModalComponent>;
  let bottomSheetRef: jasmine.SpyObj<MatBottomSheetRef>;
  let keydownSubject: Subject<KeyboardEvent>;
  let pageContextService: PageContextService;
  let assetsBackendApiService: AssetsBackendApiService;
  let imageUploadHelperService: ImageUploadHelperService;
  let alertsService: AlertsService;

  const modalData = {
    componentId: 'Math',
    customizationArgSpecs: [],
    attrsCustomizationArgsDict: {},
    componentIsNewlyCreated: true,
  };

  beforeEach(waitForAsync(() => {
    keydownSubject = new Subject<KeyboardEvent>();
    bottomSheetRef = jasmine.createSpyObj('MatBottomSheetRef', [
      'dismiss',
      'keydownEvents',
    ]);
    bottomSheetRef.keydownEvents.and.returnValue(keydownSubject.asObservable());

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [
        SharedFormsModule,
        FormsModule,
        ReactiveFormsModule,
        DirectivesModule,
        NgbModalModule,
        HttpClientTestingModule,
        TranslateModule.forRoot({
          loader: {
            provide: TranslateLoader,
            useClass: TranslateFakeLoader,
          },
        }),
      ],
      declarations: [RteHelperModalComponent],
      providers: [
        AlertsService,
        PageContextService,
        ImageLocalStorageService,
        AssetsBackendApiService,
        ImageUploadHelperService,
        {
          provide: NgbActiveModal,
          useValue: jasmine.createSpyObj('activeModal', ['close', 'dismiss']),
        },
        {
          provide: ExternalRteSaveService,
          useValue: {onExternalRteSave: rteSaveEmitter},
        },
        TranslateService,
        {provide: MatBottomSheetRef, useValue: bottomSheetRef},
        {provide: MAT_BOTTOM_SHEET_DATA, useValue: modalData},
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RteHelperModalComponent);
    component = fixture.componentInstance;
    pageContextService = TestBed.inject(PageContextService);
    assetsBackendApiService = TestBed.inject(AssetsBackendApiService);
    imageUploadHelperService = TestBed.inject(ImageUploadHelperService);
    alertsService = TestBed.inject(AlertsService);

    // The save() method reads the entity context and image save destination from
    // static fields on PageContextService. Pin them so the math save flow never
    // depends on the Karma URL or on state left behind by another spec (see
    // #27555). Tests that need a different value override it with their own
    // per-test spy.
    pageContextService.removeCustomEntityContext();
    pageContextService.resetImageSaveDestination();
    pageContextService.setCustomEntityContext(
      AppConstants.ENTITY_TYPE.EXPLORATION,
      'explorationId'
    );
    fixture.detectChanges();
  });

  it('should set properties from the injected bottom sheet data', () => {
    expect(component.componentId).toEqual('Math');
    expect(component.componentIsNewlyCreated).toBe(true);
  });

  it('should dismiss the bottom sheet when Escape key is pressed', () => {
    keydownSubject.next(new KeyboardEvent('keydown', {key: 'Escape'}));
    expect(bottomSheetRef.dismiss).toHaveBeenCalled();
  });

  it('should not dismiss the bottom sheet when a non-Escape key is pressed', () => {
    keydownSubject.next(new KeyboardEvent('keydown', {key: 'Enter'}));
    expect(bottomSheetRef.dismiss).not.toHaveBeenCalled();
  });

  it('should dismiss the bottom sheet with true when newly created and cancelled', () => {
    component.cancel();
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith(true);
  });

  it('should dismiss the bottom sheet with true when deleted', () => {
    component.delete();
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith(true);
  });

  it('should dismiss the bottom sheet with false when cancelled and not newly created', fakeAsync(() => {
    component.componentId = 'link';
    component.attrsCustomizationArgsDict = {
      alt: '',
      caption: '',
      filepath: '',
    } as unknown as CustomizationArgsForRteType;
    component.customizationArgSpecs = [
      {name: 'filepath', default_value: ''},
      {name: 'caption', default_value: ''},
      {name: 'alt', default_value: ''},
    ] as unknown as CustomizationArgsSpecsType;
    component.ngOnInit();
    flush();
    component.componentIsNewlyCreated = false;
    component.cancel();
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith(false);
  }));

  it('should dismiss the bottom sheet with the customization args on save', fakeAsync(() => {
    component.componentId = 'link';
    component.attrsCustomizationArgsDict = {
      alt: '',
      caption: '',
      filepath: '',
    } as unknown as CustomizationArgsForRteType;
    component.customizationArgSpecs = [
      {name: 'filepath', default_value: ''},
      {name: 'caption', default_value: ''},
      {name: 'alt', default_value: ''},
    ] as unknown as CustomizationArgsSpecsType;
    component.ngOnInit();
    flush();
    component.save();
    expect(bottomSheetRef.dismiss).toHaveBeenCalled();
  }));

  it('should dismiss the bottom sheet with math customization args on save', fakeAsync(() => {
    component.componentId = 'math';
    component.attrsCustomizationArgsDict = {
      math_content: {raw_latex: '', svg_filename: ''},
    } as unknown as CustomizationArgsForRteType;
    component.customizationArgSpecs = [
      {name: 'math_content', default_value: {raw_latex: '', svg_filename: ''}},
    ] as unknown as CustomizationArgsSpecsType;
    spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
      AppConstants.IMAGE_SAVE_DESTINATION_SERVER
    );
    spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
    component.tmpCustomizationArgs = [];
    (component as unknown as {data: undefined}).data = undefined;
    component.ngOnInit();
    flush();
    component.customizationArgsForm.value[0] = {
      raw_latex: 'x^2',
      svgFile: 'Svg Data',
      svg_filename: 'mathImage.svg',
      mathExpressionSvgIsBeingProcessed: false,
    };
    component.onCustomizationArgsFormChange(
      component.customizationArgsForm.value
    );
    spyOn(assetsBackendApiService, 'saveMathExpressionImage').and.returnValue(
      Promise.resolve({filename: 'mathImage.svg'})
    );
    spyOn(
      imageUploadHelperService,
      'convertImageDataToImageFile'
    ).and.returnValue(new Blob());
    component.save();
    flush();
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith({
      math_content: {raw_latex: 'x^2', svg_filename: 'mathImage.svg'},
    });
  }));

  it('should dismiss on server error while saving math', fakeAsync(() => {
    component.componentId = 'math';
    component.attrsCustomizationArgsDict = {
      math_content: {raw_latex: '', svg_filename: ''},
    } as unknown as CustomizationArgsForRteType;
    component.customizationArgSpecs = [
      {name: 'math_content', default_value: {raw_latex: '', svg_filename: ''}},
    ] as unknown as CustomizationArgsSpecsType;
    spyOn(alertsService, 'addWarning');
    spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
      AppConstants.IMAGE_SAVE_DESTINATION_SERVER
    );
    spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
    component.tmpCustomizationArgs = [];
    (component as unknown as {data: undefined}).data = undefined;
    component.ngOnInit();
    flush();
    component.customizationArgsForm.value[0] = {
      raw_latex: 'x^2',
      svgFile: 'Svg Data',
      svg_filename: 'mathImage.svg',
      mathExpressionSvgIsBeingProcessed: false,
    };
    spyOn(assetsBackendApiService, 'saveMathExpressionImage').and.returnValue(
      Promise.reject({error: 'Error communicating with server.'})
    );
    spyOn(
      imageUploadHelperService,
      'convertImageDataToImageFile'
    ).and.returnValue(new Blob());
    component.save();
    flush();
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith('cancel');
    expect(component.isSaving).toBeFalse();
  }));

  it('should dismiss the bottom sheet when math SVG exceeds 100 KB', fakeAsync(() => {
    component.componentId = 'math';
    component.attrsCustomizationArgsDict = {
      math_content: {raw_latex: '', svg_filename: ''},
    } as unknown as CustomizationArgsForRteType;
    component.customizationArgSpecs = [
      {name: 'math_content', default_value: {raw_latex: '', svg_filename: ''}},
    ] as unknown as CustomizationArgsSpecsType;
    spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
    component.tmpCustomizationArgs = [];
    (component as unknown as {data: undefined}).data = undefined;
    component.ngOnInit();
    flush();
    component.customizationArgsForm.value[0] = {
      raw_latex: 'x^2 + y^2 + x^2 + y^2 + x^2 + y^2 + x^2 + y^2 + x^2',
      svgFile: 'Svg Data',
      svg_filename: 'mathImage.svg',
    };
    component.onCustomizationArgsFormChange(
      component.customizationArgsForm.value
    );
    spyOn(
      imageUploadHelperService,
      'convertImageDataToImageFile'
    ).and.returnValue(
      new Blob([new ArrayBuffer(102 * 1024)], {
        type: 'application/octet-stream',
      })
    );
    component.save();
    flush();
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith('cancel');
    expect(component.isSaving).toBeFalse();
  }));

  it('should dismiss the bottom sheet when SVG exceeds 1 MB for blog post', fakeAsync(() => {
    component.componentId = 'math';
    component.attrsCustomizationArgsDict = {
      math_content: {raw_latex: '', svg_filename: ''},
    } as unknown as CustomizationArgsForRteType;
    component.customizationArgSpecs = [
      {name: 'math_content', default_value: {raw_latex: '', svg_filename: ''}},
    ] as unknown as CustomizationArgsSpecsType;
    spyOn(pageContextService, 'getEntityType').and.returnValue(
      AppConstants.ENTITY_TYPE.BLOG_POST
    );
    component.tmpCustomizationArgs = [];
    (component as unknown as {data: undefined}).data = undefined;
    component.ngOnInit();
    flush();
    component.customizationArgsForm.value[0] = {
      raw_latex: 'x^2 + y^2 + x^2 + y^2 + x^2 + y^2 + x^2 + y^2 + x^2',
      svgFile: 'Svg Data',
      svg_filename: 'mathImage.svg',
    };
    component.onCustomizationArgsFormChange(
      component.customizationArgsForm.value
    );
    spyOn(
      imageUploadHelperService,
      'convertImageDataToImageFile'
    ).and.returnValue(
      new Blob([new ArrayBuffer(102 * 1024 * 1024)], {
        type: 'application/octet-stream',
      })
    );
    component.save();
    flush();
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith('cancel');
    expect(component.isSaving).toBeFalse();
  }));

  it('should dismiss the bottom sheet while saving math in local storage', fakeAsync(() => {
    component.componentId = 'math';
    component.attrsCustomizationArgsDict = {
      math_content: {raw_latex: '', svg_filename: ''},
    } as unknown as CustomizationArgsForRteType;
    component.customizationArgSpecs = [
      {name: 'math_content', default_value: {raw_latex: '', svg_filename: ''}},
    ] as unknown as CustomizationArgsSpecsType;
    spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
    spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
      AppConstants.IMAGE_SAVE_DESTINATION_LOCAL_STORAGE
    );
    component.tmpCustomizationArgs = [];
    (component as unknown as {data: undefined}).data = undefined;
    component.ngOnInit();
    flush();
    component.customizationArgsForm.value[0] = {
      raw_latex: 'x^2',
      svgFile: 'Svg Data',
      svg_filename: 'mathImage.svg',
      mathExpressionSvgIsBeingProcessed: false,
    };
    component.onCustomizationArgsFormChange(
      component.customizationArgsForm.value
    );
    spyOn(
      imageUploadHelperService,
      'convertImageDataToImageFile'
    ).and.returnValue(new Blob());
    component.save();
    flush();
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith({
      math_content: {raw_latex: 'x^2', svg_filename: 'mathImage.svg'},
    });
  }));

  it('should dismiss the bottom sheet with cancel when rawLatex or filename is empty', fakeAsync(() => {
    component.componentId = 'math';
    component.attrsCustomizationArgsDict = {
      math_content: {raw_latex: '', svg_filename: ''},
    } as unknown as CustomizationArgsForRteType;
    component.customizationArgSpecs = [
      {
        name: 'math_content',
        default_value: {raw_latex: '', svg_filename: ''},
      },
    ] as unknown as CustomizationArgsSpecsType;
    spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
    component.tmpCustomizationArgs = [];
    (component as unknown as {data: undefined}).data = undefined;
    component.ngOnInit();
    flush();
    component.customizationArgsForm.value[0] = {
      raw_latex: '',
      svgFile: null,
      svg_filename: '',
    };
    component.onCustomizationArgsFormChange(
      component.customizationArgsForm.value
    );
    component.save();
    flush();
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith('cancel');
    expect(component.isSaving).toBeFalse();
  }));

  it('should not re-upload math SVG if raw_latex is unchanged in bottom sheet mode', fakeAsync(() => {
    component.componentId = 'math';
    component.attrsCustomizationArgsDict = {
      math_content: {
        raw_latex: 'x^2',
        svg_filename: 'mathImage_existing.svg',
      },
    } as unknown as CustomizationArgsForRteType;
    component.customizationArgSpecs = [
      {
        name: 'math_content',
        default_value: {raw_latex: '', svg_filename: ''},
      },
    ] as unknown as CustomizationArgsSpecsType;
    spyOn(assetsBackendApiService, 'saveMathExpressionImage');
    component.tmpCustomizationArgs = [];
    (component as unknown as {data: undefined}).data = undefined;
    component.ngOnInit();
    flush();

    component.customizationArgsForm.value[0] = {
      raw_latex: 'x^2',
      svgFile: 'Svg Data',
      svg_filename: 'mathImage_newly_generated.svg',
      mathExpressionSvgIsBeingProcessed: false,
    };
    component.onCustomizationArgsFormChange(
      component.customizationArgsForm.value
    );

    component.save();
    flush();

    expect(
      assetsBackendApiService.saveMathExpressionImage
    ).not.toHaveBeenCalled();
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith({
      math_content: {
        raw_latex: 'x^2',
        svg_filename: 'mathImage_existing.svg',
      },
    });
  }));

  it('should upload unchanged copied math to the current entity', fakeAsync(() => {
    component.componentId = 'math';
    component.isCopied = true;
    component.attrsCustomizationArgsDict = {
      math_content: {raw_latex: 'x^2', svg_filename: 'mathImage_existing.svg'},
    } as unknown as CustomizationArgsForRteType;
    component.customizationArgSpecs = [
      {
        name: 'math_content',
        default_value: {raw_latex: '', svg_filename: ''},
      },
    ] as unknown as CustomizationArgsSpecsType;
    (component as unknown as {data: undefined}).data = undefined;
    component.tmpCustomizationArgs = [];
    spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
      AppConstants.IMAGE_SAVE_DESTINATION_SERVER
    );
    spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
    spyOn(pageContextService, 'getEntityId').and.returnValue('destination');
    const file = new Blob(['Svg Data']);
    spyOn(
      imageUploadHelperService,
      'convertImageDataToImageFile'
    ).and.returnValue(file);
    const upload = spyOn(
      assetsBackendApiService,
      'saveMathExpressionImage'
    ).and.returnValue(Promise.resolve({filename: 'mathImage_new.svg'}));
    component.ngOnInit();
    flush();
    component.customizationArgsForm.value[0] = {
      raw_latex: 'x^2',
      svgFile: 'Svg Data',
      svg_filename: 'mathImage_new.svg',
      mathExpressionSvgIsBeingProcessed: false,
    };
    component.save();
    flush();
    expect(upload).toHaveBeenCalledOnceWith(
      file,
      'mathImage_new.svg',
      'exploration',
      'destination'
    );
    expect(bottomSheetRef.dismiss).toHaveBeenCalledWith({
      math_content: {raw_latex: 'x^2', svg_filename: 'mathImage_new.svg'},
    });
  }));

  describe('when a math save cancel path is hit', () => {
    beforeEach(fakeAsync(() => {
      component.componentId = 'math';
      component.attrsCustomizationArgsDict = {
        math_content: {raw_latex: '', svg_filename: ''},
      } as unknown as CustomizationArgsForRteType;
      component.customizationArgSpecs = [
        {
          name: 'math_content',
          default_value: {raw_latex: '', svg_filename: ''},
        },
      ] as unknown as CustomizationArgsSpecsType;
      spyOn(alertsService, 'addWarning');
      component.tmpCustomizationArgs = [];
      (component as unknown as {data: undefined}).data = undefined;
      component.ngOnInit();
      flush();
    }));

    it('should dismiss the bottom sheet with cancel when the SVG file is missing', fakeAsync(() => {
      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2',
        svgFile: null,
        svg_filename: 'mathImage.svg',
        mathExpressionSvgIsBeingProcessed: false,
      };

      component.save();
      flush();

      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'SVG file is missing.'
      );
      expect(bottomSheetRef.dismiss).toHaveBeenCalledWith('cancel');
      expect(component.isSaving).toBeFalse();
    }));

    it('should dismiss the bottom sheet with cancel when the SVG file cannot be processed', fakeAsync(() => {
      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2',
        svgFile: 'Svg Data',
        svg_filename: 'mathImage.svg',
        mathExpressionSvgIsBeingProcessed: false,
      };
      spyOn(
        imageUploadHelperService,
        'convertImageDataToImageFile'
      ).and.returnValue(null);

      component.save();
      flush();

      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'Failed to process SVG file.'
      );
      expect(bottomSheetRef.dismiss).toHaveBeenCalledWith('cancel');
      expect(component.isSaving).toBeFalse();
    }));

    it('should dismiss the bottom sheet with cancel when the entity context is missing', fakeAsync(() => {
      spyOn(pageContextService, 'getImageSaveDestination').and.returnValue(
        AppConstants.IMAGE_SAVE_DESTINATION_SERVER
      );
      spyOn(pageContextService, 'getEntityType').and.returnValue('exploration');
      spyOn(pageContextService, 'getEntityId').and.returnValue('');
      component.customizationArgsForm.value[0] = {
        raw_latex: 'x^2',
        svgFile: 'Svg Data',
        svg_filename: 'mathImage.svg',
        mathExpressionSvgIsBeingProcessed: false,
      };
      spyOn(
        imageUploadHelperService,
        'convertImageDataToImageFile'
      ).and.returnValue(new Blob());

      component.save();
      flush();

      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'Error: Could not retrieve entity type or entity ID.'
      );
      expect(bottomSheetRef.dismiss).toHaveBeenCalledWith('cancel');
      expect(component.isSaving).toBeFalse();
    }));
  });
});
