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
 * @fileoverview Unit tests for partnerships page.
 */

import {NO_ERRORS_SCHEMA, EventEmitter} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {TranslateModule, TranslateService} from '@ngx-translate/core';

import {PartnershipsPageComponent} from './partnerships-page.component';
import {MockTranslatePipe} from 'tests/unit-test-utils';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {PageTitleService} from 'services/page-title.service';
import {AppConstants} from '../../app.constants';

class MockTranslateService {
  onLangChange: EventEmitter<string> = new EventEmitter();
  instant(key: string, interpolateParams?: Object): string {
    return key;
  }
}

describe('Partnerships page', () => {
  let translateService: TranslateService;
  let pageTitleService: PageTitleService;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      declarations: [PartnershipsPageComponent, MockTranslatePipe],
      providers: [
        UrlInterpolationService,
        PageTitleService,
        {
          provide: TranslateService,
          useClass: MockTranslateService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  let component: PartnershipsPageComponent;
  let fixture: ComponentFixture<PartnershipsPageComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(PartnershipsPageComponent);
    component = fixture.componentInstance;
    pageTitleService = TestBed.inject(PageTitleService);
    translateService = TestBed.inject(TranslateService);
  });

  const getCarouselContainers = (): NodeListOf<HTMLElement> => {
    return fixture.nativeElement.querySelectorAll('.partnerships-carousel');
  };

  const mockTranslateInstant = (
    key: string,
    interpolateParams?: Record<string, string | number>
  ): string => {
    if (
      key === 'I18N_PARTNERSHIPS_PAGE_CAROUSEL_SLIDE_ANNOUNCEMENT' &&
      interpolateParams
    ) {
      return (
        `Slide ${interpolateParams.slideNumber} of ` +
        `${interpolateParams.totalSlides}: ${interpolateParams.slideTitle}`
      );
    }
    return key;
  };

  it('should successfully instantiate the component from beforeEach block', () => {
    expect(component).toBeDefined();
  });

  it('should set component properties when ngOnInit() is called', () => {
    spyOn(translateService.onLangChange, 'subscribe');
    component.ngOnInit();

    expect(component.partnershipsImgUrl).toBe(
      '/assets/images/general/partnerships_hero_image.png'
    );
    expect(component.formIconUrl).toBe('/assets/images/icons/icon_form.png');
    expect(component.callIconUrl).toBe('/assets/images/icons/icon_call.png');
    expect(component.changeIconUrl).toBe(
      '/assets/images/icons/icon_change.png'
    );
    expect(translateService.onLangChange.subscribe).toHaveBeenCalled();
  });

  it(
    'should obtain translated page title whenever the selected' +
      'language changes',
    () => {
      component.ngOnInit();
      spyOn(component, 'setPageTitle');
      translateService.onLangChange.emit();

      expect(component.setPageTitle).toHaveBeenCalled();
    }
  );

  it('should set new page title', () => {
    spyOn(translateService, 'instant').and.callThrough();
    spyOn(pageTitleService, 'setDocumentTitle');
    component.setPageTitle();

    expect(translateService.instant).toHaveBeenCalledWith(
      'I18N_PARTNERSHIPS_PAGE_TITLE'
    );
    expect(pageTitleService.setDocumentTitle).toHaveBeenCalledWith(
      'I18N_PARTNERSHIPS_PAGE_TITLE'
    );
  });

  it(
    'should obtain new form link whenever the selected' + 'language changes',
    () => {
      component.ngOnInit();
      spyOn(component, 'setFormLink');
      translateService.onLangChange.emit();

      expect(component.setFormLink).toHaveBeenCalled();
    }
  );

  it('should set the correct form link for English language', () => {
    translateService.currentLang = 'en';
    const formLink = AppConstants.PARTNERSHIPS_FORM_LINK;
    component.setFormLink();

    expect(component.formLink).toBe(formLink);
  });

  it('should set the correct form link for Portuguese language', () => {
    translateService.currentLang = 'pt-br';
    const formLink =
      AppConstants.PARTNERSHIPS_FORM_TRANSLATED_LINK.PREFIX +
      'pt' +
      AppConstants.PARTNERSHIPS_FORM_TRANSLATED_LINK.SUFFIX;
    component.setFormLink();

    expect(component.formLink).toBe(formLink);
  });

  it('should set the correct form link for general languages', () => {
    translateService.currentLang = 'fr';
    const formLink =
      AppConstants.PARTNERSHIPS_FORM_TRANSLATED_LINK.PREFIX +
      'fr' +
      AppConstants.PARTNERSHIPS_FORM_TRANSLATED_LINK.SUFFIX;
    component.setFormLink();

    expect(component.formLink).toBe(formLink);
  });

  it(
    'should set english link for languages not supported by' + ' google forms',
    () => {
      translateService.currentLang = 'pcm';
      const formLink = AppConstants.PARTNERSHIPS_FORM_LINK;
      component.setFormLink();

      expect(component.formLink).toBe(formLink);

      translateService.currentLang = 'kab';
      component.setFormLink();

      expect(component.formLink).toBe(formLink);
    }
  );

  it('should render both carousels with accessible initial state', () => {
    fixture.detectChanges();
    const carousels = getCarouselContainers();

    expect(carousels.length).toBe(2);

    const partnerCarousel = carousels[0];
    const learnerCarousel = carousels[1];

    expect(partnerCarousel.getAttribute('aria-label')).toBe(
      'I18N_PARTNERSHIPS_PAGE_PARTNER_STORIES'
    );
    expect(learnerCarousel.getAttribute('aria-label')).toBe(
      'I18N_PARTNERSHIPS_PAGE_LEARNER_STORIES'
    );
    expect(
      learnerCarousel.classList.contains(
        'e2e-test-learner-stories-coursal-container'
      )
    ).toBe(true);

    expect(
      partnerCarousel.querySelectorAll('[data-test="mat-card-content"]').length
    ).toBe(1);
    expect(
      partnerCarousel.querySelectorAll(
        '.e2e-test-partnerships-page-blog-post-mobile-button'
      ).length
    ).toBe(1);

    [partnerCarousel, learnerCarousel].forEach(carousel => {
      const liveRegion: HTMLElement | null = carousel.querySelector(
        '.visually-hidden[aria-live="polite"][aria-atomic="true"]'
      );
      expect(liveRegion).not.toBeNull();
      expect(liveRegion?.textContent?.trim()).toBe('');

      const prevButton: HTMLButtonElement | null = carousel.querySelector(
        '.carousel-control-prev'
      );
      const nextButton: HTMLButtonElement | null = carousel.querySelector(
        '.carousel-control-next'
      );
      const carouselInner: HTMLElement | null =
        carousel.querySelector('.carousel-inner');
      const indicatorsContainer: HTMLElement | null = carousel.querySelector(
        '.carousel-indicators'
      );
      expect(prevButton?.tagName).toBe('BUTTON');
      expect(prevButton?.getAttribute('type')).toBe('button');
      expect(nextButton?.tagName).toBe('BUTTON');
      expect(nextButton?.getAttribute('type')).toBe('button');
      expect(carouselInner).not.toBeNull();
      expect(indicatorsContainer).not.toBeNull();
      if (
        liveRegion &&
        prevButton &&
        nextButton &&
        carouselInner &&
        indicatorsContainer
      ) {
        expect(Array.from(carousel.children)).toEqual([
          liveRegion,
          prevButton,
          nextButton,
          carouselInner,
          indicatorsContainer,
        ]);
      }

      const indicators = carousel.querySelectorAll<HTMLButtonElement>(
        '.carousel-indicators button'
      );
      expect(indicators.length).toBe(3);
      expect(indicators[0].getAttribute('type')).toBe('button');
      expect(indicators[0].getAttribute('aria-current')).toBe('true');
      expect(indicators[1].getAttribute('aria-current')).toBeNull();
      expect(indicators[2].getAttribute('aria-current')).toBeNull();

      const slides = carousel.querySelectorAll<HTMLElement>('.carousel-item');
      expect(slides.length).toBe(3);
      expect(carousel.getAttribute('role')).toBe('region');
      expect(carousel.getAttribute('aria-roledescription')).toBe(
        'I18N_PARTNERSHIPS_CAROUSEL_ROLE_DESCRIPTION'
      );
      expect(slides[0].getAttribute('role')).toBe('group');
      expect(slides[0].getAttribute('aria-roledescription')).toBe(
        'I18N_PARTNERSHIPS_CAROUSEL_SLIDE_ROLE_DESCRIPTION'
      );
      expect(slides[0].classList.contains('active')).toBe(true);
      expect(slides[0].hidden).toBe(false);
      expect(slides[1].classList.contains('active')).toBe(false);
      expect(slides[1].hidden).toBe(true);
      expect(slides[2].classList.contains('active')).toBe(false);
      expect(slides[2].hidden).toBe(true);
    });
  });

  it('should navigate, wrap, preserve focus, and announce partner stories', () => {
    const instantSpy = spyOn(translateService, 'instant').and.callFake(
      mockTranslateInstant
    );
    fixture.detectChanges();

    const partnerCarousel = getCarouselContainers()[0];
    const prevButton = partnerCarousel.querySelector<HTMLButtonElement>(
      '.carousel-control-prev'
    );
    const nextButton = partnerCarousel.querySelector<HTMLButtonElement>(
      '.carousel-control-next'
    );
    const indicators = partnerCarousel.querySelectorAll<HTMLButtonElement>(
      '.carousel-indicators button'
    );
    const slides =
      partnerCarousel.querySelectorAll<HTMLElement>('.carousel-item');
    const liveRegion: HTMLElement | null = partnerCarousel.querySelector(
      '[aria-live="polite"]'
    );

    expect(prevButton).not.toBeNull();
    expect(nextButton).not.toBeNull();
    if (!prevButton || !nextButton) {
      return;
    }

    const mobileContainer = partnerCarousel.parentElement;
    expect(mobileContainer).not.toBeNull();
    if (!mobileContainer) {
      return;
    }
    mobileContainer.style.setProperty('display', 'block', 'important');

    nextButton.focus();
    nextButton.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(nextButton);
    expect(component.activePartnerSlideIndex).toBe(1);
    expect(slides[0].hidden).toBe(true);
    expect(slides[1].hidden).toBe(false);
    expect(slides[1].classList.contains('active')).toBe(true);
    expect(indicators[1].getAttribute('aria-current')).toBe('true');
    expect(liveRegion?.textContent?.trim()).toBe(
      'Slide 2 of 3: I18N_PARTNERSHIPS_PAGE_PARTNER_STORIES_2_HEADING'
    );

    nextButton.click();
    fixture.detectChanges();
    expect(component.activePartnerSlideIndex).toBe(2);
    expect(liveRegion?.textContent?.trim()).toBe(
      'Slide 3 of 3: I18N_PARTNERSHIPS_PAGE_PARTNER_STORIES_3_HEADING'
    );

    nextButton.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(nextButton);
    expect(component.activePartnerSlideIndex).toBe(0);
    expect(liveRegion?.textContent?.trim()).toBe(
      'Slide 1 of 3: I18N_PARTNERSHIPS_PAGE_PARTNER_STORIES_1_HEADING'
    );

    prevButton.focus();
    prevButton.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(prevButton);
    expect(component.activePartnerSlideIndex).toBe(2);
    expect(slides[2].hidden).toBe(false);
    expect(liveRegion?.textContent?.trim()).toBe(
      'Slide 3 of 3: I18N_PARTNERSHIPS_PAGE_PARTNER_STORIES_3_HEADING'
    );

    indicators[1].focus();
    indicators[1].click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(indicators[1]);
    expect(component.activePartnerSlideIndex).toBe(1);
    expect(indicators[1].getAttribute('aria-current')).toBe('true');
    expect(indicators[2].getAttribute('aria-current')).toBeNull();

    instantSpy.calls.reset();
    indicators[1].click();
    fixture.detectChanges();
    expect(component.activePartnerSlideIndex).toBe(1);
    expect(instantSpy).not.toHaveBeenCalled();

    component.selectPartnerSlide(-1);
    component.selectPartnerSlide(3);
    expect(component.activePartnerSlideIndex).toBe(1);
    expect(instantSpy).not.toHaveBeenCalled();
  });

  it('should navigate, wrap, preserve focus, and announce learner stories', () => {
    const instantSpy = spyOn(translateService, 'instant').and.callFake(
      mockTranslateInstant
    );
    fixture.detectChanges();

    const learnerCarousel = getCarouselContainers()[1];
    const prevButton = learnerCarousel.querySelector<HTMLButtonElement>(
      '.carousel-control-prev'
    );
    const nextButton = learnerCarousel.querySelector<HTMLButtonElement>(
      '.carousel-control-next'
    );
    const indicators = learnerCarousel.querySelectorAll<HTMLButtonElement>(
      '.carousel-indicators button'
    );
    const slides =
      learnerCarousel.querySelectorAll<HTMLElement>('.carousel-item');
    const liveRegion: HTMLElement | null = learnerCarousel.querySelector(
      '[aria-live="polite"]'
    );

    expect(prevButton).not.toBeNull();
    expect(nextButton).not.toBeNull();
    if (!prevButton || !nextButton) {
      return;
    }

    prevButton.focus();
    prevButton.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(prevButton);
    expect(component.activeLearnerSlideIndex).toBe(2);
    expect(slides[0].hidden).toBe(true);
    expect(slides[2].hidden).toBe(false);
    expect(slides[2].classList.contains('active')).toBe(true);
    expect(indicators[2].getAttribute('aria-current')).toBe('true');
    expect(liveRegion?.textContent?.trim()).toBe(
      'Slide 3 of 3: I18N_PARTNERSHIPS_PAGE_LEARNER_STORIES_3_HEADING'
    );

    nextButton.focus();
    nextButton.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(nextButton);
    expect(component.activeLearnerSlideIndex).toBe(0);
    expect(liveRegion?.textContent?.trim()).toBe(
      'Slide 1 of 3: I18N_PARTNERSHIPS_PAGE_LEARNER_STORIES_1_HEADING'
    );

    indicators[1].focus();
    indicators[1].click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(indicators[1]);
    expect(component.activeLearnerSlideIndex).toBe(1);
    expect(indicators[1].getAttribute('aria-current')).toBe('true');
    expect(indicators[0].getAttribute('aria-current')).toBeNull();
    expect(liveRegion?.textContent?.trim()).toBe(
      'Slide 2 of 3: I18N_PARTNERSHIPS_PAGE_LEARNER_STORIES_2_HEADING'
    );

    instantSpy.calls.reset();
    indicators[1].click();
    fixture.detectChanges();
    expect(component.activeLearnerSlideIndex).toBe(1);
    expect(instantSpy).not.toHaveBeenCalled();

    component.selectLearnerSlide(-1);
    component.selectLearnerSlide(3);
    expect(component.activeLearnerSlideIndex).toBe(1);
    expect(instantSpy).not.toHaveBeenCalled();
  });

  it('should unsubscribe on component destruction', () => {
    component.directiveSubscriptions.add(
      translateService.onLangChange.subscribe(() => {
        component.setPageTitle();
      })
    );
    component.ngOnDestroy();

    expect(component.directiveSubscriptions.closed).toBe(true);
  });
});

