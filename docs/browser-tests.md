# Browser Tests

Run `make visual-setup` from the repository root on a fresh checkout, after the pinned environment changes or to repair the Chromium cache. It shares the image and browser with `make visual` and can use the network. The test command runs offline with image pulls disabled. It uses GNU Make, Bash 4.4+ and Linux procfs on the host. Node, Vite and Chromium run inside the pinned container.

## Choose a run

```sh
make test-browser list=1
make test-browser list=1 suite=workspace-navigation
make test-browser suite=workspace-navigation
make test-browser scenario='Mounts fixtures that have no visible content'
make test-browser suite=native scenario='Mounts fixtures that have no visible content'
make test-browser
```

| Mode | Scope |
| --- | --- |
| `LIST` | `list=1` prints copyable commands for the current selection. Discovery runs without starting Vite or Chromium. |
| `FOCUSED` | Any explicit `suite`, `scenario` or `failed` selection, even if it matches every case. |
| `FULL` | Omit all selectors and `list`. Every scenario in the current catalog runs once. Only this mode can pass the [browser gate](verification.md). |

A suite is the path below `apps/playground/test/browser/suites/` without `.browser.mjs`. Scenario names are literal, case-sensitive strings. Use both parameters if a name occurs in multiple suites. Empty, unknown, repeated, ambiguous and unmatched arguments fail.

Pass each option directly to Make as `key=value` without leading dashes. Same-name environment variables are ignored. If Make flags inject a selection, clear the inherited flags as shown in [Verification](verification.md).

## Diagnose and replay

The runner prints the mode, run ID, selection, counts and suite names before execution. It reports each failure on stderr immediately with a command to rerun that case. Independent scenarios continue. Check the final mode, completed and failed counts, and Make's exit status. There are no automatic retries.

For a completed run with failures, copy the printed `make test-browser failed=<run-id>` command. Add `list=1` to inspect the selection. Use the same checkout and keep `suite` and `scenario` out of this command. Replay resolves every failed pair against the current sources, so you can change the code, rerun and verify the fix. A renamed or removed case invalidates the entire selection.

Successful runs leave no report. A failure saves counts and failed identities in `.artifacts/test-browser/<run-id>/report.json`. Replay leaves that file intact. Each new failure gets its own ID. Delete a run directory when you no longer need it. Interrupted runs and infrastructure failures provide no replay ID. Use the individual commands from stderr and repeat the complete gate on stable inputs.

## Browser environment

Vite serves current UI source and CSS over container loopback. The run needs neither an existing Workbench server nor a build of `packages/ui`. Use `make test` for Vitest, including the runner's own control tests.

On the first client request the runner groups the JavaScript behind the main UI entry in memory. Public and direct imports share the same module instances for `.js`, `.jsx`, `.mjs`, `.ts`, `.tsx` and `.mts` sources. React stays external to this bundle. Vite still handles CSS, inline styles, imports with queries, late Workbench resources and server rendering. The runner discards its temporary files and in-memory graph at the end of the command.

The client dependency optimizer reads named icon imports from playground sources, shared browser modules and fixtures on each run. It combines imports that resolve to the same file in the installed Phosphor package, including `/ssr` and `/dist/ssr`. It keeps the full entries for namespace imports, dynamic imports and re-exports. No icon list needs to be maintained.

