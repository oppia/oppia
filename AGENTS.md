# Working on Oppia

Oppia uses Python on Google App Engine and Angular with TypeScript. Target
`develop` for normal contributions. Never force-push to an open PR.

## Local setup

Run commands from the repository root in a checkout named `oppia`. Follow the
[installation guide](.github/README.md#installation) for prerequisites. Use
the exact Python version checked by `test_python_version` in
`scripts/install_third_party_libs.py`. Activate your virtual environment and
run these commands in order.

```sh
python -m scripts.install_python_dev_dependencies
python -m scripts.install_third_party_libs
```

The installer uses the root `package.json` and `yarn.lock`. Check
`scripts/common.py` for the tool versions and paths under `../oppia_tools/`.
Playwright and Lighthouse use a different Node version from the main frontend
toolchain.

## Follow the change through the code

- **Request handlers.** In `core/controllers/`, check the request schema and
  access control decorators. Test both allowed and denied requests. Delegate
  business logic to `core/domain/`. The import rules in `.pylintrc` keep
  controllers independent of `core/storage/` and `core/platform/`.
- **Persistence.** Keep model definitions in `core/storage/`. For repeated
  Datastore operations, use `get_multi` or `put_multi` when the behavior is
  equivalent. Preserve input order and handle missing entities. Check new
  queries against `index.yaml` and verify that existing entities still load.
  For stored user data, check export in `core/domain/takeout_service.py` and
  deletion in `core/domain/wipeout_service.py`.
- **Angular.** Look in `core/templates/` for components, templates and services.
  Import `HttpClient` only in `*backend-api.service.ts` files. When an API
  changes, compare the handler response with the service and its callers.
  Check loading, empty, error and retry states.
- **Shared data.** Python reads `assets/constants.ts` through `core/constants.py`.
  Keep the constants parseable and check consumers in both languages. Look in
  `assets/i18n/` for translations. For interactions in `extensions/`, verify
  that both the editor and player can use previously saved content.

## Code and tests

- Keep Python type hints and public docstrings consistent with the code. Limit
  Pylint suppressions to the affected lines and explain why they are needed.
- Use specific TypeScript types. Do not introduce `any` or `unknown`. Follow
  `.eslintrc` and the custom rules under `scripts/linters/custom_eslint_checks/`.
- Explain non-obvious decisions in comments. Start sentences with a capital
  letter and end them with a period.
- Add tests for new behavior. For a bug fix, reproduce the failure and assert
  the corrected result. Maintain 100% line and branch coverage for changed
  code. Unit tests usually sit beside the source as `*_test.py` or `*.spec.ts`.
  Shared test helpers and acceptance tests live under `core/tests/`.

## Choose checks for the change

Use the examples below with the affected files or suite. Confirm the runner
actually selected the intended tests.

- **Python.** Pass a dotted module to `--test_targets` or a directory to
  `--test_path`. Run `python -m scripts.run_mypy_checks` for type checks.

  ```sh
  python -m scripts.run_backend_tests --test_targets=core.controllers.classroom_test
  python -m scripts.run_backend_tests --test_path=core/controllers
  ```

- **Angular.** Pass comma-separated spec paths to `--specs_to_run`. CI runs
  both the standard and strict TypeScript checks.

  ```sh
  python -m scripts.run_frontend_tests --specs_to_run=core/templates/services/alerts.service.spec.ts --check_coverage
  python -m scripts.run_typescript_checks
  python -m scripts.run_typescript_checks --strict_checks
  ```

- **Acceptance tests.** Use the suite's `name` from
  `core/tests/ci-test-suite-configs/acceptance.json`. The runner selects
  Puppeteer or Playwright from that entry.

  ```sh
  python -m scripts.run_acceptance_tests --suite=logged-out-user/view-blog-posts --headless
  ```

- **Lint and formatting.** Pass space-separated paths to `--files` or a directory
  to `--path`. Look in `scripts/linters/` for the rule behind a diagnostic.

  ```sh
  python -m scripts.linters.run_lint_checks --files core/controllers/classroom.py core/controllers/classroom_test.py
  npx prettier --check AGENTS.md
  ```

## GitHub Actions

Every YAML file in `.github/workflows/` must declare `permissions: read-all` at
the top level. Set narrower permissions on individual jobs where possible.
Grant write access only to jobs that need it. Keep untrusted PR code away from
secrets and write tokens. For required checks, verify the event and commit
being tested, including contributions from forks.

Run the module containing `test_workflow_permissions_set_to_read_all` after
changing a workflow.

```sh
python -m scripts.run_backend_tests --test_targets=scripts.common_test
```

## Pull request review

- Check [CODEOWNERS](.github/CODEOWNERS) for reviewers and the
  [PR template](.github/PULL_REQUEST_TEMPLATE.md) for evidence. For UI changes,
  compare the same steps before and after, including slow networks, mobile
  layouts and Arabic right-to-left text where applicable.
- For production changes covered by the template, link the testing or job
  request document. Leave backup server and release safety sign-off to a
  server admin.
- Report which checks ran, what passed or failed and what remains unverified.
  When reviewing, describe the triggering input, the observed or expected
  effect and the test that would confirm it. Label assumptions explicitly.
