const assert = require('node:assert/strict');
const { test } = require('node:test');
const { Tree } = require('@angular-devkit/schematics');
const { SchematicTestRunner } = require('@angular-devkit/schematics/testing');

function fixture(pkg = {}, files = {}) {
  const tree = Tree.empty();
  tree.create('package.json', JSON.stringify(pkg, null, '\t') + '\n');
  for (const [name, text] of Object.entries(files)) tree.create(name, text);
  const runner = new SchematicTestRunner(
    '@schuchard/prettier',
    require.resolve('../src/collection.json')
  );
  return { runner, tree };
}

test('opt-out creates only Prettier, respects explicit false and preserves editor settings', async () => {
  const files = { '.editorconfig': '[*]\nindent_size = 4\n', 'tslint.json': '{}' };
  const { runner, tree } = fixture({ type: 'module' }, files);
  const result = await runner.runSchematic(
    'ng-add',
    {
      lintStaged: false,
      formatAllAngularFiles: false,
      semi: false,
      printWidth: 95,
      singleQuote: true,
    },
    tree
  );
  const pkg = result.readJson('package.json');
  assert.deepEqual(pkg.devDependencies, { prettier: '^3.10.3' });
  assert.deepEqual(pkg.scripts, { prettier: 'prettier --write "**/*.{ts,tsx}"' });
  assert.equal(pkg['lint-staged'], undefined);
  assert.equal(result.exists('.husky/pre-commit'), false);
  assert.deepEqual(result.readJson('.prettierrc.json'), {
    semi: false,
    printWidth: 95,
    singleQuote: true,
    overrides: [{ files: '*.html', options: { parser: 'angular' } }],
  });
  for (const [name, text] of Object.entries(files)) assert.equal(result.readText(name), text);
  assert.deepEqual(
    runner.tasks.map((t) => t.name),
    ['node-package']
  );
  assert.equal(runner.tasks[0].options.allowScripts, false);
});

for (const name of [
  '.prettierrc',
  '.prettierrc.yaml',
  '.prettierrc.mts',
  'prettier.config.js',
  'prettier.config.cjs',
  'prettier.config.ts',
  'package.json',
]) {
  test('preserves config in ' + name + ' and leaves repeat runs unchanged', async () => {
    const files = { '.prettierignore': 'custom/\n', '.husky/pre-commit': 'my-check\n' };
    const pkg = {
      scripts: { prettier: 'my-format', prepare: 'my-setup', test: 'my-test' },
      dependencies: { prettier: '3.5.0' },
      'lint-staged': { '*.js': 'eslint' },
      husky: { hooks: { 'pre-commit': 'my-check' } },
    };
    if (name === 'package.json') pkg.prettier = { singleQuote: true };
    else files[name] = 'custom settings\n';
    const { runner, tree } = fixture(pkg, files);
    const before = tree.readText('package.json');
    const first = await runner.runSchematic('add', { tabWidth: 4 }, tree);
    const second = await runner.runSchematic('prettier', {}, first);
    assert.equal(second.readText('package.json'), before);
    assert.equal(second.exists('.prettierrc.json'), false);
    for (const [path, text] of Object.entries(files)) assert.equal(second.readText(path), text);
    assert.deepEqual(runner.tasks, []);
  });
}

test('keeps isolated hook conflicts without adding a partial setup', async () => {
  for (const [field, files] of [
    [{ scripts: { prepare: 'custom' } }, {}],
    [{ 'lint-staged': { '*.js': 'eslint' } }, {}],
    [{ husky: { hooks: {} } }, {}],
    [{ optionalDependencies: { husky: '4' } }, {}],
    [{ devDependencies: { 'lint-staged': '15' } }, {}],
    [{}, { '.husky/pre-push': 'custom' }],
    [{}, { '.lintstagedrc.yml': 'custom' }],
    [{}, { 'lint-staged.config.mjs': 'custom' }],
  ]) {
    const pkg = { ...field, peerDependencies: { prettier: '^3' } };
    const { runner, tree } = fixture(pkg, files);
    const result = await runner.runSchematic('add', {}, tree);
    const updated = result.readJson('package.json');
    assert.deepEqual(updated, {
      ...pkg,
      scripts: {
        ...pkg.scripts,
        prettier: 'prettier --write "**/*.{js,json,css,scss,less,md,ts,tsx,html}"',
      },
    });
    assert.equal(result.exists('.husky/pre-commit'), false);
    assert.deepEqual(runner.tasks, []);
  }
});

test('rejects invalid formatter options', async () => {
  const { runner, tree } = fixture();
  await assert.rejects(
    runner.runSchematic('add', { trailingComma: 'sometimes' }, tree),
    /trailingComma/
  );
});
