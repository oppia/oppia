# Copyright 2019 The Oppia Authors. All Rights Reserved.
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#      http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS-IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""File for compiling and checking typescript."""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys

from scripts import common

import yaml
from typing import List, Optional, Sequence

_PARSER = argparse.ArgumentParser(
    description="""
Run the script from the oppia root folder:
    python -m scripts.run_typescript_checks
Note that the root folder MUST be named 'oppia'.
"""
)

_PARSER.add_argument(
    '--strict_checks',
    help='optional; if specified, compiles typescript using strict config.',
    action='store_true',
)

COMPILED_JS_DIR = os.path.join('local_compiled_js_for_test', '')
TSCONFIG_FILEPATH = 'tsconfig.json'
STRICT_TSCONFIG_FILEPATH = 'tsconfig-strict.json'
TEMP_STRICT_TSCONFIG_FILEPATH = 'temp-tsconfig-strict.json'
TEMPLATE_STRICT_TSCONFIG_FILEPATH = 'tsconfig-template-strict.json'
TEMP_TEMPLATE_STRICT_TSCONFIG_FILEPATH = 'temp-tsconfig-template-strict.json'
TYPE_TESTS_TSCONFIG_FILEPATH = os.path.join('typings', 'tests', 'tsconfig.json')
PREFIXES = ('core', 'extensions', 'typings')
TEMPLATE_ERROR_FILEPATH_REGEX = re.compile(
    r'((?:core/templates|extensions)/[^\n:]+\.ts)'
)


def validate_compiled_js_dir() -> None:
    """Validates that compiled JS dir matches out dir in tsconfig."""
    with open(TSCONFIG_FILEPATH, 'r', encoding='utf-8') as f:
        config_data = json.load(f)
        out_dir = os.path.join(config_data['compilerOptions']['outDir'], '')
    if out_dir != COMPILED_JS_DIR:
        raise Exception(
            'COMPILED_JS_DIR: %s does not match the output directory '
            'in %s: %s' % (COMPILED_JS_DIR, TSCONFIG_FILEPATH, out_dir)
        )


# TODO(#28561): Remove this temp strict-tsconfig recompile once a full strict
# compile passes. It is still needed because tsconfig-strict.json has no
# "types" field, so @types/jest clashes with @types/jasmine in a full compile.
def compile_temp_strict_tsconfig(
    config_path: str, error_messages: List[str]
) -> None:
    """Compiles temporary strict TS config with files that have errors.

    Args:
        config_path: str. The config that should be used to run the typescript
            checks.
        error_messages: List[str]. A list of error messages produced by
            compiling the strict typescript config.
    """
    # Generate file names from the error messages.
    errors = [x.strip() for x in error_messages]
    # Remove the empty lines and error explanation lines.
    errors = [x for x in errors if x.startswith(PREFIXES)]
    # Remove error explanation lines.
    errors = [x.split('(', 1)[0] for x in errors]
    # Remove the duplicate occurrences of the file names.
    files_with_errors = sorted(set(errors))

    # Add "typings" folder to get global imports while compiling.
    files_with_errors.append('typings')

    # Update "include" field of temp-tsconfig-strict.json with files that
    # have errors.
    with open(STRICT_TSCONFIG_FILEPATH, 'r', encoding='utf-8') as f:
        strict_ts_config = yaml.safe_load(f)
        strict_ts_config['include'] = files_with_errors

    with open(TEMP_STRICT_TSCONFIG_FILEPATH, 'w', encoding='utf-8') as f:
        json.dump(strict_ts_config, f, indent=2, sort_keys=True)
        f.write('\n')

    # Compile temp-tsconfig-strict.json with files that have errors.
    os.environ['PATH'] = '%s/bin:' % common.NODE_PATH + os.environ['PATH']
    validate_compiled_js_dir()

    if os.path.exists(COMPILED_JS_DIR):
        shutil.rmtree(COMPILED_JS_DIR)

    cmd = ['./node_modules/typescript/bin/tsc', '--project', config_path]
    process = subprocess.Popen(cmd, stdout=subprocess.PIPE, encoding='utf-8')

    # The value of `process.stdout` should not be None since we passed
    # the `stdout=subprocess.PIPE` argument to `Popen`.
    assert process.stdout is not None
    error_messages = list(iter(process.stdout.readline, ''))

    # Remove temporary strict TS config.
    if os.path.exists(TEMP_STRICT_TSCONFIG_FILEPATH):
        os.remove(TEMP_STRICT_TSCONFIG_FILEPATH)

    if error_messages:
        print('\n%s' % '\n'.join(error_messages))
        print(
            '%s Errors found during compilation.\n'
            % (len([x for x in error_messages if x.startswith(PREFIXES)]))
        )
        sys.exit(1)
    else:
        print('Compilation successful!')


