# Contributing

Use npm and one of the Node.js versions in the [compatibility table](README.md#compatibility). Use a branch and keep changes to the schematic separate from changes to application formatting.

```sh
npm ci
npm test
npm run test:integration
```

The unit tests compile the schematic and check its file and dependency changes. The integration tests pack the project, generate Angular 21 and 22 apps, install the archive and invoke the local CLI. They test dry runs, hook opt-out, real SCSS commits, existing hooks and scripts, repeat runs, installation from a lockfile and application builds. They use temporary Git repositories inside `.work/` and need npm registry access. Run `npm run test:integration -- 21` to select one CLI. GitHub Actions runs both Angular versions on Node 22 and 24, plus Angular 22 on Node 26.

Include regression tests with bug fixes. For CLI issues, include the command, OS, Node, npm, Git and Angular versions and the smallest example that fails. Follow the [security policy](SECURITY.md) for private reports.

## Prepare a release

1. Check the version in the manifest and lockfile, update the changelog and document breaking changes in the README. Review open alerts and the [6.0.0 triage](docs/release-6.md).
2. From the approved commit, use a clean checkout. Run the following checks. Use the archive filename for the selected version.

```sh
npm ci
npm test
npm audit
npm audit --omit=dev
npm pack
tar -tzf schuchard-prettier-6.0.1.tgz
shasum -a 256 schuchard-prettier-6.0.1.tgz
ARCHIVE="$PWD/schuchard-prettier-6.0.1.tgz" npm run test:integration
npm publish ./schuchard-prettier-6.0.1.tgz --dry-run --ignore-scripts
```

3. Test the same archive on all supported Node lines. Check the archive contains only the license, README, changelog, package manifest, collection, schema and two compiled modules. If the digest changes, test again. Check the working tree and the GitHub Actions results.

## Publish manually

Only a maintainer with approval to publish should take these steps. CI has read access and does not publish.

1. Verify the npm account, scoped package ownership, public registry, release version availability and current dist-tags. Confirm the tested commit is on `master`.
2. Publish the verified archive with `npm publish ./schuchard-prettier-6.0.1.tgz --access public --tag next --ignore-scripts`. Compare the registry integrity value with the local pack output. Install the exact registry version in fresh Angular 21 and 22 apps and repeat the commit check in the README.
3. After both checks pass, promote with `npm dist-tag add @schuchard/prettier@6.0.1 latest`. Verify the tag. Tag the tested commit as `v6.0.1` and create the GitHub release with migration notes. Recheck dependency alerts and close superseded PRs with the reason in the triage notes. Confirm #73 and #108 against the published version.
4. If the checks fail, stop promotion. If necessary, restore the previously recorded `latest` tag, communicate the affected version and ship a corrected patch. A tag change does not update pinned installations.
