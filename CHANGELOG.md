# Changelog

## 6.0.1

Add Node 26 to the package engine range for Angular 22. This prevents npm from choosing 5.1.0 on Node 26 when installing without a version. The generated files and hook behavior are unchanged.

## 6.0.0

This major release targets Angular CLI 21 and 22 on Node 22.22.3+ within 22.x or 24.15.0+ within 24.x. Older Angular and Node versions are outside this support range. See the [migration steps](https://github.com/schuchard/prettier-schematic#migrate-from-510) before upgrading.

- Fix [#73](https://github.com/schuchard/prettier-schematic/issues/73). Activate Husky 9 after installation and on subsequent installs. Use lint-staged 17 to format staged files.
- Preserve user scripts, hooks, dependency versions, existing Prettier settings and editor preferences. Hook conflicts skip the entire hook setup. Use `--lint-staged=false` to opt out.
- Generate a JSON config with Prettier 3 defaults and an Angular HTML override when no config exists. Use `--bracket-same-line` in place of the old JSX option. Remove range flags, TSLint integration and the live registry lookup.
- Replace the Angular 12 sandbox and CircleCI with temporary Angular applications, real Git commits, npm archive tests and GitHub Actions. Replace the automatic publish script with a manual release process.