Each scenario gets a fresh Playwright connection and browser context. The runner schedules up to two cases at once in a single Chromium process when it can confirm Linux cgroup v2 quotas of at least 8 CPUs and 16 GiB. Lower or unconfirmed limits select one worker. Use `workers=1` for serial diagnostics without changing the selection. An explicit `workers=2` requires the same confirmed limits. Other values fail. With [heavy CPU throttling](verification-benchmarks.md#lower-cpu-limits), the first fixture can time out even with a single worker.

The 30-second budget starts when a scenario takes a slot. The primary page allows 5 seconds for actions, 10 seconds for navigation and 20 seconds to reach fixture readiness. The slot stays occupied through cleanup. If the runner cannot finish cleanup, it stops the queue and reports an incomplete run.

## Add a scenario

Add a React default export under `apps/playground/test/browser/fixtures/`. Import shipped components from `@docouno/unica`. Fixtures that need private UI internals can live under `packages/ui/test/browser/` and be re-exported from the playground fixture directory.

Export a map of scenario names to async functions in a `*.browser.mjs` file under `apps/playground/test/browser/suites/`. Use well-formed Unicode and keep suite paths and names on one line without leading whitespace so the printed commands round-trip through Make. Spell the replacement character as `U+FFFD` in names. The literal character could match a malformed argument after Docker converts it to UTF-8.

Run all checks inside the scenario and finish without returning a value (`Promise<void>`). A wrapper can return a helper's promise if it resolves to `undefined`. Discovery rejects generators. Returning a function, iterator or status value fails the scenario. For example, add `focus.browser.mjs` next to the other suites to use the existing `native` fixture.

```js
import { assertFocused, pressKeys } from '../helpers.mjs';

export default {
  'Tab reaches the first native button in RTL': async ({ page, mount }) => {
    await mount('native', { theme: 'frost-dark', surface: 'overlay', direction: 'rtl' });
    await pressKeys(page, 'Tab');
    await assertFocused(page.getByRole('button', { name: 'First stop' }));
  },
};
```

`mount` selects a fixture by filename and accepts a `theme` preset, `surface` (`base` or `overlay`), `textScale` (100 or 120), `direction` (`ltr` or `rtl`), and Playwright `forcedColors` and `reducedMotion` values. The defaults are Soft Dark, Base, 100%, LTR, and ordinary media modes. The environment applies to the whole fixture document, including portals mounted in `document.body`.

Scenarios that exercise a public workbench route receive the loopback `origin`. Open the route with `page.goto(new URL('/?item=select&tab=states', origin).href)`. Create extra contexts through `page.context().browser()` so the runner owns their cleanup. It watches pages on that connection for uncaught errors, console errors and HTTP responses with status 400 or above. You can also call `watchPage(await context.newPage())` before navigation. Registering the same page twice is safe.

This includes tabs created by modified clicks. Give application links a valid destination within the test. For example, the [pagination suite](../apps/playground/test/browser/suites/pagination.browser.mjs) provides a local response for a results URL that replaces the fixture query string.

Start an event wait and its triggering action together with `Promise.all` so both rejections have a handler. Use [`holdRoute`](../apps/playground/test/browser/helpers.mjs) for delayed responses. If the page closes before release, the helper aborts each held request so Playwright can finish handling it.

Use the scenario's `signal` to cancel Node waits. Register owned resources with `onCleanup` as soon as you create them. The runner aborts the signal and awaits each cleanup alongside browser context closure, including after a timeout. See the [file attachment receiver](../apps/playground/test/browser/suites/file-attachments.browser.mjs) for an example.

The helpers expose viewport hit-testing, bounding boxes with an optional tolerance, and native form submission and reset. `submitForm` captures ordered FormData entries on the native form's `submit` event and cancels navigation. Entries include repeated names, the clicked submitter, and file metadata. See the [native scenarios](../apps/playground/test/browser/suites/native.browser.mjs) for complete examples.

For a hydration scenario, `renderFixture(fixture)` renders the fixture component in Node. Insert that HTML into a dedicated browser container so the scenario can inspect the parsed DOM before hydrating it. See the [form authority suite](../apps/playground/test/browser/suites/form-authority.browser.mjs) for an example.

Register the exact `[suite, name]` pair in [exclusive.mjs](../apps/playground/test/browser/exclusive.mjs) for either shared resource.

- Use `ssr` for any call to `renderFixture`, including through a helper. Rendering captures the process-wide error console. Undeclared parallel renders fail before this capture starts.
- Use `clipboard` when reading or writing the real clipboard, including keyboard shortcuts and copy buttons. A middle click on a control or a link without an address can also trigger a native paste on Linux. Prepare any content you expect to paste in the scenario itself.

These scenarios run alone through cleanup. If both resources apply, register the case once under `ssr` so it also has permission to render. Update reservations when renaming or deleting a case. Discovery rejects stale and duplicate reservations.

The `timing` entry isolates one nested Dialog focus check. A parallel neighbor made its [existing race](verification-benchmarks.md#intermittent-cases) more frequent. The scenario keeps the same actions, assertions and time limits.
