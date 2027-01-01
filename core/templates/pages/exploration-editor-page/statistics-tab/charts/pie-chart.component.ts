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
 * @fileoverview Directive for pie chart visualization.
 */

import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import {Subscription} from 'rxjs';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {GoogleChartsLoaderService} from './google-charts-loader.service';

export type ChartLegendPosition =
  | 'bottom'
  | 'left'
  | 'in'
  | 'none'
  | 'right'
  | 'top';

@Component({
  selector: 'oppia-pie-chart',
  templateUrl: './pie-chart.component.html',
})
export class PieChartComponent
  implements OnInit, OnChanges, OnDestroy, AfterViewInit
{
  @ViewChild('pieChart') pieChart?: ElementRef;
  @Input() data!: (string | number)[][];
  @Input() options!: {
    chartAreaWidth: number;
    colors: string[];
    height: number;
    left: number;
    legendPosition: string;
    pieHole: number;
    pieSliceBorderColor: string;
    pieSliceTextStyleColor: string;
    title: string;
    width: number;
  };

  chart: google.visualization.PieChart | null = null;
  directiveSubscriptions = new Subscription();
  private isDestroyed = false;
  private resizeTimeoutId: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private googleChartsLoaderService: GoogleChartsLoaderService,
    private windowDimensionsService: WindowDimensionsService
  ) {}

  redrawChart(): void {
    if (!this.chart || typeof google === 'undefined' || !google.visualization) {
      return;
    }
    this.chart.draw(google.visualization.arrayToDataTable(this.data), {
      title: this.options.title,
      pieHole: this.options.pieHole,
      pieSliceTextStyle: {
        color: this.options.pieSliceTextStyleColor,
      },
      pieSliceBorderColor: this.options.pieSliceBorderColor,
      pieSliceText: 'none',
      chartArea: {
        left: this.options.left,
        width: this.options.chartAreaWidth,
      },
      colors: this.options.colors,
      height: this.options.height,
      legend: {
        position: (this.options.legendPosition ||
          'none') as ChartLegendPosition,
      },
      width: this.options.width,
    });
  }

  private async initializeChartAsync(): Promise<void> {
    try {
      await this.googleChartsLoaderService.loadCoreChartAsync();
    } catch {
      return;
    }

    if (
      this.isDestroyed ||
      this.chart ||
      !this.pieChart ||
      typeof google === 'undefined' ||
      !google.visualization
    ) {
      return;
    }

    this.chart = new google.visualization.PieChart(this.pieChart.nativeElement);
    this.redrawChart();
  }

  ngAfterViewInit(): void {
    this.initializeChartAsync();
  }

  ngOnChanges(): void {
    this.redrawChart();
  }

  ngOnInit(): void {
    this.directiveSubscriptions.add(
      this.windowDimensionsService.getResizeEvent().subscribe(() => {
        if (this.resizeTimeoutId !== null) {
          clearTimeout(this.resizeTimeoutId);
        }
        this.resizeTimeoutId = setTimeout(() => {
          this.resizeTimeoutId = null;
          this.redrawChart();
        });
      })
    );
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    this.chart = null;
    if (this.resizeTimeoutId !== null) {
      clearTimeout(this.resizeTimeoutId);
      this.resizeTimeoutId = null;
    }
    this.directiveSubscriptions.unsubscribe();
  }
}
