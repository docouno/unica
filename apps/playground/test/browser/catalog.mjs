import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isGeneratorFunction } from 'node:util/types';

export function identity({ suite, name }) {
  return JSON.stringify([suite, name]);
}

// Each name must survive both UTF-8 output and Make's assignment parsing.
// Docker can turn malformed input bytes into U+FFFD before Node sees them.
function addressable(value) {
  return (
    value &&
    value === value.trimStart() &&
    value.isWellFormed() &&
    !value.includes('\0') &&
    !/[\r\n\u2028\u2029\ufffd]/u.test(value)
  );
}

export async function discover(directory = join(import.meta.dirname, 'suites')) {
  const cases = [];
  const keys = new Set();
  for (const file of globSync('**/*.browser.mjs', { cwd: directory }).sort()) {
    const suite = file.slice(0, -'.browser.mjs'.length);
    const { default: tests } = await import(pathToFileURL(join(directory, file)).href);
    assert.ok(
      addressable(suite) && tests && typeof tests === 'object' && !Array.isArray(tests),
      `Invalid browser suite: ${file}`,
    );
    const entries = Object.entries(tests);
    assert.ok(entries.length, `Empty browser suite: ${file}`);
    for (const [name, run] of entries) {
      assert.ok(
        addressable(name) && typeof run === 'function' && !isGeneratorFunction(run),
        `Invalid scenario: ${file} / ${JSON.stringify(name)}`,
      );
      const item = { suite, name, run };
      const key = identity(item);
      assert.ok(!keys.has(key), `Duplicate scenario: ${key}`);
      keys.add(key);
      cases.push(item);
    }
  }
  assert.ok(cases.length, 'No browser scenarios in suites/**/*.browser.mjs');
  return cases;
}

export function select(catalog, { suite, scenario, failed, list }, readFailures) {
  if (list !== undefined && list !== '1') {
    throw new Error('Use list=1 to list scenarios');
  }
  if (failed !== undefined && (suite !== undefined || scenario !== undefined)) {
    throw new Error('failed cannot be combined with suite or scenario');
  }
  const focused = suite !== undefined || scenario !== undefined || failed !== undefined;
  let cases = catalog;
  if (failed !== undefined) {
    const keys = new Set(readFailures(failed).map(identity));
    cases = catalog.filter((item) => keys.delete(identity(item)));
    assert.equal(keys.size, 0, `Scenarios no longer in the catalog: ${[...keys].join(', ')}`);
  } else if (focused) {
    cases = catalog.filter(
      (item) =>
        (suite === undefined || item.suite === suite) &&
        (scenario === undefined || item.name === scenario),
    );
    if (scenario !== undefined && cases.length > 1) {
      throw new Error('Ambiguous scenario. Also specify suite=...');
    }
  }
  assert.ok(cases.length, 'No matching browser scenarios');
  const mode = list ? 'LIST' : focused ? 'FOCUSED' : 'FULL';
  const filter = focused ? JSON.stringify({ suite, scenario, failed }) : 'all';
  return { mode, cases, filter, total: catalog.length };
}

function quote(value) {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

export function command({ suite, name }) {
  return `make test-browser suite=${quote(suite)} scenario=${quote(name)}`;
}
