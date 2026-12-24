import assert from 'node:assert/strict';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { identity } from './catalog.mjs';

export function readReport(id, exitStatus) {
  assert.match(id, /^[a-zA-Z0-9]{16}$/u, 'Invalid browser run id');
  const pending = exitStatus !== undefined;
  const artifacts = resolve(import.meta.dirname, '../../../../.artifacts');
  const root = join(artifacts, 'test-browser');
  const directory = join(root, pending ? `.${id}` : id);
  const path = join(directory, 'report.json');
  for (const parent of [artifacts, root, directory]) {
    assert.ok(lstatSync(parent).isDirectory(), 'Expected a local browser report directory');
  }
  if (pending) {
    assert.deepEqual(readdirSync(directory), ['report.json'], 'Unexpected browser result files');
  }
  const file = lstatSync(path);
  assert.ok(file.isFile() && file.nlink === 1, 'Expected a regular browser report');
  return validateReport(JSON.parse(readFileSync(path, 'utf8')), id, exitStatus);
}

// A published replay must describe a failure. Only the launcher may verify
// a successful result, using the status of the container that produced it.
export function validateReport(report, id, exitStatus = 10) {
  const {
    version,
    run,
    mode,
    complete,
    total,
    selected,
    completed,
    passed,
    failed,
    unexecuted,
    duration,
    failures,
    ...unexpected
  } = report;
  assert.ok(
    version === 1 && run === id && complete === true && !Object.keys(unexpected).length,
    'Invalid or incomplete browser report',
  );
  assert.ok(mode === 'FULL' || mode === 'FOCUSED', 'Invalid run mode');
  assert.ok(
    [total, selected, completed, passed, failed].every(Number.isSafeInteger) &&
      Number.isSafeInteger(duration) &&
      duration >= 0 &&
      selected > 0 &&
      total >= selected &&
      (mode !== 'FULL' || total === selected) &&
      completed === selected &&
      unexecuted === 0 &&
      passed >= 0 &&
      failed >= 0 &&
      exitStatus === (failed ? 10 : 0) &&
      passed + failed === completed &&
      Array.isArray(failures) &&
      failures.length === failed,
    'Invalid browser report counts',
  );
  for (const { suite, name, ...other } of failures) {
    assert.ok(
      typeof suite === 'string' &&
        suite &&
        typeof name === 'string' &&
        name.trim() &&
        !Object.keys(other).length,
      'Invalid failed scenario',
    );
  }
  assert.equal(new Set(failures.map(identity)).size, failed, 'Duplicate failed scenario');
  return report;
}

// Account by identity, not just totals. A second result must never fill a gap.
export function ledger({ cases, total, mode }, run) {
  const pending = new Set(cases.map(identity));
  const active = new Set();
  const failures = [];
  let passed = 0;
  assert.ok(
    cases.length && cases.length <= total && (mode !== 'FULL' || cases.length === total),
    'Incomplete selection',
  );
  assert.equal(pending.size, cases.length, 'Duplicate selection');
  return {
    start(item) {
      const key = identity(item);
      assert.ok(pending.delete(key), `Unexpected or repeated start: ${key}`);
      active.add(key);
    },
    finish(item, status) {
      const key = identity(item);
      assert.ok(status === 'passed' || status === 'failed', `Invalid outcome: ${status}`);
      assert.ok(active.delete(key), `Unexpected or repeated outcome: ${key}`);
      if (status === 'failed') {
        failures.push({ suite: item.suite, name: item.name });
      } else {
        passed++;
      }
    },
    summary(aborted = false, duration = 0) {
      const completed = passed + failures.length;
      const unexecuted = active.size + pending.size;
      const complete = !aborted && unexecuted === 0 && completed === cases.length;
      return {
        version: 1,
        run,
        mode,
        complete,
        total,
        selected: cases.length,
        completed,
        passed,
        failed: failures.length,
        unexecuted,
        duration,
        failures,
      };
    },
  };
}

export function summaryLine(report) {
  const { mode, complete, run, selected, total, completed, passed, failed, unexecuted, duration } =
    report;
  const verdict = !complete ? 'INCOMPLETE' : failed ? 'FAILED' : 'PASSED';
  return `${mode} ${verdict} run=${run} selected=${selected} total=${total} completed=${completed} passed=${passed} failed=${failed} unexecuted=${unexecuted} duration=${duration}ms`;
}
