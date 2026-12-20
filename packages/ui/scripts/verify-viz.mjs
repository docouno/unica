import process from 'node:process';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as root from '@docouno/unica';
import * as viz from '@docouno/unica/viz';

assert.deepEqual(Object.keys(viz), ['AllocationBar', 'CalendarHeatmap', 'Meter']);
for (const name of Object.keys(viz)) {
  assert.ok(!(name in root), name + ' must stay in the optional viz entry');
}
execFileSync(process.execPath, [
  '--conditions=react-server',
  '--input-type=module',
  '-e',
  "import * as viz from '@docouno/unica/viz'; if (Object.keys(viz).length) process.exit(1)",
]);
const styles = await readFile(new URL(import.meta.resolve('@docouno/unica/styles.css')), 'utf8');
const addOn = await readFile(new URL(import.meta.resolve('@docouno/unica/viz.css')), 'utf8');
assert.ok(addOn.startsWith('@layer unica.base, unica.tokens, unica.components, unica.utilities;'));
for (const family of ['allocation-bar', 'meter', 'calendar-heatmap']) {
  assert.ok(addOn.includes('.unica-' + family));
  assert.ok(!styles.includes('.unica-' + family));
}
for (const family of ['badge', 'tooltip']) {
  assert.ok(styles.includes('.unica-' + family));
  assert.ok(!addOn.includes('.unica-' + family));
}
const html = renderToStaticMarkup(
  createElement(
    root.UnicaProvider,
    { locale: 'de-DE' },
    createElement(viz.Meter, { label: 'Weight', value: 1.5, max: 2 }),
  ),
);
assert.match(html, /1,5 of 2/);
