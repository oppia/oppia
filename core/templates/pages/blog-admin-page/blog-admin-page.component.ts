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
 * @fileoverview Component for the blog admin page.
 */

import {Component, OnInit, ChangeDetectionStrategy} from '@angular/core';
import {
  BlogAdminBackendApiService,
  PlatformParameterBackendResponse,
  PlatformParameterValues,
} from 'domain/blog-admin/blog-admin-backend-api.service';
import {BlogAdminDataService} from 'pages/blog-admin-page/services/blog-admin-data.service';
import {AdminTaskManagerService} from 'pages/admin-page/services/admin-task-manager.service';
import {Schema} from 'services/schema-default-value.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {RoleToActionsBackendResponse} from 'domain/admin/admin-backend-api.service';
import {AlertsService} from 'services/alerts.service';

interface UpdateRoleAction {
  // 'newRole' is 'null' when the form is refreshed.
  newRole: string | null;
  username: string;
  isValid: () => boolean;
}

interface RemoveEditorRole {
  username: string;
  isValid: () => boolean;
}

interface FormData {
  updateRole: UpdateRoleAction;
  removeEditorRole: RemoveEditorRole;
}

type PlatformParameterValuesRecord = Record<
  keyof PlatformParameterValues,
  string[] | number
>;

@Component({
  selector: 'oppia-blog-admin-page',
  templateUrl: './blog-admin-page.component.html',
  styleUrls: ['./blog-admin-page.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class BlogAdminPageComponent implements OnInit {
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  roleToActions!: RoleToActionsBackendResponse;
  formData!: FormData;
  UPDATABLE_ROLES = {};
  platformParameters: PlatformParameterBackendResponse = {};
  constructor(
    private alertsService: AlertsService,
    private backendApiService: BlogAdminBackendApiService,
    private blogAdminDataService: BlogAdminDataService,
    private adminTaskManagerService: AdminTaskManagerService,
    private windowRef: WindowRef
  ) {}

  ngOnInit(): void {
    this.refreshFormData();
    this.blogAdminDataService.getDataAsync().then(DataObject => {
      this.UPDATABLE_ROLES = DataObject.updatableRoles;
      this.roleToActions = DataObject.roleToActions;
    });
    this.reloadPlatformParameters();
  }

  refreshFormData(): void {
    this.formData = {
      updateRole: {
        newRole: null,
        username: '',
        isValid(): boolean {
          if (this.newRole === 'BLOG_POST_EDITOR') {
            return Boolean(this.username);
          } else if (this.newRole === 'BLOG_ADMIN') {
            return Boolean(this.username);
          }
          return false;
        },
      },
      removeEditorRole: {
        username: '',
        isValid(): boolean {
          if (this.username === '') {
            return false;
          }
          return true;
        },
      },
    };
  }

  submitUpdateRoleForm(formResponse: UpdateRoleAction): void {
    if (this.adminTaskManagerService.isTaskRunning()) {
      return;
    }
    this.alertsService.addInfoMessage('Updating User Role');
    this.adminTaskManagerService.startTask();
    this.backendApiService
      .updateUserRoleAsync(
        // Update role button will not be enabled if 'newRole' is 'null'.
        // hence whenever this method is called 'newRole' will exist and
        // we can safely typecast it to a 'string'.
        formResponse.newRole as string,
        formResponse.username
      )
      .then(
        () => {
          this.alertsService.addSuccessMessage(
            'Role of ' +
              formResponse.username +
              ' successfully updated to ' +
              formResponse.newRole,
            10000
          );
          this.refreshFormData();
        },
        errorResponse => {
          this.alertsService.addWarning(errorResponse);
        }
      );
    this.adminTaskManagerService.finishTask();
  }

  submitRemoveEditorRoleForm(formResponse: RemoveEditorRole): void {
    if (this.adminTaskManagerService.isTaskRunning()) {
      return;
    }
    this.alertsService.addInfoMessage('Processing query...');
    this.adminTaskManagerService.startTask();
    this.backendApiService.removeBlogEditorAsync(formResponse.username).then(
      () => {
        this.alertsService.addSuccessMessage('Success.', 10000);
        this.refreshFormData();
      },
      error => {
        this.alertsService.addWarning('Server error: ' + error.error.error);
      }
    );
    this.adminTaskManagerService.finishTask();
  }

  reloadPlatformParameters(): void {
    this.blogAdminDataService.getDataAsync().then(DataObject => {
      this.platformParameters = DataObject.platformParameters;
    });
  }

  getSchemaCallback(schema: Schema): () => Schema {
    return () => {
      return schema;
    };
  }

  savePlatformParameters(): void {
    if (this.adminTaskManagerService.isTaskRunning()) {
      return;
    }
    if (
      !this.windowRef.nativeWindow.confirm(
        'This action is irreversible. Are you sure?'
      )
    ) {
      return;
    }

    this.alertsService.addInfoMessage('Saving...');

    this.adminTaskManagerService.startTask();
    let newPlatformParameterValues = {} as PlatformParameterValuesRecord;
    for (let property in this.platformParameters) {
      const prop = property as keyof PlatformParameterValues;
      newPlatformParameterValues[prop] = this.platformParameters[prop].value;
    }

    this.backendApiService
      .savePlatformParametersAsync(
        newPlatformParameterValues as PlatformParameterValues
      )
      .then(
        () => {
          this.alertsService.addSuccessMessage(
            'Data saved successfully.',
            10000
          );
          this.adminTaskManagerService.finishTask();
        },
        errorResponse => {
          this.alertsService.addWarning('Server error: ' + errorResponse);
          this.adminTaskManagerService.finishTask();
        }
      );
  }
}
