// Exercise the actual npm archive in disposable Angular CLI projects and Git repositories.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} = require('node:fs');
const { join, resolve } = require('node:path');

const root = resolve(__dirname, '..');
const versions = { 21: '21.2.34', 22: '22.3.2' };
const targets = process.argv.slice(2);
const env = {
  ...process.env,
  NG_CLI_ANALYTICS: 'false',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  HUSKY: '1',
  npm_config_fund: 'false',
  npm_config_audit: 'false',
};
for (const key of Object.keys(env)) {
  if (key.startsWith('GIT_') && !['GIT_CONFIG_GLOBAL', 'GIT_CONFIG_NOSYSTEM'].includes(key))
    delete env[key];
}
function run(cwd, command, ...args) {
  return execFileSync(command, args, {
    cwd,
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

function exercise(major, archive, work) {
  const cli = join(work, 'cli-' + major);
  const version = versions[major];
  assert.ok(version, 'Expected Angular 21 or 22');
  console.log('Testing Angular CLI', version, 'with', process.version);
  mkdirSync(cli);
  run(cli, 'npm', 'install', '--prefix', cli, '--ignore-scripts', '@angular/cli@' + version);
  const ng = 'node_modules/@angular/cli/bin/ng.js';
  run(
    cli,
    process.execPath,
    ng,
    'new',
    'sample',
    '--skip-git',
    '--skip-install',
    '--defaults',
    '--style=scss',
    '--package-manager=npm',
    '--skip-tests'
  );
  const app = join(cli, 'sample');
  const read = (name) => readFileSync(join(app, name), 'utf8');
  const write = (name, text) => writeFileSync(join(app, name), text);
  const pkg = () => JSON.parse(read('package.json'));
  const git = (...args) => run(app, 'git', ...args);
  const npm = (...args) => run(app, 'npm', ...args);
  const generate = (...args) =>
    run(
      app,
      process.execPath,
      ng,
      'generate',
      '@schuchard/prettier:add',
      '--interactive=false',
      ...args
    );
  const add = (...args) =>
    run(
      app,
      process.execPath,
      ng,
      'add',
      '@schuchard/prettier',
      '--interactive=false',
      '--skip-confirmation',
      '--defaults',
      ...args
    );
  const commit = (file) => {
    git('add', file);
    git('commit', '-m', 'test formatting');
    return git('show', 'HEAD:' + file);
  };

  git('init', '-q');
  git('config', 'user.name', 'Schematic test');
  git('config', 'user.email', 'test@example.invalid');
  npm('install', '--save-dev', '--ignore-scripts', archive);
  assert.equal(
    JSON.parse(read('node_modules/@schuchard/prettier/package.json')).version,
    require('../package.json').version
  );
  assert.equal(
    JSON.parse(read('node_modules/@angular/core/package.json')).version.split('.')[0],
    major
  );
  const settings = read('.prettierrc');
  const editor = read('.editorconfig');
  const before = pkg();
  const manifest = read('package.json');
  const raw = 'a{color:red}';
  const formatted = 'a {\n  color: red;\n}\n';

  add('--dry-run');
  assert.equal(existsSync(join(app, '.husky')), false);
  assert.deepEqual(pkg(), before);
  assert.doesNotMatch(git('config', '--list'), /core\.hookspath/i);
  add('--lint-staged=false');
  assert.equal(existsSync(join(app, '.husky')), false);
  assert.deepEqual(pkg().devDependencies, before.devDependencies);
  assert.equal(pkg()['lint-staged'], undefined);
  assert.equal(pkg().scripts.prepare, undefined);
  write('src/manual.scss', raw);
  assert.equal(commit('src/manual.scss'), raw);
  npm('run', 'prettier');
  assert.equal(read('src/manual.scss'), formatted);
  console.log('Dry run, opt-out and manual formatting passed');

  write('.git/hooks/pre-commit', 'echo team\n');
  generate();
  assert.equal(read('.git/hooks/pre-commit'), 'echo team\n');
  assert.equal(existsSync(join(app, '.husky')), false);
  rmSync(join(app, '.git/hooks/pre-commit'));

  // A custom Git path alone must prevent a takeover, even without a tracked hook.
  git('config', 'core.hooksPath', 'my-hooks');
  generate();
  assert.equal(git('config', 'core.hooksPath').trim(), 'my-hooks');
  assert.equal(existsSync(join(app, '.husky')), false);
  git('config', '--unset', 'core.hooksPath');

  // Restore the pristine manifest and remove the ignore file created by the opt-out.
  write('package.json', manifest);
  rmSync(join(app, '.prettierignore'));
  add();
  assert.equal(git('config', 'core.hooksPath').trim(), '.husky/_');
  assert.ok(pkg().scripts.prettier);
  assert.equal(read('.prettierrc'), settings);
  assert.equal(read('.editorconfig'), editor);
  assert.equal(pkg().devDependencies.prettier, before.devDependencies.prettier);
  assert.equal(pkg().husky, undefined);
  assert.match(pkg().devDependencies.husky, /^\^9\./);
  assert.match(pkg().devDependencies['lint-staged'], /^\^17\./);
  write('src/staged file.scss', raw);
  write('src/unstaged.scss', raw);
  assert.equal(commit('src/staged file.scss'), formatted, 'regression #73');
  assert.equal(read('src/unstaged.scss'), raw);
  console.log('Staged formatting passed');

  const files = [
    'package.json',
    'package-lock.json',
    '.prettierignore',
    '.prettierrc',
    '.editorconfig',
    '.husky/pre-commit',
    '.husky/install.cjs',
  ];
  const saved = files.map(read);
  generate('--print-width=140');
  assert.deepEqual(files.map(read), saved);
  // Simulate a fresh checkout with the lockfile and no active hook path.
  git('config', '--unset', 'core.hooksPath');
  rmSync(join(app, '.husky/_'), { recursive: true });
  npm('ci');
  assert.equal(git('config', 'core.hooksPath').trim(), '.husky/_');
  write('src/reinstall.scss', raw);
  assert.equal(commit('src/reinstall.scss'), formatted);
  npm('run', 'build', '--', '--progress=false');
  console.log('Repeat run, clean install, second commit and application build passed');

  git('config', 'core.hooksPath', 'team-hooks');
  npm('run', 'prepare');
  assert.equal(git('config', 'core.hooksPath').trim(), 'team-hooks');
  const existing = pkg();
  existing.scripts.prepare = 'echo custom';
  existing.scripts.prettier = 'prettier --check .';
  existing['lint-staged'] = { '*.ts': 'eslint' };
  write('package.json', JSON.stringify(existing, null, 2));
  write('.prettierignore', 'custom/\n');
  write('.husky/pre-commit', 'echo custom\n');
  const custom = files.map(read);
  generate();
  assert.deepEqual(files.map(read), custom);
  console.log('Existing project settings passed');
}

mkdirSync(join(root, '.work'), { recursive: true });
const work = mkdtempSync(join(root, '.work/integration-'));
env.HOME = work;
env.XDG_CONFIG_HOME = work;
const archive = process.env.ARCHIVE
  ? resolve(process.env.ARCHIVE)
  : join(
      work,
      run(root, 'npm', 'pack', '--silent', '--pack-destination', work).trim().split('\n').at(-1)
    );
try {
  for (const major of targets.length ? targets : Object.keys(versions))
    exercise(major, archive, work);
} finally {
  rmSync(work, { recursive: true, force: true });
}
