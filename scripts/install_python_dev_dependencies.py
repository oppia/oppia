# coding: utf-8
#
# Copyright 2022 The Oppia Authors. All Rights Reserved.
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

"""Install Python development dependencies."""

from __future__ import annotations

import argparse
import difflib
import os
import shutil
import subprocess
import sys

from scripts import common

from typing import List, Optional

INSTALLATION_TOOL_VERSIONS = {
    'pip': '25.3',
    'pip-tools': '7.5.2',
    'setuptools': '80.9.0',
}
REQUIREMENTS_DEV_FILE_PATH = 'requirements_dev.in'
COMPILED_REQUIREMENTS_DEV_FILE_PATH = 'requirements_dev.txt'

_PARSER = argparse.ArgumentParser('Install Python development dependencies')
_PARSER.add_argument(
    '--assert_compiled',
    action='store_true',
    help='Assert that the dev requirements file is already compiled.',
)
_PARSER.add_argument(
    '--uninstall', action='store_true', help='Uninstall all dev requirements.'
)


def _is_running_in_virtualenv() -> bool:
    """Return whether the current Python process is in a virtual environment.

    Returns:
        bool. True if running inside a virtual environment, False otherwise.
    """
    # There are two signals that a virtual environment is active:
    # * When sys.prefix != sys.base_prefix
    # * When sys.real_prefix exists
    # If either is true, we are in a virtual environment. We also check that
    # sys.real_prefix is Truthy to make testing easier.
    return sys.prefix != sys.base_prefix or bool(
        hasattr(sys, 'real_prefix') and getattr(sys, 'real_prefix')
    )


def check_python_env_is_suitable() -> None:
    """Raise an error if we are not in a virtual environment or on CI.

    We want developers to use a virtual environment when developing locally so
    that our scripts don't change their global Python environments. On CI
    however, it's okay to change the global environment since the checks are
    running in an ephemeral virtual machine. Therefore, a "suitable" Python
    environment is one that either is on CI or is a virtual environment.
    """
    if 'GITHUB_ACTION' in os.environ:
        # The GITHUB_ACTION environment variable indicates we are running on
        # GitHub Actions according to
        # https://docs.github.com/en/actions/learn-github-actions/environment-variables.
        return
    if not _is_running_in_virtualenv():
        raise AssertionError(
            'Oppia must be developed within a virtual environment.'
        )


def get_uv_executable() -> str:
    """Return the path to the pinned uv executable, installing it if missing.

    On GitHub Actions CI, uv is expected to be pre-installed on PATH via
    astral-sh/setup-uv. Locally (or if uv is not on PATH in CI), it is
    installed into common.UV_PATH under oppia_tools so that it stays
    version-pinned and isolated from the project's virtual environment.

    Returns:
        str. Path to the uv executable.
    """
    if 'GITHUB_ACTION' in os.environ:
        ci_uv_path = shutil.which('uv')
        if ci_uv_path is not None:
            return ci_uv_path
    if not os.path.isfile(common.UV_BIN_PATH):
        os.makedirs(common.OPPIA_TOOLS_DIR, exist_ok=True)
        subprocess.run(
            [
                sys.executable,
                '-m',
                'pip',
                'install',
                '--target',
                common.UV_PATH,
                '--upgrade',
                f'uv=={common.UV_VERSION}',
            ],
            check=True,
            encoding='utf-8',
        )
    return common.UV_BIN_PATH


def install_installation_tools() -> None:
    """Install the minimal tooling needed to install dependencies."""
    for package, version in INSTALLATION_TOOL_VERSIONS.items():
        # We run pip as a subprocess because importing from the pip
        # module is not supported:
        # https://pip.pypa.io/en/stable/user_guide/#using-pip-from-your-program.
        proc_pip_install = subprocess.Popen(
            [sys.executable, '-m', 'pip', 'install', f'{package}=={version}'],
            stdout=subprocess.PIPE,
        )

        # We suppress the "Requirement already satisfied" warning since it
        # clutters the output.
        proc_filter_output = subprocess.Popen(
            ['grep', '-v', 'Requirement already satisfied'],
            stdin=proc_pip_install.stdout,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )

        if proc_pip_install.stdout is not None:
            proc_pip_install.stdout.close()

        out, err = proc_filter_output.communicate()
        if out:
            print(out.splitlines())
        if err:
            print('ERRORS: {0}'.format(str(err)))


