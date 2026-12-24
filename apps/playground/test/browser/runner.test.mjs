// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { command, discover, select } from './catalog.mjs';
import { ledger, validateReport } from './report.mjs';

const first = { suite: 'one', name: "It's $5 (.*)" };
const second = { suite: 'two', name: first.name };
const third = { suite: 'one', name: 'Third' };
const cases = [first, third, second];
const id = 'L0calBrowserRun1';
const failed = {
  version: 1,
  run: id,
  mode: 'FULL',
  complete: true,
  total: 3,
  selected: 3,
  completed: 3,
  passed: 1,
  failed: 2,
  unexecuted: 0,
  duration: 0,
  failures: [first, second],
};

describe('browser launcher arguments', () => {
  // Keep the parent process alive for the launcher's procfs read. The empty
  // loader and non-directory cache stop even valid arguments before Docker.
  function launch(...args) {
    const script = join(import.meta.dirname, '../../../../scripts/test-browser.sh');
    const result = spawnSync(
      'bash',
      ['-c', 'bash "$0" /dev/null /dev/null image; exit $?', script, 'test-browser', ...args],
      { encoding: 'utf8', env: { BROWSER_KEYS: '', BROWSER_OPTIONS: 'list workers' } },
    );
    expect(result.status).toBe(1);
    return result.stderr;
  }

  it.each(['-list=1', '-workers=1', '-list:1', '-workers'])(
    'rejects a browser parameter consumed as a Make flag (%s)',
    (arg) => {
      expect(launch(arg)).toContain('make test-browser list=1');
    },
  );

  it('passes ordinary Make flags and their operands through to preflight', () => {
    expect(launch('-l2', '-w', '-j2', '--what-if=file', '-W', 'README.md')).toContain(
      'Chromium cache missing',
    );
  });
});

describe('browser catalog', () => {
  it('lists generated names in file and declaration order, including nested suites', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'runner-test-'));
    try {
      mkdirSync(join(directory, 'nested'));
      writeFileSync(join(directory, 'two.browser.mjs'), 'export default { same: async () => {} };');
      writeFileSync(
        join(directory, 'nested/one.browser.mjs'),
        "export default Object.fromEntries(['same', 'first'].map(key => [key, async () => {}]));",
      );
      const catalog = await discover(directory);
      const list = select(catalog, { list: '1' });
      expect(list.mode).toBe('LIST');
      expect(list.cases).toEqual(select(catalog, {}).cases);
      expect(list.cases.map((item) => [item.suite, item.name])).toEqual([
        ['nested/one', 'same'],
        ['nested/one', 'first'],
        ['two', 'same'],
      ]);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it.each([
    '{}',
    'null',
    '[]',
    '{ "": () => {} }',
    '{ " leading": async () => {} }',
    '{ "two\\nlines": async () => {} }',
    '{ "two\\u2028lines": async () => {} }',
    '{ "null\\0byte": async () => {} }',
    '{ "Code \\ud83d": async () => {} }',
    '{ "Code \\ufffd": async () => {} }',
    '{ broken: 10 }',
    '{ *broken() {} }',
    '{ async *broken() {} }',
  ])('rejects malformed or empty exports (%s)', async (source) => {
    const directory = mkdtempSync(join(tmpdir(), 'runner-test-'));
    try {
      writeFileSync(join(directory, 'missing.browser.mjs'), `export default ${source};`);
      await expect(discover(directory)).rejects.toThrow(/Invalid|Empty/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('rejects suite paths that cannot be passed literally to Make', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'runner-test-'));
    try {
      writeFileSync(
        join(directory, ' leading.browser.mjs'),
        'export default { ok: async () => {} };',
      );
      await expect(discover(directory)).rejects.toThrow(/Invalid browser suite/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it('selects by literal identity and quotes a runnable command', () => {
    expect(select(cases, { suite: 'one', scenario: first.name }).cases).toEqual([first]);
    expect(command(first)).toBe("make test-browser suite='one' scenario='It'\\''s $5 (.*)'");
    expect(select([third], { suite: 'one' }).mode).toBe('FOCUSED');
    expect(select(cases, { list: '1', scenario: third.name }).cases).toEqual([third]);
    expect(select(cases, { suite: 'one' }).cases).toEqual([first, third]);
  });

  it.each([
    { suite: '' },
    { suite: 'absent' },
    { scenario: '' },
    { scenario: 'third' },
    { scenario: first.name },
    { suite: 'two', scenario: 'Third' },
    { list: '0' },
    { failed: id, suite: 'one' },
    { failed: id, scenario: third.name },
  ])('never widens an invalid selection (%j)', (options) => {
    expect(() => select(cases, options, () => failed.failures)).toThrow();
  });
});

describe('failure reports', () => {
  it('requires the container exit status to agree with the entire result', () => {
    const success = { ...failed, passed: 3, failed: 0, failures: [] };
    expect(validateReport(success, id, 0)).toEqual(success);
    const empty = { ...success, total: 0, selected: 0, completed: 0, passed: 0 };
    expect(() => validateReport(empty, id, 0)).toThrow();
    expect(() => validateReport({ ...success, passed: 2 }, id, 0)).toThrow();
    expect(() => validateReport(success, id)).toThrow();
    expect(() => validateReport(failed, id, 0)).toThrow();
    expect(() => validateReport(failed, id, 1)).toThrow();
    expect(validateReport(failed, id, 10)).toEqual(failed);
  });

  it('replays exact failures in current order or rejects the whole request', () => {
    const read = (run) => validateReport(failed, run).failures;
    const replay = select([...cases].reverse(), { failed: id }, read);
    expect(replay.cases).toEqual([second, first]);
    expect(replay.mode).toBe('FOCUSED');
    expect(() => select([first, third], { failed: id }, read)).toThrow(/no longer/);
    expect(failed.failures).toEqual([first, second]);
  });

  it.each([
    { version: 2 },
    { run: 'other' },
    { complete: false },
    { mode: 'LIST' },
    { total: 4 },
    { unexecuted: 1 },
    { selected: 2 },
    { completed: 2 },
    { duration: -1 },
    { skipped: 1 },
    { todo: 1 },
    { passed: -1 },
    { failed: 1 },
    { failed: 0, failures: [], passed: 3 },
    { failures: [first, first] },
    { failures: [first, { ...second, skipped: true }] },
    { failures: [first, { suite: '', name: 'ok' }] },
  ])('rejects invalid results (%j)', (patch) => {
    expect(() => validateReport({ ...failed, ...patch }, id)).toThrow();
  });

  it('accounts for every start and end exactly once, including cleanup failures', () => {
    const selection = select(cases, {});
    expect(() => ledger({ ...selection, cases: [first, first] }, id)).toThrow();
    const results = ledger(selection, id);
    expect(() => results.start({ ...third, name: 'Foreign' })).toThrow();
    expect(() => results.finish(first, 'passed')).toThrow();
    results.start(first);
    expect(() => results.start(first)).toThrow();
    expect(() => results.finish(first, 'skipped')).toThrow();
    expect(results.summary().complete).toBe(false);
    results.finish(first, 'failed');
    expect(() => results.finish(first, 'passed')).toThrow();
    results.start(second);
    results.start(third);
    results.finish(third, 'passed');
    expect(results.summary()).toMatchObject({ complete: false, unexecuted: 1 });
    results.finish(second, 'failed');
    expect(results.summary()).toEqual(failed);
    expect(results.summary(true).complete).toBe(false);
  });
});
