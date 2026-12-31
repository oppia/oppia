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
 * @fileoverview Unit tests for BeamJobsTabComponent.
 */

import {ClipboardModule} from '@angular/cdk/clipboard';
import {HarnessLoader} from '@angular/cdk/testing';
import {TestbedHarnessEnvironment} from '@angular/cdk/testing/testbed';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {ReactiveFormsModule} from '@angular/forms';
import {MatLegacyAutocompleteModule as MatAutocompleteModule} from '@angular/material/legacy-autocomplete';
import {MatLegacyAutocompleteHarness as MatAutocompleteHarness} from '@angular/material/legacy-autocomplete/testing';
import {MatLegacyButtonModule as MatButtonModule} from '@angular/material/legacy-button';
import {MatLegacyButtonHarness as MatButtonHarness} from '@angular/material/legacy-button/testing';
import {MatLegacyCardModule as MatCardModule} from '@angular/material/legacy-card';
import {MatLegacyDialogModule as MatDialogModule} from '@angular/material/legacy-dialog';
import {MatLegacyDialogHarness as MatDialogHarness} from '@angular/material/legacy-dialog/testing';
import {MatIconModule} from '@angular/material/icon';
import {MatLegacyInputModule as MatInputModule} from '@angular/material/legacy-input';
import {MatLegacyInputHarness as MatInputHarness} from '@angular/material/legacy-input/testing';
import {MatLegacyProgressBarModule as MatProgressBarModule} from '@angular/material/legacy-progress-bar';
import {MatLegacyTableModule as MatTableModule} from '@angular/material/legacy-table';
import {MatLegacyTableHarness as MatTableHarness} from '@angular/material/legacy-table/testing';
import {MatLegacyTabsModule as MatTabsModule} from '@angular/material/legacy-tabs';
import {MatLegacyTooltipModule as MatTooltipModule} from '@angular/material/legacy-tooltip';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {of} from 'rxjs';
import {marbles} from 'rxjs-marbles';
import {BeamJobsTabComponent} from './beam-jobs-tab.component';

import {BeamJobRun} from 'domain/jobs/beam-job-run.model';
import {BeamJob} from 'domain/jobs/beam-job.model';
import {CancelBeamJobDialogComponent} from 'pages/release-coordinator-page/components/cancel-beam-job-dialog.component';
import {StartNewBeamJobDialogComponent} from 'pages/release-coordinator-page/components/start-new-beam-job-dialog.component';
import {ViewBeamJobOutputDialogComponent} from 'pages/release-coordinator-page/components/view-beam-job-output-dialog.component';
import {ReleaseCoordinatorBackendApiService} from 'pages/release-coordinator-page/services/release-coordinator-backend-api.service';
import {BeamJobRunResult} from 'domain/jobs/beam-job-run-result.model';
import {HttpClientTestingModule} from '@angular/common/http/testing';