describe('Partnerships page localized aria-roledescription', () => {
  let fixture: ComponentFixture<PartnershipsPageComponent>;
  let component: PartnershipsPageComponent;
  let translateService: TranslateService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot()],
      declarations: [PartnershipsPageComponent],
      providers: [UrlInterpolationService, PageTitleService],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    translateService = TestBed.inject(TranslateService);
    translateService.setTranslation('ar', {
      I18N_PARTNERSHIPS_CAROUSEL_ROLE_DESCRIPTION: 'شرائح عرض',
      I18N_PARTNERSHIPS_CAROUSEL_SLIDE_ROLE_DESCRIPTION: 'شريحة',
      I18N_PARTNERSHIPS_PAGE_TITLE: 'شراكة مع أوبيا',
    });
    fixture = TestBed.createComponent(PartnershipsPageComponent);
    component = fixture.componentInstance;
  });

  it('should render translated Arabic aria-roledescription in RTL mode', () => {
    const previousDir = document.documentElement.dir;
    document.documentElement.dir = 'rtl';
    try {
      fixture.detectChanges();
      translateService.use('ar');
      fixture.detectChanges();

      const carousels: NodeListOf<HTMLElement> =
        fixture.nativeElement.querySelectorAll('.partnerships-carousel');
      expect(carousels.length).toBe(2);
      carousels.forEach(carousel => {
        expect(carousel.getAttribute('aria-roledescription')).toBe('شرائح عرض');
        const slides = carousel.querySelectorAll<HTMLElement>('[role="group"]');
        expect(slides.length).toBe(3);
        slides.forEach(slide => {
          expect(slide.getAttribute('aria-roledescription')).toBe('شريحة');
        });
      });

      expect(component.formLink).toBe(
        AppConstants.PARTNERSHIPS_FORM_TRANSLATED_LINK.PREFIX +
          'ar' +
          AppConstants.PARTNERSHIPS_FORM_TRANSLATED_LINK.SUFFIX
      );

      const learnerCarousel = carousels[1];
      const nextButton = learnerCarousel.querySelector<HTMLButtonElement>(
        '.e2e-test-learner-stories-carousel-next-button'
      );
      expect(nextButton).not.toBeNull();
      nextButton?.click();
      fixture.detectChanges();
      expect(component.activeLearnerSlideIndex).toBe(1);
    } finally {
      document.documentElement.dir = previousDir;
    }
  });
});
