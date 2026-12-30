import { Rule, SchematicsException, Tree } from '@angular-devkit/schematics';
import { NodePackageInstallTask, RunSchematicTask } from '@angular-devkit/schematics/tasks';
import { applyEdits, modify } from 'jsonc-parser';
import { existsSync, readFileSync } from 'node:fs';
import { conflict, install } from './install.cjs';

interface Options {
  lintStaged: boolean;
  formatAllAngularFiles: boolean;
  [key: string]: string | number | boolean;
}

type Manifest = {
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};

function declared(pkg: Manifest, name: string) {
  return [
    pkg.dependencies,
    pkg.devDependencies,
    pkg.peerDependencies,
    pkg.optionalDependencies,
  ].some((section) => Object.hasOwn(section ?? {}, name));
}

function hookConflict(tree: Tree, pkg: Manifest) {
  if (
    ['prepare', 'preprepare', 'postprepare'].some((key) => Object.hasOwn(pkg.scripts ?? {}, key))
  ) {
    return 'A prepare script already exists.';
  }
  if (
    ['husky', 'lint-staged'].some((name) => declared(pkg, name) || Object.hasOwn(pkg, name)) ||
    tree.root.subdirs.some((name) => name === '.husky' || name === '.githooks') ||
    tree.root.subfiles.some((name) =>
      /^(\.husky(rc)?|\.lintstagedrc|lint-staged\.config)(\.|$)/.test(name)
    )
  ) {
    return 'Found existing hook or lint-staged configuration.';
  }
  if (!existsSync('angular.json') && !existsSync('.angular.json')) {
    return 'Run from the Angular workspace root to install Git hooks.';
  }
  return conflict(process.cwd());
}

export default function add(options: Options): Rule {
  return (tree, context) => {
    const { lintStaged, formatAllAngularFiles, ...settings } = options;
    const original = tree.readText('package.json');
    const pkg: Manifest = JSON.parse(original);
    const indent = original.match(/^([ \t]+)"/m)?.[1] ?? '  ';
    let content = original;
    function insert(path: string[], value: unknown) {
      content = applyEdits(
        content,
        modify(content, path, value, {
          formattingOptions: {
            insertSpaces: !indent.includes('\t'),
            tabSize: indent.length,
            eol: original.includes('\r\n') ? '\r\n' : '\n',
          },
        })
      );
    }

    const hasConfig =
      Object.hasOwn(pkg, 'prettier') ||
      tree.root.subfiles.some((name) => /^(\.prettierrc|prettier\.config)(\.|$)/.test(name));
    if (!hasConfig) {
      const overrides = [{ files: '*.html', options: { parser: 'angular' } }];
      tree.create('.prettierrc.json', JSON.stringify({ ...settings, overrides }, null, 2) + '\n');
    } else {
      context.logger.info('Keeping existing Prettier settings.');
    }
    if (!tree.exists('.prettierignore')) {
      tree.create(
        '.prettierignore',
        'dist/\n.angular/\ncoverage/\npackage-lock.json\npnpm-lock.yaml\nyarn.lock\n'
      );
    }

    const pattern = formatAllAngularFiles
      ? '*.{js,json,css,scss,less,md,ts,tsx,html}'
      : '*.{ts,tsx}';
    if (!Object.hasOwn(pkg.scripts ?? {}, 'prettier')) {
      insert(['scripts', 'prettier'], `prettier --write "**/${pattern}"`);
    }

    const needsPrettier = !declared(pkg, 'prettier');
    if (needsPrettier) insert(['devDependencies', 'prettier'], '^3.10.3');

    const reason = lintStaged && hookConflict(tree, pkg);
    if (reason) context.logger.warn(`Skipping staged formatting. ${reason}`);
    const setup = lintStaged && !reason;
    if (setup) {
      insert(['devDependencies', 'husky'], '^9.1.7');
      insert(['devDependencies', 'lint-staged'], '^17.7.1');
      insert(['scripts', 'prepare'], 'node .husky/install.cjs');
      insert(['lint-staged'], { [pattern]: 'prettier --write' });
      tree.create('.husky/pre-commit', 'lint-staged\n');
      tree.create('.husky/install.cjs', readFileSync(require.resolve('./install.cjs')));
    }

    if (content !== original) tree.overwrite('package.json', content);
    if (needsPrettier || setup) {
      const task = context.addTask(new NodePackageInstallTask());
      // The CLI skips lifecycle scripts. Run only our installer after packages are available.
      if (setup) context.addTask(new RunSchematicTask('init-hooks', {}), [task]);
    }
  };
}

export function initHooks(): Rule {
  return (tree) => {
    if (!tree.exists('.husky/install.cjs'))
      throw new SchematicsException('Missing Husky installer.');
    install(process.cwd());
  };
}
