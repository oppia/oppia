// Copyright 2014 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for the exploration history tab.
 */

import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {ExplorationMetadata} from 'domain/exploration/exploration-metadata.model';
import {EditabilityService} from 'services/editability.service';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {DateTimeFormatService} from 'services/date-time-format.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {HistoryTabComponent} from './history-tab.component';
import {HistoryTabBackendApiService} from '../services/history-tab-backend-api.service';
import {
  CompareVersionsService,
  CompareVersionData,
} from './services/compare-versions.service';
import {ExplorationDataService} from '../services/exploration-data.service';
import {RouterService} from '../services/router.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';

const createMockExplorationMetadata = (): ExplorationMetadata => {
  return ExplorationMetadata.createFromBackendDict({
    title: 'An exploration',
    category: '',
    objective: '',
    language_code: 'en',
    tags: [],
    blurb: '',
    author_notes: '',
    states_schema_version: 50,
    init_state_name: 'Introduction',
    param_specs: {},
    param_changes: [],
    auto_tts_enabled: false,
    edits_allowed: true,
  });
};

const createMockCompareVersionData = (): CompareVersionData => {
  return {
    nodes: {},
    links: [],
    finalStateIds: [],
    v1InitStateId: 0,
    v2InitStateId: 0,
    v1States: {},
    v2States: {},
    v1Metadata: createMockExplorationMetadata(),
    v2Metadata: createMockExplorationMetadata(),
  };
};

class MockNgbModalRef {
  componentInstance!: {
    version: null;
  };
}

class MockNgbModal {
  open(): Promise<void> {
    return Promise.resolve();
  }
}

