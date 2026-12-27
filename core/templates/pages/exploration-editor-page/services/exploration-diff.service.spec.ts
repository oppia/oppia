// Copyright 2021 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the 'License');
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an 'AS-IS' BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import {State} from 'domain/state/state.model';
import {
  ExplorationDiffService,
  ExplorationGraphChangeList,
} from './exploration-diff.service';
import {ExplorationChange} from 'domain/exploration/exploration-draft.model';

/**
 * @fileoverview Unit tests for the Exploration Diff Service.
 */

describe('Exploration Diff Service', () => {
  let explorationDiffService: ExplorationDiffService;
  let explorationGraphChangeList: ExplorationGraphChangeList[];

  beforeEach(() => {
    explorationDiffService = new ExplorationDiffService();
  });

  for (const direction of ['forwards', 'backwards']) {
    it('should ignore a legacy translation when comparing ' + direction, () => {
      const states = {
        Introduction: State.createDefaultState(
          'Introduction',
          'content_0',
          'default_outcome_1'
        ),
      };
      const unchangedGraph = explorationDiffService.getDiffGraphData(
        states,
        states,
        []
      );

      expect(
        explorationDiffService.getDiffGraphData(states, states, [
          {
            changeList: [
              {
                cmd: 'add_translation',
                state_name: 'Introduction',
                content_id: 'content_0',
                language_code: 'es',
                content_html: '<p>Welcome</p>',
                translation_html: '<p>Bienvenido</p>',
              },
            ],
            directionForwards: direction === 'forwards',
          },
        ])
      ).toEqual(unchangedGraph);
    });
  }

  it(
    'should throw error if try to access graph ' +
      'diff data with invalid command',
    () => {
      let newState = State.createDefaultState(
        'newState',
        'content_0',
        'default_outcome_1'
      );
      let oldState = State.createDefaultState(
        'oldState',
        'content_0',
        'default_outcome_1'
      );
      explorationGraphChangeList = [
        {
          changeList: [
            {
              cmd: 'invalidCommand',
              state_name: 'newState',
            } as unknown as ExplorationChange,
          ],
          directionForwards: true,
        },
      ];

      expect(() => {
        explorationDiffService.getDiffGraphData(
          {newState: newState},
          {oldState: oldState},
          explorationGraphChangeList
        );
      }).toThrowError('Invalid change command: invalidCommand');
    }
  );
});
