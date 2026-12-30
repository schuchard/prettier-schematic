# 6.0.0 release review

Issue [#108](https://github.com/schuchard/prettier-schematic/issues/108) replaces the Angular 12 sandbox and the 5.1.0 toolchain. The new minimum Node versions, formatter defaults and hook setup require a major release. See [migration](../README.md#migrate-from-510) and the [release checklist](../CONTRIBUTING.md#prepare-a-release).

## Local release checks

The eight-file archive `schuchard-prettier-6.0.0.tgz` had SHA-256 `467a60fcc6601a0d60c4f69a01f6d4c77648c49c546387c19f06cf2382888dc3`. Both Angular CLI 21.2.34 and 22.3.2 passed the package tests and application builds on Node.js 22.23.2 and 24.24.0. All ten unit tests passed on each Node version. An offline npm publish dry run checked the package layout. It did not verify publishing credentials.

## Regression evidence

In a new Angular 21 app with Husky 9, the 5.1.0-style `husky.hooks.pre-commit` mapping and a lint-staged rule left Git without a hook path. Git committed the original one-line SCSS without a final newline. The new integration test checks the contents of the committed file before and after a clean install. It also verifies that opt-out leaves that file unformatted and that an unstaged file stays unchanged.

## Dependency review before publication

The review of the default branch at `3e18f51` found 257 open Dependabot alerts and no repository security advisories. Check GitHub again after the dependency graph refreshes. Do not dismiss alerts in bulk.

| Manifest reported by GitHub | Open | Action                                                                                                                                                                            |
| --------------------------- | ---: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| sandbox/yarn.lock           |  184 | Retire the Angular 12 dependency tree. Build temporary Angular 21 and 22 apps during tests.                                                                                       |
| sandbox/package.json        |   22 | Remove the pinned Angular 12 app. Recheck upstream Angular advisories on the tested versions.                                                                                     |
| yarn.lock                   |   46 | Replace the obsolete CLI, test and release dependencies with the npm lockfile.                                                                                                    |
| package-lock.json           |    5 | Git reported historical alerts for braces, fsevents, handlebars, lodash and micromatch. The base commit has no npm lockfile. None of these packages are in the new root lockfile. |

The new root lockfile and the Angular 22 test app returned zero npm audit findings. Angular 21 reported 18 affected development packages, five high and 13 moderate, both before and after installation. The affected package list and advisory IDs matched. The production-only Angular 21 audit returned zero findings. Track fixes in Angular CLI and build dependencies. Prefer Angular 22 for new apps. Do not override a workspace's Angular version.

## Dependency PR disposition

After the replacement lands on `master`, check each PR is still open and limited to the old dependency tree. Close superseded PRs with a link to the merged change and the applicable reason below.

- **Root** — #69, #71, #76, #77, #78, #84, #85, #100, #103. The old Yarn lockfile has been replaced. The new npm lockfile uses hosted-git-info 10.1.1 and no longer contains the other eight targeted packages.
- **Sandbox** — #75, #86, #87, #89, #90, #91, #93, #95, #96, #97, #98, #99, #101, #102, #104, #105, #106, #107. The checked-in Angular 12 app and its lockfile have been replaced by generated test apps. Those patches no longer apply.

The [decision on #51](../README.md#organizing-imports) keeps import removal outside the automatic formatting setup.
