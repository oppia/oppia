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
 * @fileoverview Regression tests for the custom webpack config.
 */

interface OutputConfig {
  scriptType?: string;
  publicPath?: string;
}

interface MinimizerOptions {
  exclude?: RegExp | RegExp[];
  warningsFilter?: (warning: string, file: string, source: string) => boolean;
}

interface WebpackConfig {
  output: OutputConfig;
  optimization?: {minimizer?: object[]};
}

// eslint-disable-next-line @typescript-eslint/no-var-requires
const configureWebpack = require('../../../../../webpack.config.js') as (
  config: WebpackConfig
) => WebpackConfig;

describe('custom webpack config', () => {
  it('should keep lazy-loaded chunks as classic scripts for CKEditor 4', () => {
    const config: WebpackConfig = {output: {publicPath: '/build/'}};

    const result = configureWebpack(config);

    expect(result.output.scriptType).toBe('text/javascript');
    expect(result.output.publicPath).toBe('/build/');
  });

  it('should exclude third_party styles from CssMinimizerPlugin', () => {
    class CssMinimizerPlugin {}
    const options: MinimizerOptions = {warningsFilter: () => true};
    const minimizer = Object.assign(new CssMinimizerPlugin(), {options});
    const config: WebpackConfig = {
      output: {},
      optimization: {minimizer: [minimizer]},
    };

    configureWebpack(config);

    const warningsFilter = minimizer.options.warningsFilter as (
      warning: string,
      file: string,
      source: string
    ) => boolean;
    expect(minimizer.options.exclude).toEqual(/(^|[\\/])third_party[\\/]/);
    expect(warningsFilter('warn', 'third_party/ckeditor/skin.css', '')).toBe(
      false
    );
    expect(warningsFilter('warn', 'assets/styles.css', '')).toBe(true);
  });
});
