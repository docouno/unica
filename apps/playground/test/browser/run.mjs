import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import process from 'node:process';
import { inspect } from 'node:util';
import { command, discover, identity, select } from './catalog.mjs';
import { exclusive } from './exclusive.mjs';
import { reservations, schedule, workerCount } from './queue.mjs';
import { ledger, readReport, summaryLine } from './report.mjs';

const started = performance.now();
const elapsed = () => Math.round(performance.now() - started);
const {
  BROWSER_suite: suite,
  BROWSER_scenario: scenario,
  BROWSER_failed: failed,
  BROWSER_list: list,
  BROWSER_workers: request,
  BROWSER_PROFILE: profile,
  BROWSER_RUN: id,
} = process.env;

function diagnostic(message) {
  // SSR temporarily captures console.error. Never route runner failures through it.
  process.stderr.write(`${message}\n`);
}

async function main() {
  const catalog = await discover();
  const selection = select(
    catalog,
    { suite, scenario, failed, list },
    (run) => readReport(run).failures,
  );
  const { mode, cases, total, filter } = selection;
  const resources = reservations(catalog, exclusive);
  const workers = workerCount(request, profile);
  const suites = [...new Set(cases.map((item) => item.suite))];
  const scope = `${mode} selected=${cases.length} total=${total} filter=${filter}`;
  if (mode === 'LIST') {
    for (const item of cases) {
      console.log(command(item));
    }
    console.log(`${scope} suites=${suites.length} executed=0 duration=${elapsed()}ms`);
    return 0;
  }
  assert.ok(id, 'Use make test-browser to launch the browser suite');
  console.log(`${scope} run=${id} workers=${workers} suites=${suites.join(',')}`);
  if (mode === 'FOCUSED') {
    for (const item of cases) {
      console.log(`SELECT ${identity(item)}`);
    }
  }

  const results = ledger(selection, id);
  let aborted = false;
  try {
    const { withBrowser } = await import('./environment.mjs');
    const { runScenario } = await import('./scenario.mjs');
    await withBrowser(async (environment) => {
      await schedule(cases, workers, resources, environment.signal, async (item, signal, ssr) => {
        results.start(item);
        const start = elapsed();
        console.log(`START ${identity(item)}`);
        const logFailure = (error) => {
          diagnostic(`FAIL ${identity(item)}\n${inspect(error)}\n${command(item)}`);
        };
        const status = await runScenario({ ...environment, signal, ssr }, item, logFailure).catch(
          (error) => {
            if (signal.aborted && error === signal.reason) {
              diagnostic(`CANCELLED ${identity(item)}`);
            } else {
              logFailure(error);
            }
            throw error;
          },
        );
        results.finish(item, status);
        console.log(`${status.toUpperCase()} ${identity(item)} (${elapsed() - start}ms)`);
      });
    });
  } catch (error) {
    aborted = true;
    diagnostic(`Browser run aborted: ${inspect(error)}`);
  }
  const report = results.summary(aborted, elapsed());
  if (report.complete) {
    // The launcher prints the verdict only after the container exits normally.
    try {
      await writeFile('/result/report.json', JSON.stringify(report), { flag: 'wx' });
      return report.failed ? 10 : 0;
    } catch (error) {
      diagnostic(`Cannot save browser result: ${inspect(error)}`);
      report.complete = false;
    }
  }
  console.log(summaryLine(report));
  return 1;
}

process.exitCode = 1;
try {
  process.exitCode = await main();
} catch (error) {
  diagnostic(`test-browser: ${inspect(error)}\nUse make test-browser list=1`);
}
// A leaked Node handle must not hold the container open or publish a replay.
setTimeout(() => {
  diagnostic('Browser runner did not exit after cleanup');
  process.exit(1);
}, 5000).unref();