def run_ngcc() -> None:
    """Processes Angular dependencies for Ivy compilation."""
    print('Processing Angular packages with ngcc...')
    cmd = [
        './node_modules/.bin/ngcc',
        '--properties',
        'es2015',
        'browser',
        'module',
        'main',
        '--first-only',
        '--create-ivy-entry-points',
    ]
    process = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        encoding='utf-8',
    )

    assert process.stdout is not None
    output_lines = list(iter(process.stdout.readline, ''))
    if process.wait() != 0:
        print('\n%s' % '\n'.join(output_lines))
        sys.exit(1)


def compile_temp_strict_template_tsconfig(
    config_path: str, error_messages: List[str]
) -> None:
    """Compiles a strict Angular-template config for files with template
    errors.

    Args:
        config_path: str. The config that should be used to run the template
            strict checks.
        error_messages: List[str]. A list of error messages produced by
            compiling the full strict template config.
    """
    errors = [x.strip() for x in error_messages]
    files_not_template_strict = sorted(
        set(TEMPLATE_ERROR_FILEPATH_REGEX.findall('\n'.join(errors)))
    )
    files_not_template_strict.append('typings')

    with open(TEMPLATE_STRICT_TSCONFIG_FILEPATH, 'r', encoding='utf-8') as f:
        strict_ts_config = yaml.safe_load(f)
        strict_ts_config['include'] = files_not_template_strict

    with open(
        TEMP_TEMPLATE_STRICT_TSCONFIG_FILEPATH, 'w', encoding='utf-8'
    ) as f:
        json.dump(strict_ts_config, f, indent=2, sort_keys=True)
        f.write('\n')

    os.environ['PATH'] = '%s/bin:' % common.NODE_PATH + os.environ['PATH']
    validate_compiled_js_dir()

    if os.path.exists(COMPILED_JS_DIR):
        shutil.rmtree(COMPILED_JS_DIR)

    cmd = ['./node_modules/.bin/ngc', '--project', config_path]
    process = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        encoding='utf-8',
    )

    assert process.stdout is not None
    temp_error_messages = list(iter(process.stdout.readline, ''))

    if os.path.exists(TEMP_TEMPLATE_STRICT_TSCONFIG_FILEPATH):
        os.remove(TEMP_TEMPLATE_STRICT_TSCONFIG_FILEPATH)

    if temp_error_messages:
        print('\n%s' % '\n'.join(temp_error_messages))
        print(
            '%s Files with errors found during Angular template '
            'compilation.\n'
            % len(
                set(
                    TEMPLATE_ERROR_FILEPATH_REGEX.findall(
                        '\n'.join(temp_error_messages)
                    )
                )
            )
        )
        sys.exit(1)
    else:
        print('Angular template compilation successful!')