def install_dev_dependencies() -> None:
    """Install dev dependencies from COMPILED_REQUIREMENTS_DEV_FILE_PATH."""
    uv_executable = get_uv_executable()
    # Use `uv pip install` instead of `uv pip sync` because `uv pip sync`
    # uninstalls packages not listed in requirements_dev.txt, including
    # pip-tools (still needed for pip-compile) and setuptools (needed by
    # scripts/build.py when running setup.py sdist).
    cmd = [
        uv_executable,
        'pip',
        'install',
        '--python',
        sys.executable,
        '--require-hashes',
        '--no-deps',
        '-r',
        COMPILED_REQUIREMENTS_DEV_FILE_PATH,
    ]
    if not _is_running_in_virtualenv():
        # On CI, Python runs outside a virtual environment, so uv requires
        # --system to modify the interpreter's site-packages.
        cmd.append('--system')
    subprocess.run(cmd, check=True, encoding='utf-8')


def uninstall_dev_dependencies() -> None:
    """Uninstall dev dependencies from COMPILED_REQUIREMENTS_DEV_FILE_PATH."""
    subprocess.run(
        ['pip', 'uninstall', '-r', COMPILED_REQUIREMENTS_DEV_FILE_PATH, '-y'],
        check=True,
        encoding='utf-8',
    )


def compile_pip_requirements(requirements_path: str, compiled_path: str) -> str:
    """Compile a requirements.txt file.

    Args:
        requirements_path: str. Path to the requirements.in file.
        compiled_path: str. Path to the requirements.txt file.

    Returns:
        str. The diff between the original and compiled requirements files, as
        a string containing newlines.
    """
    with open(compiled_path, 'r', encoding='utf-8') as f:
        old_compiled = list(f.readlines())
    # Warning: In some CI environments, running this command seems to add
    # --cert=None --client-cert=None --pip-args=None flags to the pip-compile
    # command referenced at the start of the compiled requirements file. It is
    # not clear why this happens, since these args are not explicitly being
    # passed here. We account for that later below when computing the diff.
    subprocess.run(
        [
            'pip-compile',
            '--no-emit-index-url',
            '--quiet',
            '--strip-extras',
            '--generate-hashes',
            requirements_path,
            '--output-file',
            compiled_path,
        ],
        check=True,
        encoding='utf-8',
    )
    with open(compiled_path, 'r', encoding='utf-8') as f:
        new_compiled = list(f.readlines())

    # The options to pip-compile sometimes differ on regeneration (e.g.
    # cert=None might be passed), so we skip the pip-compile line and those
    # above it when computing the diff.
    old_pip_compile_line_index = [
        i
        for i, value in enumerate(old_compiled)
        if value.startswith('#    pip-compile')
    ][0]
    new_pip_compile_line_index = [
        i
        for i, value in enumerate(new_compiled)
        if value.startswith('#    pip-compile')
    ][0]
    diff = list(
        difflib.unified_diff(
            old_compiled[old_pip_compile_line_index + 1 :],
            new_compiled[new_pip_compile_line_index + 1 :],
            lineterm='',
        )
    )
    print('Printing diff in %s:' % requirements_path)
    print('--------------------------')
    for line in diff:
        print(line)
    print('--------------------------')

    return '\n'.join(list(diff))


def main(cli_args: Optional[List[str]] = None) -> None:
    """Install all dev dependencies."""
    args = _PARSER.parse_args(cli_args)
    check_python_env_is_suitable()
    install_installation_tools()
    diff = compile_pip_requirements(
        REQUIREMENTS_DEV_FILE_PATH, COMPILED_REQUIREMENTS_DEV_FILE_PATH
    )
    if args.uninstall:
        uninstall_dev_dependencies()
    else:
        install_dev_dependencies()
        if args.assert_compiled and diff:
            raise RuntimeError(
                'The Python development requirements file '
                f'{COMPILED_REQUIREMENTS_DEV_FILE_PATH} was changed by the '
                'installation script. See diff:\n%s\n\n. Please commit the '
                'changes. You can get the changes again by running this '
                'command: python -m scripts.install_python_dev_dependencies'
                % diff
            )


# This code cannot be covered by tests since it only runs when this file
# is executed as a script.
if __name__ == '__main__':  # pragma: no cover
    main()
