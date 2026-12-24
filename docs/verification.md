# Verification

Choose the smallest check that can expose the current problem. Before delivery, verify the affected contracts on stable inputs. Run heavy Make commands one at a time.

## Iterate

Run `make setup` on a fresh checkout. Run `make visual-setup` once for Chromium. Repeat preparation when inputs or the local environment change. `make info` and `make doctor` help diagnose readiness. Each capture checks its own prerequisites.

For example, after a Button change, test the library source directly and exercise the browser contract.

```sh
make exec package=ui command='pnpm exec vitest run --config vitest.config.mjs --configLoader native --no-cache --no-fsModuleCache test/button.test.tsx'
make exec package=ui command='pnpm exec eslint --max-warnings 0 src/components/Button/Button.tsx test/button.test.tsx'
make test-browser suite=button scenario='Button preserves native submit, cancel, validation and reset through external form association'
make visual item=button tab=states slice=roles family=all scheme=both out=button-roles.png
```

Vitest's native config loader and the two cache switches keep this diagnostic usable in a read-only container even before the first full test. For a shell change, run the relevant playground test.

```sh
make exec app=playground command='pnpm exec vitest run --config vitest.config.mjs --configLoader native --no-cache --no-fsModuleCache src/workbench/StoryFrame.test.tsx'
```

Playground Vitest consumers of `@docouno/unica` read the package build. Rebuild if it is missing or the library changed. A stale build can hide the defect. For example, check the Button inspector with the following pair.

```sh
make build package=ui app=
make exec app=playground command='pnpm exec vitest run --config vitest.config.mjs --configLoader native --no-cache --no-fsModuleCache src/unica.contract.test.tsx -t "connects the Button inspector"'
```

[Browser tests](browser-tests.md) and [visual captures](workbench.md#address-and-capture-a-view) read source directly. Neither performs a package build. After a browser failure, use the exact command printed on stderr or replay the failed run after the fix. Targeted checks help diagnose a change. Keep the final gate separate.

For a browser runner change, start with the Node tests and compare the selected names before launching Chromium.

```sh
make exec app=playground command='pnpm exec vitest run --config vitest.config.mjs --configLoader native --no-cache --no-fsModuleCache test/browser/'
make test-browser list=1 suite=workspace-navigation
make test-browser suite=workspace-navigation
```

## Deliver

| Change | Verification |
| --- | --- |
| Prose only | Review the diff, consistency and links. If a changed document is rendered by the Workbench, consider the views and browser contracts that read it. |
| Playground only | Run `make check test build app=playground package=`. This also checks and builds the UI dependency. Inspect the affected views. Include full Chromium for browser contracts. |
| UI package only | Run `make check test build package package=ui app=`. Include affected consumers, browser contracts and visual checks when applicable. |
| Browser runner | Check and test the playground, build it, compare discovery with the previous catalog, exercise selection, interruption and replay, and run full Chromium. |
| Library and playground | Use the combined command below. This workspace has one package target, UI. Recheck the target list if registration changes. |

Clear inherited Make flags for delivery. Explicit empty selectors cover both registered components even if the environment contains `app` or `package`.

```sh
env -u MAKEFLAGS -u MFLAGS -u MAKEOVERRIDES -u GNUMAKEFLAGS make check test build package app= package=
env -u MAKEFLAGS -u MFLAGS -u MAKEOVERRIDES -u GNUMAKEFLAGS make test-browser
```

The first invocation shares the prerequisite `build/packages/ui` across all four goals. Adding `package=ui` here also scopes `check`, `test` and `build` to UI. For a separate package gate use `make package app= package=ui`. Use `--trace` to inspect the executed targets. Check the exit code of each command, both Vitest suites and the package checks including `publint` and `attw`. Include the relevant captures in the [Workbench workflow](workbench.md).

For Chromium, require exit zero, `FULL PASSED`, identical selected, total, completed and passed counts, and zero failed or unexecuted cases. Keep inputs fixed throughout, including fixtures, styles and files loaded late. Use an isolated checkout for timing and final verification. Record the commit and tree and check `git status --porcelain -uall` before and after. Discard a result if an input changed during execution, even if it was restored. Repeat affected checks after changes, failures or unresolved uncertainty. A passing replay still requires a successful full run on the corrected inputs.

## Measured example

On Linux with eight CPUs and 16 GiB, the median of three repeats was **11.5 seconds for one scenario** and **10.5 seconds for the seven in `workspace-navigation`**. Both commands finished within 15 seconds on all four attempts. The previous Make target always executed the full catalog. In a separate [order check](verification-benchmarks.md#short-runs-and-worker-count), the single case finished 2.36–3.89 seconds sooner in each of four rounds.

| Check on a prepared checkout | Before | Updated | CPU seconds before → updated |
| --- | --- | --- | --- |
| Full Chromium, cold | 68.2 min | 18.3 min | 7,907 → 3,444 |
| Full Chromium, warm | 65.1 min | 17.8 min | 7,515 → 3,325 |
| Delivery with one capture, cold | 79.1 min | 27.8 min | 9,171 → 4,593 |
| Delivery with one capture, warm | 75.0 min | 26.7 min | 8,724 → 4,403 |
| Delivery with a browser failure and repair, cold | 146.3 min | 46.9 min | 17,066 → 8,129 |
| Delivery with a browser failure and repair, warm | 142.2 min | 45.8 min | 16,619 → 7,939 |

These times compare `528e36f` and `3b7145f` on the same product sources and 1,211 scenarios. Delivery times sum the required commands using the first successful full run in each state. Across all pairs with the same cache state, full Chromium ran **3.23–3.90× faster** using 50.4–59.6% less CPU. Peak sampled memory ranged from 14.3% lower to 2.6% higher.

In three controlled Button failures per version, the median wait for the stack trace fell from 67.2 to 3.8 minutes. The failure path includes a failed full run and verification after repair. On the updated runner it also includes two targeted replays. The estimates exclude the time spent editing and investigating.

All four regular runs per version passed (4,844/4,844 cases each). In three additional `workers=1` runs on the updated runner, one passed and two reproduced [intermittent failures in Dialog and FloatingToolbar](verification-benchmarks.md#intermittent-cases). See [measurements and reproduction steps](verification-benchmarks.md) for each outcome, replay, setup cost and limitation.