def compile_and_check_typescript(config_path: str) -> None:
    """Compiles typescript files and checks the compilation errors.

    Args:
        config_path: str. The config that should be used to run the typescript
            checks.
    """
    # We need to create an empty hashes.json file for the build so that
    # we don't get the error "assets/hashes.json file doesn't exist".
    common.write_hashes_json_file({})
    # Set strict TS config include property to ["core", "extensions", "typings"]
    # This make sure to restore include property to its original value after the
    # checks get aborted mid-way.
    with open(STRICT_TSCONFIG_FILEPATH, 'r', encoding='utf-8') as f:
        strict_ts_config = yaml.safe_load(f)
        strict_ts_config['include'] = PREFIXES

    with open(STRICT_TSCONFIG_FILEPATH, 'w', encoding='utf-8') as f:
        json.dump(strict_ts_config, f, indent=2, sort_keys=True)
        f.write('\n')

    os.environ['PATH'] = '%s/bin:' % common.NODE_PATH + os.environ['PATH']
    validate_compiled_js_dir()

    if os.path.exists(COMPILED_JS_DIR):
        shutil.rmtree(COMPILED_JS_DIR)

    print('Compiling and testing typescript...')
    cmd = ['./node_modules/typescript/bin/tsc', '--project', config_path]
    process = subprocess.Popen(cmd, stdout=subprocess.PIPE, encoding='utf-8')

    # The value of `process.stdout` should not be None since we passed
    # the `stdout=subprocess.PIPE` argument to `Popen`.
    assert process.stdout is not None
    error_messages = list(iter(process.stdout.readline, ''))

    if config_path == STRICT_TSCONFIG_FILEPATH:
        compile_temp_strict_tsconfig(
            TEMP_STRICT_TSCONFIG_FILEPATH, error_messages
        )
    else:
        if error_messages:
            print('Errors found during compilation\n')
            print('\n'.join(error_messages))
            sys.exit(1)
        else:
            print('Compilation successful!')


def compile_and_check_angular_templates(config_path: str) -> None:
    """Compiles Angular templates with strict template type checks enabled.

    Args:
        config_path: str. The config that should be used to run the template
            strict checks.
    """
    common.write_hashes_json_file({})

    os.environ['PATH'] = '%s/bin:' % common.NODE_PATH + os.environ['PATH']
    validate_compiled_js_dir()

    if os.path.exists(COMPILED_JS_DIR):
        shutil.rmtree(COMPILED_JS_DIR)

    run_ngcc()

    print('Compiling and testing Angular templates...')
    cmd = ['./node_modules/.bin/ngc', '--project', config_path]
    process = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        encoding='utf-8',
    )

    assert process.stdout is not None
    error_messages = list(iter(process.stdout.readline, ''))

    compile_temp_strict_template_tsconfig(
        TEMP_TEMPLATE_STRICT_TSCONFIG_FILEPATH, error_messages
    )


def run_typescript_type_tests() -> None:
    """Runs the TypeScript type tests in typings/tests."""
    print('Running TypeScript type tests.')

    # Use the TypeScript compiler to check types in the test directory.
    cmd = [
        './node_modules/.bin/tsc',
        '--project',
        TYPE_TESTS_TSCONFIG_FILEPATH,
    ]
    task = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    # The value of `process.stdout` should not be None since we passed
    # the `stdout=subprocess.PIPE` argument to `Popen`.
    assert task.stdout is not None
    assert task.stderr is not None
    # Reads and prints realtime output from the subprocess until it terminates.
    stdout_output = task.stdout.read()
    stderr_output = task.stderr.read()
    task.wait()

    print(stdout_output.decode('utf-8'), end='')
    print(stderr_output.decode('utf-8'), end='')

    if task.returncode != 0:
        sys.exit(1)

    print('Done!')


def main(args: Optional[Sequence[str]] = None) -> None:
    """Run the typescript checks."""
    parsed_args = _PARSER.parse_args(args=args)

    # Run the type tests first (they're fast, around ~3 seconds).
    run_typescript_type_tests()

    # Then run the main TypeScript compilation checks.
    if parsed_args.strict_checks:
        compile_and_check_typescript(STRICT_TSCONFIG_FILEPATH)
        compile_and_check_angular_templates(TEMPLATE_STRICT_TSCONFIG_FILEPATH)
    else:
        compile_and_check_typescript(TSCONFIG_FILEPATH)


# The 'no coverage' pragma is used as this line is un-testable. This is because
# it will only be called when run_typescript_checks.py is used as a script.
if __name__ == '__main__':  # pragma: no cover
    main()
