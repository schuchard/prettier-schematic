# Angular Prettier schematic

Add a manual Prettier command and an optional Git pre-commit hook to an Angular workspace.

[![npm](https://img.shields.io/npm/v/@schuchard/prettier.svg)](https://www.npmjs.com/package/@schuchard/prettier)
[![npm downloads](https://img.shields.io/npm/dm/@schuchard/prettier?label=downloads%2Fmonth)](https://www.npmjs.com/package/@schuchard/prettier)

## Ecosystem adoption

The [GitHub dependency graph](https://github.com/schuchard/prettier-schematic/network/dependents) lists **367 dependent repositories** and **6 dependent packages** for `@schuchard/prettier` (snapshot: December 29, 2026).

The npm download badge above updates automatically. Downloads are package requests, not unique users.

## Compatibility

| Schematic | Angular and CLI | Node.js                              | Package manager tested |
| --------- | --------------- | ------------------------------------ | ---------------------- |
| 6.x       | 21.x            | 22.22.3+ in 22.x or 24.15.0+ in 24.x | npm                    |
| 6.x       | 22.x            | 22.22.3+ in 22.x or 24.15.0+ in 24.x | npm                    |
| 6.0.1+    | 22.x            | 26.x                                 | npm                    |

For Node 26, use Angular 22 and schematic 6.0.1 or later. [Angular 21 does not list Node 26 as supported](https://angular.dev/reference/versions). Use the TypeScript version your Angular CLI requires. For Angular 20 or earlier, upgrade Angular first. If you must keep an existing 5.1.0 installation, pin it and review your hooks manually. That version is unsupported and has a [known Husky issue](https://github.com/schuchard/prettier-schematic/issues/73).

## Install

Run from the Angular workspace root. For automatic hooks, this must also be the root of a regular Git checkout. Review the changes before you commit.

```sh
ng add @schuchard/prettier@6
```

To skip hooks and their dependencies, use this command instead.

```sh
ng add @schuchard/prettier@6 --lint-staged=false
```

To run the schematic again after installation, use `ng generate @schuchard/prettier:add`. Use `--dry-run` to preview the changes. An opt-out leaves existing hooks in place.

## What changes

- Adds Prettier 3 as a development dependency if no dependency section declares Prettier. Keeps your existing version, even if it is older.
- Keeps root Prettier files, the `prettier` field in `package.json`, `.prettierignore`, `.editorconfig` and TSLint settings. If needed, creates `.prettierrc.json` with an Angular HTML override and a separate ignore file for build output and lockfiles.
- Adds `npm run prettier` if that script is free. It writes JS, JSON, CSS, SCSS, Less, Markdown, TS, TSX and HTML files. Installation does not reformat application files.
- With hooks enabled, adds Husky 9, lint-staged 17, a `lint-staged` mapping, a guarded `prepare` script, `.husky/install.cjs` and `.husky/pre-commit`. Commit both files and the updated manifest and lockfile. Keep the generated `.husky/_` directory local.
- Skips the whole hook setup if it finds a prepare script, Husky or lint-staged dependency or configuration, existing Git hooks, or a custom hook path. It also skips automatic setup in linked worktrees and nested workspaces. The CLI reports the reason. To use an existing hook, integrate the formatter into your team's hook and lint-staged rules manually.

The installer uses the local Husky package. After a normal `npm ci`, it restores the hook in a new clone. If install scripts are disabled, run `npm run prepare` after reviewing the generated script. Set `HUSKY=0` to skip activation in CI. To check activation, run `git config --get core.hooksPath`. A generated setup uses `.husky/_`.

## Options

Use `--format-all-angular-files=false` for TS and TSX only. This affects newly generated scripts and mappings. It does not replace existing ones.

Formatter flags only apply when creating a config. Angular CLI projects often include a config already. Edit that file to change its rules. Without explicit flags, Prettier uses its defaults and applicable EditorConfig settings.

```sh
ng generate @schuchard/prettier:add --print-width=100 --tab-width=2 --single-quote --trailing-comma=es5
```

See the [option schema](src/prettier/schema.json) for other flags.

### Organizing imports

[Issue #51](https://github.com/schuchard/prettier-schematic/issues/51) stays opt-in outside the schematic. The [organize-imports plugin](https://github.com/simonhaenisch/prettier-plugin-organize-imports) can remove unused imports. Prettier 3 requires explicit plugin registration. If your team wants this behavior, install the plugin and add its name to your existing `plugins` list. Set `organizeImportsSkipDestructiveCodeActions` to `true` to keep unused imports. Check for conflicts with ESLint first.

## Migrate from 5.1.0

1. Upgrade Angular and Node.js to a supported pair. Start with a clean Git status. Save the current hook commands, Prettier options and dependency versions.
2. Review Prettier 3 changes, especially trailing commas and plugin loading. Upgrade existing formatter dependencies yourself. Replace `jsxBracketSameLine` with `bracketSameLine`. The schematic no longer sets range options or installs `tslint-config-prettier`.
3. If you use Husky 4, review the [Husky migration guide](https://typicode.github.io/husky/migrate-from-v4.html). Move each command to its corresponding hook file. A legacy `husky.hooks` field cannot activate Husky 9. To let the schematic create a fresh setup, first retire **only** the old generated hook dependencies and settings after you account for all custom commands. Otherwise keep your hook setup and use `--lint-staged=false`.
4. Run `npm install -D @schuchard/prettier@6`, then `ng generate @schuchard/prettier:add` with your chosen flags. Review the diff. Existing scripts and the old config stay in place.
5. Test on a branch. Stage an unformatted SCSS file and commit it. Inspect the committed file with `git show HEAD:path/to/file.scss`. Expect formatted CSS and a final newline when staged formatting is enabled. Test a clean install before rolling out to the team.

See [changes](CHANGELOG.md), [contributor and release instructions](CONTRIBUTING.md) and [security reporting](SECURITY.md).
