# CI · Checks on GitHub Actions

Housekeeping, outside the numbered deliveries. Decided with the author on 2026-12-08.

**Goal:** every push to `main` and every pull request shows, on GitHub, whether tests, typecheck and build pass, without anyone running them by hand.

## Problem Statement

The repository is public and part of a job application. A reviewer opening it today can't tell whether the code works without cloning it, installing two sets of dependencies and running three commands. The rule "`npm test` and `npm run typecheck` must pass before a delivery is done" depends on the author remembering to run them. A change that breaks the build, or works only on a newer Node than the README promises, would go unnoticed.

## Solution

A GitHub Actions workflow runs the project's own checks on every push to `main` and on every pull request: install, tests, typecheck, build. A badge at the top of the README shows the latest result on `main`, so a reviewer sees it at a glance. A failing check fails the run, and the pull request shows it.

## User Stories

1. As a reviewer of the application, I want a status badge at the top of the README, so that I know the project builds and passes its tests without cloning it.
2. As a reviewer, I want the badge to link to the workflow runs, so that I can see what is checked and how long it takes.
3. As a reviewer, I want the workflow to run the same commands the README documents, so that CI proves the instructions work.
4. As the author, I want every pull request checked automatically, so that I see a failure before merging.
5. As the author, I want every push to `main` checked, so that the badge reflects what is actually on `main`.
6. As the author, I want a failing test to fail the run, so that a red badge or check means something.
7. As the author, I want a type error, in the pipeline or in the web page, to fail the run, so that the typecheck rule is enforced and not just remembered.
8. As the author, I want a broken web build to fail the run, so that the page can't silently stop building.
9. As the author, I want CI to use the minimum Node version the README promises (22.18), so that I don't depend on a newer Node by accident.
10. As the author, I want installs to use the committed lockfiles, so that CI tests exactly the versions I tested.
11. As the author, I want dependency installs cached, so that a run finishes in a couple of minutes.
12. As the author, I want a new push to a pull request to cancel the run still going for the previous push, so that I don't wait on results nobody needs.
13. As the author, I want the workflow to have read-only access to the repository, so that a compromised step can't push or change anything.
14. As the author, I want CI to never call GGG's API, so that the ground rules hold and runs don't depend on the endpoint being up.
15. As the author, I want CI to work without the gitignored `data/` folder, so that it runs on a fresh checkout.
16. As a reviewer, I want each check to show as its own named step, so that I can see which one failed.

## Implementation Decisions

- **One workflow, one job,** on Ubuntu, triggered by `push` to `main` and by `pull_request`. No matrix: Node 22.18 only, the `engines` minimum. Node 26 was judged not worth the extra time.
- **Steps, each named:** check out, set up Node 22.18 with the npm cache keyed on both lockfiles, install, test, typecheck, build.
- **Install with `npm ci`** at the root and in the web app, so the lockfiles are respected and a lockfile out of sync with its `package.json` fails the run. `npm run setup` stays the local command; CI does not use it because it calls `npm install`.
- **Test, typecheck and build** use the existing `npm test`, `npm run typecheck` and `npm run build` scripts unchanged. No script is added just for CI.
- **Build without data.** The web build copies the published prices only when they exist. In CI they don't, so the build checks that the page compiles and bundles. It does not produce a deployable site. Deployment belongs to spec 07.
- **Permissions:** `contents: read` only. No secrets.
- **Concurrency:** one run per branch or pull request, so a newer push cancels the older run.
- **Actions** are pinned to a major version (checkout, setup-node). No third-party actions.
- **Badge:** the workflow's status badge for `main` goes at the top of the README, under the title, linking to the workflow's runs. The README's "Run" section is unchanged.
- **Data flow and module rules** are not touched. This adds no code under `src/` or `web/`.

## Testing Decisions

- The workflow is the test. It is verified by what GitHub shows, not by new test code in the repository.
- **Green:** after the workflow reaches `main`, its first run on `main` passes, and the README badge shows "passing".
- **Red:** a throwaway pull request with a deliberately failing test shows a failed run on the test step, and the pull request shows a failing check. The pull request is then closed without merging and its branch deleted.
- Before pushing, the same commands run locally on a clean install (`npm ci` in both places, then test, typecheck, build) to catch surprises.
- Prior art: none in this repository. This is its first workflow.

## Out of Scope

- Deploying the page or running `sync`/`price` on a schedule: spec 07.
- Lint or formatting checks: the project has no linter configured.
- Branch protection rules that block merging on a red check: a repository setting, for the author to turn on if wanted.
- Testing on more than one Node version or operating system.
- Dependency update bots.

## Further Notes

- Done after `main` holds specs 01–05 (pushed), so the first run checks the whole first version.
- When this is done, `docs/progress.md` records the links to the green run on `main` and to the red run on the throwaway pull request.