describe('History tab component', () => {
  let component: HistoryTabComponent;
  let fixture: ComponentFixture<HistoryTabComponent>;
  let ngbModal: NgbModal;
  let compareVersionsService: CompareVersionsService;
  let editabilityService: EditabilityService;
  let dateTimeFormatService: DateTimeFormatService;
  let windowRef: WindowRef;
  let historyTabBackendApiService: HistoryTabBackendApiService;

  let mockRefreshVersionHistoryEmitter = new EventEmitter();
  let explorationId = 'exp1';
  let snapshots = [
    {
      commit_message: 'This is the commit message',
      committer_id: 'committer_3',
      commit_type: '',
      version_number: 1,
      created_on_ms: 1416563100000,
      commit_cmds: [],
    },
    {
      commit_message: 'This is the commit message 2',
      committer_id: 'committer_3',
      commit_type: '',
      version_number: 2,
      created_on_ms: 1416563100000,
      commit_cmds: [],
    },
  ];

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [HistoryTabComponent],
      providers: [
        {
          provide: NgbModal,
          useClass: MockNgbModal,
        },
        {
          provide: ExplorationDataService,
          useValue: {
            explorationId: explorationId,
            data: {
              version: 2,
            },
            getDataAsync: (cb: () => void) => {
              cb();
              return Promise.resolve({
                version: 2,
              });
            },
          },
        },
        {
          provide: RouterService,
          useValue: {
            onRefreshVersionHistory: mockRefreshVersionHistoryEmitter,
            getActiveTabName() {
              return 'main';
            },
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(HistoryTabComponent);
    component = fixture.componentInstance;

    dateTimeFormatService = TestBed.inject(DateTimeFormatService);
    editabilityService = TestBed.inject(EditabilityService);
    windowRef = TestBed.inject(WindowRef);
    ngbModal = TestBed.inject(NgbModal);
    compareVersionsService = TestBed.inject(CompareVersionsService);
    historyTabBackendApiService = TestBed.inject(HistoryTabBackendApiService);

    spyOn(dateTimeFormatService, 'getLocaleDateTimeHourString').and.returnValue(
      '11/21/2014'
    );
    fixture.detectChanges();

    component.diffData = createMockCompareVersionData();
    component.compareVersionMetadata = {
      earlierVersion: {
        versionNumber: 2,
        committerId: 'user1',
        createdOnMsecsStr: '11/21/2014',
        commitMessage: 'message 1',
      },
      laterVersion: {
        versionNumber: 3,
        committerId: 'user2',
        createdOnMsecsStr: '11/21/2014',
        commitMessage: 'message 2',
      },
    };
    component.selectedVersionsArray = [1, 4];
    component.ngOnInit();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should initialize controller properties after its initialization', () => {
    expect(component.explorationId).toBe(explorationId);
    expect(component.explorationAllSnapshotsUrl).toBe(
      '/createhandler/snapshots/exp1'
    );
    expect(component.revertExplorationUrl).toBe('/createhandler/revert/exp1');
    expect(component.explorationDownloadUrl).toBe(
      '/createhandler/download/exp1'
    );

    expect(component.explorationVersionMetadata).toBe(null);
    expect(component.versionCheckboxArray).toEqual([]);
    expect(component.displayedCurrentPageNumber).toBe(1);
    expect(component.versionNumbersToDisplay).toEqual(0);
  });

  it('should get version header', () => {
    const result = component.getVersionHeader({
      versionNumber: 1,
      committerId: 'user1',
      createdOnMsecsStr: '11/21/2014',
      commitMessage: 'test commit',
    });

    expect(result).toBe('Revision #1 by user1 (11/21/2014): test commit');
  });

  it(
    'should refresh version history when refreshVersionHistory flag is' +
      ' broadcasted and force refresh is true',
    fakeAsync(() => {
      spyOn(historyTabBackendApiService, 'getData').and.returnValue(
        Promise.resolve({
          summaries: [],
          snapshots: snapshots,
        })
      );

      component.refreshVersionHistory();

      let data = {
        forceRefresh: true,
      };

      mockRefreshVersionHistoryEmitter.emit(data);
      tick();

      expect(component.currentVersion).toBe(2);
      expect(component.hideHistoryGraph).toBe(true);
      expect(component.comparisonsAreDisabled).toBe(false);
      expect(component.totalExplorationVersionMetadata.length).toBe(2);
      expect(
        component.totalExplorationVersionMetadata.map(
          metadata => metadata.versionNumber
        )
      ).toEqual([2, 1]);
      expect(
        component.totalExplorationVersionMetadata.map(
          metadata => metadata.commitMessage
        )
      ).toEqual(['This is the commit message 2', 'This is the commit message']);
      expect(component.explorationVersionMetadata).toEqual(
        component.totalExplorationVersionMetadata
      );
      expect(component.versionCheckboxArray).toEqual([
        {vnum: 2, selected: false},
        {vnum: 1, selected: false},
      ]);
    })
  );

  it('should update displayed versions when the page size changes', () => {
    const versions = Array.from({length: 17}, (_, index) => ({
      versionNumber: 17 - index,
      committerId: 'committer_3',
      createdOnMsecsStr: '11/21/2014',
      commitMessage: 'Commit ' + (17 - index),
    }));

    component.filteredVersionMetadata = versions;
    component.versionNumbersToDisplay = versions.length;
    component.VERSIONS_PER_PAGE = 10;
    component.displayedCurrentPageNumber = 1;
    component.changeItemsPerPage();

    expect(component.explorationVersionMetadata).toEqual(versions.slice(0, 10));

    component.paginator({
      previousPageIndex: 0,
      pageIndex: 0,
      pageSize: 15,
      length: versions.length,
    });

    expect(component.displayedCurrentPageNumber).toBe(1);
    expect(component.VERSIONS_PER_PAGE).toBe(15);
    expect(component.explorationVersionMetadata).toEqual(versions.slice(0, 15));
    expect(component.startingIndex).toBe(1);
    expect(component.endIndex).toBe(15);
  });

  it('should display the next page when the page size is unchanged', () => {
    const versions = Array.from({length: 17}, (_, index) => ({
      versionNumber: 17 - index,
      committerId: 'committer_3',
      createdOnMsecsStr: '11/21/2014',
      commitMessage: 'Commit ' + (17 - index),
    }));

    component.filteredVersionMetadata = versions;
    component.versionNumbersToDisplay = versions.length;
    component.VERSIONS_PER_PAGE = 10;
    component.displayedCurrentPageNumber = 1;
    component.changeItemsPerPage();

    expect(component.explorationVersionMetadata).toEqual(versions.slice(0, 10));

    component.paginator({
      previousPageIndex: 0,
      pageIndex: 1,
      pageSize: 10,
      length: versions.length,
    });

    expect(component.displayedCurrentPageNumber).toBe(2);
    expect(component.VERSIONS_PER_PAGE).toBe(10);
    expect(component.explorationVersionMetadata).toEqual(
      versions.slice(10, 17)
    );
    expect(component.startingIndex).toBe(11);
    expect(component.endIndex).toBe(17);
  });

  it('should compare selected versions successfully', fakeAsync(() => {
    const diffData = createMockCompareVersionData();

    spyOn(historyTabBackendApiService, 'getData').and.returnValue(
      Promise.resolve({
        summaries: [],
        snapshots: snapshots,
      })
    );

    const getDiffGraphDataSpy = spyOn(
      compareVersionsService,
      'getDiffGraphData'
    ).and.returnValue(Promise.resolve(diffData));

    component.refreshVersionHistory();
    tick();

    const laterVersion = component.totalExplorationVersionMetadata[0];
    const earlierVersion = component.totalExplorationVersionMetadata[1];

    expect(laterVersion.versionNumber).toBe(2);
    expect(earlierVersion.versionNumber).toBe(1);

    component.changeSelectedVersions(laterVersion, 1);

    expect(getDiffGraphDataSpy).not.toHaveBeenCalled();

    component.changeSelectedVersions(earlierVersion, 2);
    tick();

    expect(component.selectedVersionsArray).toEqual([2, 1]);
    expect(getDiffGraphDataSpy).toHaveBeenCalledTimes(1);
    expect(getDiffGraphDataSpy).toHaveBeenCalledWith(1, 2);
    expect(component.hideHistoryGraph).toBe(false);
    expect(component.diffData).toBe(diffData);
    expect(component.compareVersionMetadata.earlierVersion).toEqual(
      earlierVersion
    );
    expect(component.compareVersionMetadata.laterVersion).toEqual(laterVersion);
    expect(component.earlierVersionHeader).toBe(
      'Revision #1 by committer_3 (11/21/2014): This is the commit message'
    );
    expect(component.laterVersionHeader).toBe(
      'Revision #2 by committer_3 (11/21/2014): This is the commit message 2'
    );
  }));

  it('should show exploration metadata diff modal', fakeAsync(() => {
    const diffData = createMockCompareVersionData();

    const modalComponentInstance: {
      oldMetadata: ExplorationMetadata | null;
      newMetadata: ExplorationMetadata | null;
      headers: {leftPane: string; rightPane: string} | null;
    } = {
      oldMetadata: null,
      newMetadata: null,
      headers: null,
    };

    const modalRef = {
      componentInstance: modalComponentInstance,
      result: Promise.resolve(),
    } as NgbModalRef;

    const openModalSpy = spyOn(ngbModal, 'open').and.returnValue(modalRef);

    component.diffData = diffData;
    component.earlierVersionHeader = 'Revision #1';
    component.laterVersionHeader = 'Revision #2';

    component.showExplorationMetadataDiffModal();
    tick();

    expect(openModalSpy).toHaveBeenCalledTimes(1);
    expect(modalComponentInstance.oldMetadata).toBe(diffData.v1Metadata);
    expect(modalComponentInstance.newMetadata).toBe(diffData.v2Metadata);
    expect(modalComponentInstance.headers).toEqual({
      leftPane: 'Revision #1',
      rightPane: 'Revision #2',
    });
  }));

  it('should dismiss exploration metadata diff modal', fakeAsync(() => {
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: {
        oldMetadata: null,
        newMetadata: null,
        headers: null,
      },
      result: Promise.reject(),
    } as NgbModalRef);

    component.diffData = createMockCompareVersionData();

    component.showExplorationMetadataDiffModal();
    tick();

    expect(ngbModal.open).toHaveBeenCalled();
  }));

  it('should open a new tab for download exploration with version', () => {
    const mockWindow = jasmine.createSpyObj<Window>('Window', ['open']);
    spyOnProperty(windowRef, 'nativeWindow').and.returnValue(mockWindow);
    component.downloadExplorationWithVersion(1);

    expect(windowRef.nativeWindow.open).toHaveBeenCalledWith(
      '/createhandler/download/exp1?v=1',
      '&output_format=zip'
    );
  });

  it('should open check revert exploration modal', () => {
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: new MockNgbModalRef(),
      result: Promise.resolve(),
    } as NgbModalRef);

    component.showCheckRevertExplorationModal(1);

    expect(ngbModal.open).toHaveBeenCalled();
  });

  it('should not open revert exploration model when exploration is invalid', fakeAsync(() => {
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: new MockNgbModalRef(),
      result: Promise.resolve(1),
      close: () => {},
    } as NgbModalRef);
    spyOn(component, 'showRevertExplorationModal');
    const historyBackendCall = spyOn(
      historyTabBackendApiService,
      'getCheckRevertValidData'
    ).and.returnValue(Promise.resolve({valid: false, details: 'details'}));

    component.showCheckRevertExplorationModal(1);
    tick();

    expect(historyBackendCall).toHaveBeenCalled();
    expect(component.showRevertExplorationModal).not.toHaveBeenCalled();
  }));

  it('should open revert exploration modal when exploration is valid', fakeAsync(() => {
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: new MockNgbModalRef(),
      result: Promise.resolve(1),
      close: () => {},
    } as NgbModalRef);
    spyOn(component, 'showRevertExplorationModal');
    const historyBackendCall = spyOn(
      historyTabBackendApiService,
      'getCheckRevertValidData'
    ).and.returnValue(Promise.resolve({valid: true, details: null}));

    component.showCheckRevertExplorationModal(1);
    tick();

    expect(historyBackendCall).toHaveBeenCalled();
    expect(component.showRevertExplorationModal).toHaveBeenCalled();
  }));

  it('should reload page when closing revert exploration modal', fakeAsync(() => {
    const mockLocation = jasmine.createSpyObj<Location>('Location', ['reload']);
    const mockWindow = jasmine.createSpyObj<Window>('Window', ['open'], {
      location: mockLocation,
    });
    spyOnProperty(windowRef, 'nativeWindow').and.returnValue(mockWindow);
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: new MockNgbModalRef(),
      result: Promise.resolve(1),
    } as NgbModalRef);

    let spyObj = spyOn(historyTabBackendApiService, 'postData').and.returnValue(
      Promise.resolve(null)
    );

    component.showRevertExplorationModal(1);
    tick();

    expect(spyObj).toHaveBeenCalled();
    expect(windowRef.nativeWindow.location.reload).toHaveBeenCalled();
  }));

  it('should handle failed revert exploration request', fakeAsync(() => {
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: new MockNgbModalRef(),
      result: Promise.resolve(1),
    } as NgbModalRef);

    spyOn(historyTabBackendApiService, 'postData').and.returnValue(
      Promise.reject()
    );

    component.showRevertExplorationModal(1);
    tick();

    expect(historyTabBackendApiService.postData).toHaveBeenCalled();
  }));

  it('should not reload page when dismissing revert exploration modal', () => {
    const mockLocation = jasmine.createSpyObj<Location>('Location', ['reload']);
    const mockWindow = jasmine.createSpyObj<Window>('Window', ['open'], {
      location: mockLocation,
    });
    spyOnProperty(windowRef, 'nativeWindow').and.returnValue(mockWindow);
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: new MockNgbModalRef(),
      result: Promise.reject(),
    } as NgbModalRef);

    component.showRevertExplorationModal(1);

    expect(windowRef.nativeWindow.location.reload).not.toHaveBeenCalled();
  });

  it('should return if the content is editable', () => {
    spyOn(editabilityService, 'isEditable').and.returnValue(false);
    expect(component.isEditable()).toEqual(false);
  });

  it('should filter the history by username', () => {
    let snapshots = [
      {
        versionNumber: 1,
        committerId: 'committer_3',
        createdOnMsecsStr: '11/21/2014',
        commitMessage: 'This is the commit message',
      },
      {
        versionNumber: 2,
        committerId: 'committer_3',
        createdOnMsecsStr: '11/21/2014',
        commitMessage: 'This is the commit message 2',
      },
      {
        versionNumber: 3,
        committerId: 'committer_1',
        createdOnMsecsStr: '11/21/2014',
        commitMessage: 'This is the commit message 2',
      },
    ];
    component.totalExplorationVersionMetadata = snapshots;
    component.username = '';
    component.filterByUsername();

    expect(component.filteredVersionMetadata).toEqual(snapshots);

    component.username = 'committer_3';
    component.filterByUsername();

    expect(component.filteredVersionMetadata).toEqual([
      snapshots[0],
      snapshots[1],
    ]);

    component.username = 'committer_1';
    component.filterByUsername();

    expect(component.filteredVersionMetadata).toEqual([snapshots[2]]);
  });

  it('should reset the graph', () => {
    component.hideHistoryGraph = false;
    component.resetGraph();
    expect(component.hideHistoryGraph).toBe(true);
  });

  it('should reverse the array when the date filter is applied', () => {
    let snapshots = [
      {
        commitMessage: 'This is the commit message',
        committerId: 'committer_3',
        versionNumber: 1,
        createdOnMsecsStr: '11/21/2014',
        tooltipText: 'tooltip',
      },
      {
        commitMessage: 'This is the commit message 2',
        committerId: 'committer_3',
        versionNumber: 2,
        createdOnMsecsStr: '11/21/2014',
        tooltipText: 'tooltip',
      },
      {
        commitMessage: 'This is the commit message 2',
        committerId: 'committer_1',
        versionNumber: 3,
        createdOnMsecsStr: '11/21/2014',
        tooltipText: 'tooltip',
      },
    ];
    component.explorationVersionMetadata = snapshots;
    component.reverseDateOrder();
    expect(component.explorationVersionMetadata[0].versionNumber).toEqual(3);
    expect(component.explorationVersionMetadata[2].versionNumber).toEqual(1);

    component.reverseDateOrder();
    expect(component.explorationVersionMetadata[0].versionNumber).toEqual(1);
    expect(component.explorationVersionMetadata[2].versionNumber).toEqual(3);
  });

  it('should find the versions to compare', fakeAsync(() => {
    spyOn(component, 'getVersionHeader').and.stub();
    spyOn(compareVersionsService, 'getDiffGraphData').and.returnValue(
      Promise.resolve(null)
    );

    component.selectedVersionsArray = [1, 4];
    component.compareVersionMetadata = {};
    component.totalExplorationVersionMetadata = [
      {
        committerId: '1',
        createdOnMsecsStr: '10',
        commitMessage: 'commit message 1',
        versionNumber: 1,
      },
      {
        committerId: '2',
        createdOnMsecsStr: '10',
        commitMessage: 'commit message 2',
        versionNumber: 2,
      },
      {
        committerId: '3',
        createdOnMsecsStr: '10',
        commitMessage: 'commit message 3',
        versionNumber: 3,
      },
      {
        committerId: '4',
        createdOnMsecsStr: '10',
        commitMessage: 'commit message 4',
        versionNumber: 4,
      },
    ];
    component.changeCompareVersion();
    tick();
    expect(component.compareVersionMetadata.earlierVersion).toEqual(
      component.totalExplorationVersionMetadata[0]
    );
    expect(component.compareVersionMetadata.laterVersion).toEqual(
      component.totalExplorationVersionMetadata[3]
    );

    component.selectedVersionsArray = [2, 4];

    component.changeCompareVersion();
    tick();
    expect(component.compareVersionMetadata.earlierVersion).toEqual(
      component.totalExplorationVersionMetadata[1]
    );
    expect(component.compareVersionMetadata.laterVersion).toEqual(
      component.totalExplorationVersionMetadata[3]
    );

    component.selectedVersionsArray = [2, 3];

    component.changeCompareVersion();
    tick();
    expect(component.compareVersionMetadata.earlierVersion).toEqual(
      component.totalExplorationVersionMetadata[1]
    );
    expect(component.compareVersionMetadata.laterVersion).toEqual(
      component.totalExplorationVersionMetadata[2]
    );
  }));

  it('should return when earlierIndex or laterIndex is null', fakeAsync(() => {
    spyOn(compareVersionsService, 'getDiffGraphData').and.returnValue(
      Promise.resolve(createMockCompareVersionData())
    );

    component.selectedVersionsArray = [10, 20];

    component.totalExplorationVersionMetadata = [
      {
        versionNumber: 1,
        committerId: 'user1',
        createdOnMsecsStr: '11/21/2014',
        commitMessage: 'msg1',
      },
      {
        versionNumber: 2,
        committerId: 'user2',
        createdOnMsecsStr: '11/21/2014',
        commitMessage: 'msg2',
      },
    ];

    component.changeCompareVersion();

    tick();

    expect(component.diffData).toBeNull();
    expect(component.compareVersionMetadata.earlierVersion).toBeUndefined();
    expect(component.compareVersionMetadata.laterVersion).toBeUndefined();
    expect(compareVersionsService.getDiffGraphData).not.toHaveBeenCalled();
  }));

  it('should return when earlier or later version is missing', fakeAsync(() => {
    spyOn(compareVersionsService, 'getDiffGraphData').and.returnValue(
      Promise.resolve(null)
    );

    component.selectedVersionsArray = [1, 2];

    component.totalExplorationVersionMetadata = [
      {
        committerId: '1',
        createdOnMsecsStr: '10',
        commitMessage: 'msg',
        versionNumber: 1,
      },
    ];

    component.changeCompareVersion();
    tick();

    expect(component.earlierVersionHeader).toBe('');
    expect(component.laterVersionHeader).toBe('');
  }));

  it('should return when earlierVersion becomes undefined in promise callback', fakeAsync(() => {
    spyOn(compareVersionsService, 'getDiffGraphData').and.returnValue(
      Promise.resolve(createMockCompareVersionData())
    );

    spyOn(component, 'getVersionHeader');

    component.selectedVersionsArray = [1, 2];

    component.totalExplorationVersionMetadata = [
      {
        versionNumber: 1,
        committerId: 'user1',
        createdOnMsecsStr: '11/21/2014',
        commitMessage: 'msg1',
      },
      {
        versionNumber: 2,
        committerId: 'user2',
        createdOnMsecsStr: '11/21/2014',
        commitMessage: 'msg2',
      },
    ];

    component.changeCompareVersion();

    component.compareVersionMetadata.earlierVersion = undefined;

    tick();

    expect(component.getVersionHeader).not.toHaveBeenCalled();
  }));
});
