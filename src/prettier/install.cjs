// Shared by the schematic and the generated .husky/install.cjs on future installs.
const { spawnSync } = require('node:child_process');
const { existsSync, lstatSync, readdirSync } = require('node:fs');
const { createRequire } = require('node:module');
const { join } = require('node:path');

function conflict(root) {
  if (
    process.env.GIT_DIR ||
    process.env.GIT_WORK_TREE ||
    !lstatSync(join(root, '.git'), { throwIfNoEntry: false })?.isDirectory()
  ) {
    return 'Run at the root of a regular Git checkout.';
  }
  const path = spawnSync('git', ['config', '--get', 'core.hooksPath'], {
    cwd: root,
    encoding: 'utf8',
  });
  if (path.status === 0 && path.stdout.trim() !== '.husky/_') {
    return 'Git already uses a custom core.hooksPath.';
  }
  if (path.status !== 0 && path.status !== 1) return 'Cannot read Git configuration.';
  for (const dir of ['.husky', '.husky/_']) {
    if (lstatSync(join(root, dir), { throwIfNoEntry: false })?.isSymbolicLink()) {
      return 'The Husky directory is a symbolic link.';
    }
  }
  const hooks = join(root, '.git/hooks');
  if (existsSync(hooks) && readdirSync(hooks).some((name) => !name.endsWith('.sample'))) {
    return 'Found existing files in .git/hooks.';
  }
  return null;
}

function install(root) {
  if (process.env.HUSKY === '0' || process.env.NODE_ENV === 'production') return;
  const reason = conflict(root);
  if (reason) return console.warn('Skipping Husky.', reason);
  const husky = createRequire(join(root, 'package.json'))('husky').default;
  const message = husky();
  if (message) throw new Error(message);
}

if (require.main === module) install(process.cwd());
module.exports = { conflict, install };