describe('Beam Jobs Tab Component', () => {
  let fixture: ComponentFixture<BeamJobsTabComponent>;
  let component: BeamJobsTabComponent;
  let loader: HarnessLoader;

  let backendApiService: jasmine.SpyObj<ReleaseCoordinatorBackendApiService>;

  const fooJob = new BeamJob('FooJob');
  const barJob = new BeamJob('BarJob');
  const bazJob = new BeamJob('BazJob');
  const beamJobs = [fooJob, barJob, bazJob];

  const runningFooJob = new BeamJobRun('123', 'FooJob', 'RUNNING', 0, 0, false);
  const pendingBarJob = new BeamJobRun('456', 'BarJob', 'PENDING', 0, 0, false);
  const doneBarJob = new BeamJobRun('789', 'BarJob', 'DONE', 0, 0, false);
  const beamJobRuns = [runningFooJob, pendingBarJob, doneBarJob];
  const terminalBeamJobRuns = [doneBarJob];

  beforeEach(waitForAsync(async () => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        ClipboardModule,
        MatAutocompleteModule,
        MatButtonModule,
        MatCardModule,
        MatDialogModule,
        MatIconModule,
        MatInputModule,
        MatProgressBarModule,
        MatTableModule,
        MatTabsModule,
        MatTooltipModule,
        NoopAnimationsModule,
        ReactiveFormsModule,
      ],
      declarations: [
        BeamJobsTabComponent,
        CancelBeamJobDialogComponent,
        StartNewBeamJobDialogComponent,
        ViewBeamJobOutputDialogComponent,
      ],
      providers: [
        {
          provide: ReleaseCoordinatorBackendApiService,
          useValue: jasmine.createSpyObj(
            'ReleaseCoordinatorBackendApiService',
            [
              'getBeamJobs',
              'getBeamJobRuns',
              'startNewBeamJob',
              'cancelBeamJobRun',
              'getBeamJobRunOutput',
            ]
          ) as jasmine.SpyObj<ReleaseCoordinatorBackendApiService>,
        },
      ],
    });

    await TestBed.compileComponents();

    backendApiService = TestBed.inject(
      ReleaseCoordinatorBackendApiService
    ) as unknown as jasmine.SpyObj<ReleaseCoordinatorBackendApiService>;
    backendApiService.getBeamJobs.and.returnValue(of(beamJobs));
    backendApiService.getBeamJobRuns.and.returnValue(of(beamJobRuns));
    backendApiService.startNewBeamJob.and.returnValue(
      of(new BeamJobRun('123', 'FooJob', 'RUNNING', 0, 0, false))
    );
    backendApiService.cancelBeamJobRun.and.returnValue(
      of(new BeamJobRun('123', 'FooJob', 'CANCELLED', 0, 0, false))
    );
    backendApiService.getBeamJobRunOutput.and.returnValue(
      of(new BeamJobRunResult('abc', '123'))
    );

    fixture = TestBed.createComponent(BeamJobsTabComponent);
    component = fixture.componentInstance;
    // NOTE: This must use .documentRootLoader(), otherwise the DOM elements
    // within the dialog components won't be found.
    loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
  }));

  it(
    'should wait until both jobs and runs are emitted',
    marbles(m => {
      const beamJobsOutput = m.hot('   ^-j---|', {j: beamJobs});
      const beamJobRunsOutput = m.hot('^---r-|', {r: beamJobRuns});
      const expectedNames = '          e---n--';
      const expectedRuns = '           e---r--';
      backendApiService.getBeamJobs.and.returnValue(beamJobsOutput);
      backendApiService.getBeamJobRuns.and.returnValue(beamJobRunsOutput);

      fixture.detectChanges();

      m.expect(component.jobNames).toBeObservable(expectedNames, {
        e: [],
        n: beamJobs.map(j => j.name),
      });
      m.expect(component.beamJobRuns).toBeObservable(expectedRuns, {
        e: [],
        r: beamJobRuns,
      });

      component.beamJobRunsRefreshIntervalSubscription.unsubscribe();
    })
  );

  it(
    'should return empty array when jobs fail to load',
    marbles(m => {
      const beamJobs = m.hot('^-#', undefined, new Error('err'));
      const expectedNames = ' e-e';
      backendApiService.getBeamJobs.and.returnValue(beamJobs);

      fixture.detectChanges();
      m.expect(component.jobNames).toBeObservable(expectedNames, {e: []});

      component.beamJobRunsRefreshIntervalSubscription.unsubscribe();
    })
  );

  it(
    'should return empty array when runs fail to load',
    marbles(m => {
      const beamJobRuns = m.hot('^-#', undefined, new Error('err'));
      const expectedRuns = '     e-e';
      backendApiService.getBeamJobRuns.and.returnValue(beamJobRuns);

      fixture.detectChanges();
      m.expect(component.beamJobRuns).toBeObservable(expectedRuns, {e: []});

      component.beamJobRunsRefreshIntervalSubscription.unsubscribe();
    })
  );

  it('should update the table when the job name input changes', async () => {
    const input = await loader.getHarness(MatInputHarness);
    const autocomplete = await loader.getHarness(MatAutocompleteHarness);
    const table = await loader.getHarness(MatTableHarness);

    await input.setValue('Fo');
    fixture.detectChanges();

    expect((await autocomplete.getOptions()).length).toEqual(1);
    expect((await table.getRows()).length).toEqual(1);

    await input.setValue('Fob');
    fixture.detectChanges();

    expect(await autocomplete.isOpen()).toBeFalse();
    expect((await table.getRows()).length).toEqual(0);

    await input.setValue('Ba');
    fixture.detectChanges();

    expect((await autocomplete.getOptions()).length).toEqual(2);
    expect((await table.getRows()).length).toEqual(2);

    component.jobNameControl.reset();
    fixture.detectChanges();

    expect(await input.getValue()).toBe('');
    expect((await table.getRows()).length).toEqual(beamJobRuns.length);

    component.ngOnDestroy();
  });

  it('should deselect a job after changing the input', async () => {
    const autocomplete = await loader.getHarness(MatAutocompleteHarness);
    const input = await loader.getHarness(MatInputHarness);

    expect(component.selectedJob).toBeUndefined();

    await input.setValue('FooJob');
    await autocomplete.selectOption({text: 'FooJob'});
    fixture.detectChanges();

    expect(component.selectedJob).toEqual(fooJob);

    await input.setValue('FooJo');
    fixture.detectChanges();

    expect(component.selectedJob).toBeUndefined();

    component.ngOnDestroy();
  });

  it('should add a new job after starting a new job run', async () => {
    const autocomplete = await loader.getHarness(MatAutocompleteHarness);
    const input = await loader.getHarness(MatInputHarness);

    const newPendingFooJob = new BeamJobRun(
      '123',
      'FooJob',
      'PENDING',
      0,
      0,
      false,
      null
    );
    backendApiService.startNewBeamJob.and.returnValue(of(newPendingFooJob));

    await input.setValue('FooJob');
    await autocomplete.selectOption({text: 'FooJob'});
    fixture.detectChanges();

    expect(component.beamJobRuns.value).not.toContain(newPendingFooJob);

    const startNewButton = await loader.getHarness(
      MatButtonHarness.with({
        text: 'play_arrow',
      })
    );
    await startNewButton.click();

    expect((await loader.getAllHarnesses(MatDialogHarness)).length).toEqual(1);

    const confirmButton = await loader.getHarness(
      MatButtonHarness.with({
        text: 'Start New Job',
      })
    );
    await confirmButton.click();
    await fixture.whenStable();

    expect(backendApiService.startNewBeamJob).toHaveBeenCalledWith(fooJob);
    expect((await loader.getAllHarnesses(MatDialogHarness)).length).toEqual(0);
    expect(component.beamJobRuns.value).toContain(newPendingFooJob);

    component.ngOnDestroy();
  });

  it('should cancel the job and update its status', async () => {
    const autocomplete = await loader.getHarness(MatAutocompleteHarness);
    const input = await loader.getHarness(MatInputHarness);

    const cancellingFooJob = new BeamJobRun(
      '123',
      'FooJob',
      'CANCELLED',
      0,
      0,
      false
    );
    backendApiService.cancelBeamJobRun.and.returnValue(of(cancellingFooJob));

    await input.setValue('FooJob');
    await autocomplete.selectOption({text: 'FooJob'});
    fixture.detectChanges();

    expect(component.beamJobRuns.value).toContain(runningFooJob);
    expect(component.beamJobRuns.value).not.toContain(cancellingFooJob);

    const cancelButton = await loader.getHarness(
      MatButtonHarness.with({
        text: 'Cancel',
      })
    );
    await cancelButton.click();

    expect((await loader.getAllHarnesses(MatDialogHarness)).length).toEqual(1);

    const confirmButton = await loader.getHarness(
      MatButtonHarness.with({
        text: 'Cancel this Job',
      })
    );
    await confirmButton.click();
    await fixture.whenStable();

    expect(backendApiService.cancelBeamJobRun).toHaveBeenCalledWith(
      runningFooJob
    );
    expect((await loader.getAllHarnesses(MatDialogHarness)).length).toEqual(0);
    expect(component.beamJobRuns.value).not.toContain(runningFooJob);
    expect(component.beamJobRuns.value).toContain(cancellingFooJob);

    component.ngOnDestroy();
  });

  it('should show the job output', async () => {
    const autocomplete = await loader.getHarness(MatAutocompleteHarness);
    const input = await loader.getHarness(MatInputHarness);

    backendApiService.getBeamJobRunOutput.and.returnValue(
      of(new BeamJobRunResult('Lorem Ipsum', ''))
    );

    await input.setValue('BarJob');
    await autocomplete.selectOption({text: 'BarJob'});
    fixture.detectChanges();

    const viewOutputButton = await loader.getHarness(
      MatButtonHarness.with({
        text: 'View Output',
      })
    );
    await viewOutputButton.click();

    const dialog = await loader.getHarness(MatDialogHarness);
    const dialogHost = await dialog.host();
    expect(await dialogHost.text()).toContain('Lorem Ipsum');
    await dialog.close();

    expect(backendApiService.getBeamJobRunOutput).toHaveBeenCalledWith(
      doneBarJob
    );
    expect((await loader.getAllHarnesses(MatDialogHarness)).length).toEqual(0);

    component.ngOnDestroy();
  });

  it('should display View on Dataflow button for jobs with dataflowJobId', async () => {
    const autocomplete = await loader.getHarness(MatAutocompleteHarness);
    const input = await loader.getHarness(MatInputHarness);

    const failedAsyncJob = new BeamJobRun(
      '123',
      'FooJob',
      'FAILED',
      0,
      0,
      false,
      'xyz-123'
    );
    component.beamJobRuns.next([failedAsyncJob]);

    await input.setValue('FooJob');
    await autocomplete.selectOption({text: 'FooJob'});
    fixture.detectChanges();

    const dataflowLink = Array.from(
      fixture.nativeElement.querySelectorAll('a')
    ).find(el =>
      (el as HTMLAnchorElement).textContent?.includes('View on Dataflow')
    ) as HTMLAnchorElement;
    expect(dataflowLink).toBeTruthy();
    expect(dataflowLink.getAttribute('disabled')).toBeNull();
    expect(dataflowLink.getAttribute('href')).toContain(
      failedAsyncJob.getDataflowUrl()
    );
  });

  it('should have disabled Dataflow button for jobs without dataflowJobId', async () => {
    const autocomplete = await loader.getHarness(MatAutocompleteHarness);
    const input = await loader.getHarness(MatInputHarness);

    const failedSyncJob = new BeamJobRun('123', 'FooJob', 'FAILED', 0, 0, true);
    component.beamJobRuns.next([failedSyncJob]);

    await input.setValue('FooJob');
    await autocomplete.selectOption({text: 'FooJob'});
    fixture.detectChanges();

    const dataflowLink = Array.from(
      fixture.nativeElement.querySelectorAll('a')
    ).find(el =>
      (el as HTMLAnchorElement).textContent?.includes('View on Dataflow')
    ) as HTMLAnchorElement;
    expect(dataflowLink).toBeTruthy();
    expect(dataflowLink.getAttribute('disabled')).toEqual('true');
    expect(dataflowLink.getAttribute('href')).toBeNull();
  });

  it('should refresh the beam job runs every 15 seconds', fakeAsync(() => {
    backendApiService.getBeamJobRuns.calls.reset();
    backendApiService.getBeamJobRuns.and.returnValue(of(beamJobRuns));

    fixture.detectChanges();

    // The first time is called by ngOnInit().
    expect(backendApiService.getBeamJobRuns).toHaveBeenCalledTimes(1);

    tick(BeamJobsTabComponent.BEAM_JOB_RUNS_REFRESH_INTERVAL_MSECS);
    fixture.detectChanges();

    // The second time is called out by our interval refresh timer.
    expect(backendApiService.getBeamJobRuns).toHaveBeenCalledTimes(2);

    component.ngOnDestroy();
  }));

  it('should not refresh beam jobs if all jobs are terminal', fakeAsync(() => {
    backendApiService.getBeamJobRuns.calls.reset();
    backendApiService.getBeamJobRuns.and.returnValue(of(terminalBeamJobRuns));

    fixture.detectChanges();

    // The first time is called by ngOnInit().
    expect(backendApiService.getBeamJobRuns).toHaveBeenCalledTimes(1);

    tick(BeamJobsTabComponent.BEAM_JOB_RUNS_REFRESH_INTERVAL_MSECS);
    fixture.detectChanges();

    // The second time should not be called out, because all jobs are terminal.
    expect(backendApiService.getBeamJobRuns).toHaveBeenCalledTimes(1);

    component.ngOnDestroy();
  }));
});
