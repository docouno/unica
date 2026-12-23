# Verification measurements

[Verification](verification.md) covers everyday commands. This [reproducible comparison](#reproduce-the-comparison) measures `528e36f` and `b9f466c` on the same host and product sources. Each command includes Make startup, preflight, containers and cleanup. Pairs are **elapsed seconds / CPU seconds** unless labeled otherwise. Peak memory is a [sampled estimate](#resource-accounting) of proportional set size (PSS).

[Short runs](#short-runs-and-worker-count) · [Delivery costs](#cost-of-a-full-verification) · [Make targets](#make-targets-and-captures) · [Code changes](#cost-of-a-code-change) · [Failure diagnosis](#time-to-diagnose-a-failure) · [Browser isolation](#browser-work-and-isolation) · [Method](#reproduce-the-comparison)

## Full Chromium

`make test-browser` ran **3.40–3.54× faster cold and 3.36–3.58× faster warm**. CPU use fell 52.9–54.6% cold and 51.9–56.5% warm. Peak sampled PSS grew 0.8–14.4%. These ranges include every comparison between the two revisions at the same cache state, including failures.

| Checkout | Run | Elapsed s | CPU s | Peak PSS MiB | Case p90 s | Failures |
| --- | --- | --- | --- | --- | --- | --- |
| Before 1 | cold | 4,093.6 | 7,906.6 | 2,702 | 6.83 | — |
| Before 1 | warm | 3,904.2 | 7,515.2 | 2,738 | 6.64 | — |
| Before 2 | cold | 3,982.5 | 7,781.3 | 2,995 | 6.72 | — |
| Before 2 | warm | 4,159.1 | 8,240.6 | 2,958 | 6.91 | — |
| After 1 | cold | 1,155.6 | 3,592.2 | 3,019 | 3.23 | FloatingToolbar, Tooltip |
| After 1 | warm | 1,160.2 | 3,584.8 | 3,000 | 3.26 | Toast |
| After 2 | cold | 1,171.2 | 3,666.8 | 3,092 | 3.23 | — |
| After 2 | warm | 1,162.8 | 3,618.3 | 2,994 | 3.38 | — |

Case p90 is the 90th percentile of the durations printed by each runner. The elapsed and CPU totals cover the entire invocation.

Each command ran the same 1,211 scenarios in 119 suites exactly once. New starts and `list=1` matched the independently expanded baseline order, including all eight `styles` cases and their six generated names. Every start had one result. There were no skips, cancellations, automatic retries or infrastructure errors.

All four baseline commands passed (0 failures in 4,844 attempts). The new runner reported three failures in 4,844 attempts (0.062%). Two waits timed out and one assertion failed. Both commands in the first new checkout (After 1) failed. We investigated the [intermittent cases](#intermittent-cases), replayed each report explicitly and ran a second cold and warm pair on **both** revisions in new checkouts. Both commands in After 2 passed. Four commands per revision cannot establish a change in failure rate.

**Cold** is the first run in a fresh, prepared checkout without local results or build products. **Warm** repeats on unchanged inputs. Each browser invocation starts Chromium and Vite with a new temporary directory. Each case gets a fresh context. OS caches can persist. Visual captures also retain their own Vite cache.

### Short runs and worker count

Both focused commands finished within a minute every time.

```sh
make test-browser scenario='Mounts fixtures that have no visible content'
make test-browser suite=workspace-navigation
```

The old command always ran the full catalog. Its short timings require the [diagnostic selector](#catalog-and-diagnostic-sample). The two new replay rows use each failed command from the first checkout on unchanged inputs. Pagination came from an earlier [instrumented pass](#browser-work-and-isolation) and used the repair. Each selection ran exactly the requested cases. Repeats show the median and range of three commands. Memory is first and median repeat peak PSS.

| Check | First s / CPU s | Repeat s (range) | Repeat CPU s (range) | Peak MiB first / repeat |
| --- | --- | --- | --- | --- |
| Before, one | 9.7 / 32.5 | 7.3 (7.3–9.2) | 23.5 (23.5–29.3) | 1,387 / 1,453 |
| After, one | 10.1 / 30.0 | 7.7 (7.5–8.3) | 24.8 (24.7–27.5) | 1,639 / 1,644 |
| Before, seven | 14.9 / 44.4 | 16.2 (14.8–17.7) | 47.2 (43.5–51.5) | 1,608 / 1,634 |
| After, seven | 9.7 / 28.8 | 10.2 (10.2–12.0) | 32.1 (31.7–36.3) | 1,809 / 1,803 |
| Replay Toolbar + Tooltip | 9.0 / 25.8 | 9.0 (8.8–9.3) | 25.8 (24.2–26.1) | 1,755 / 1,755 |
| Replay Toast | 7.6 / 24.0 | 7.8 (7.3–8.3) | 25.9 (22.7–28.3) | 1,640 / 1,681 |
| Pilot replay, Pagination | 7.4 / 23.4 | 10.0 (9.8–10.5) | 25.7 (25.3–26.7) | 1,493 / 1,454 |
| After, 72 | 141.2 / 566.5 | 142.7 (138.1–152.2) | 567.5 (545.7–590.9) | 2,345 / 2,291 |

Each row represents four successful invocations. The largest suite, `make test-browser suite=workbench-v3`, selected exactly 72 cases in each run. Its 142.7 s median illustrates why a one-minute goal applies to a single case or a small group. On one case the new and old diagnostic timings were close. The largest gain for individual tests is access to the selection through Make.

We selected the worker limit on a fixed sample including SSR, clipboard, Workbench and fixture tests. The pilot added icon optimization to UI grouping. We repeated the comparison after [improving popup and server error reporting](#observing-shared-state). Only one and two workers ship.

| Mixed sample (45) | First s / CPU s | Repeat s (range) | Repeat CPU s (range) | Peak MiB first / repeat |
| --- | --- | --- | --- | --- |
| Before | 133.7 / 284.8 | 144.7 (142.8–151.9) | 330.1 (312.4–342.9) | 2,448 / 2,465 |
| UI grouping only | 122.1 / 223.4 | 121.0 (113.8–125.9) | 216.6 (202.3–231.2) | 2,339 / 2,397 |
| Pilot, 1 worker | 93.9 / 194.6 | 80.0 (76.5–80.0) | 157.5 (149.3–158.5) | 2,069 / 1,981 |
| Pilot, 2 workers | 64.7 / 168.1 | 71.6 (61.0–73.3) | 186.3 (153.3–191.7) | 2,066 / 2,073 |
| Pilot, 4 workers | 63.5 / 180.9 | 69.8 (57.7–73.9) | 190.2 (166.0–205.5) | 2,232 / 2,240 |
| After, 1 worker | 81.9 / 164.3 | 83.6 (81.0–95.3) | 171.2 (167.8–198.8) | 1,833 / 1,899 |
| After, 2 workers | 64.9 / 168.9 | 67.4 (65.1–77.7) | 170.7 (165.5–205.6) | 1,893 / 1,944 |
| After, 4 workers | 60.4 / 173.0 | 69.9 (69.9–73.0) | 202.4 (201.3–209.5) | 2,079 / 2,118 |

Two workers were the lowest count to halve the sample time on both the first run and the median repeat, in the pilot and again after the fixes. On the final runner two workers took 59% and 52% of the baseline CPU time respectively. Four cut 4.6 s on the first run but added 2.5 s, 31.8 CPU seconds and 174 MiB of peak PSS on the median repeat.

All samples passed, including a separate reverse-order run with two workers in each comparison (pilot 63.7 / 157.6, final 79.5 / 203.1). The event streams confirmed that six SSR and four clipboard cases ran alone through cleanup. In each parallel run 25 cases started while another was running.

During the pilot, separate `make test-browser workers=1` full runs took 1,974.0 / 3,661.2 and 1,903.3 / 3,538.6, close to the 2× threshold. The first timed out in FloatingToolbar. The second passed (1/2 failed runs, 1/2,422 failed cases). Explicit replays passed in 8.6 s, then 10.2 s (10.0–10.5), leaving the failure report unchanged.

On the final runner the same full serial diagnostic passed twice (2,422/2,422). Cold took 1,972.2 / 3,681.2 with peak PSS of 2,608 MiB. Warm took 2,060.7 / 3,851.8 with 2,614 MiB. Across the two baselines, this was 2.02–2.08× faster cold and 1.89–2.02× faster warm. A single worker used less peak memory but fell short of the elapsed-time target in one comparison. This supports the two-worker default on the measured profile.

### Lower CPU limits

We placed Make and its containers in one cgroup with `cpu.max` set to `100000 100000`. The new runner selected one worker and rejected `workers=2` before execution. Missing host limits, one-CPU affinity and simulated lower container quotas also selected one. Memory was not physically reduced.

An initial single-case probe hit the 20 s fixture readiness limit and exited with an error after 25.1 s. The explicit replay passed in 23.4 s. We then interleaved four independent runs on each version using the same native case. The baseline timed out three times in four (first command 26.5 s, repeats 25.6 s, range 25.5–25.8). The new version passed four in four (26.4 s, then 22.0 s, range 21.6–22.2). These measurements include startup and cleanup outside the readiness limit.

Setting `RAYON_NUM_THREADS` to one or two in separate probes still produced two and one timeouts in four attempts respectively. Pinning the runner to one CPU passed four times with elapsed times from 16.6 to 28.6 s. We kept the original timeouts and left thread and CPU placement to the environment. Even serial startup can time out under heavy throttling.

## Cost of a full verification

These estimates sum measured commands run sequentially, excluding developer time. A successful delivery includes checks, Vitest, both builds, packaging, full Chromium and one six-preset frame. For Chromium we use the first successful result in each state (Before 1 and After 2 above). Warm uses the first repeat for long commands and the median of three repeats for the frame.

The failure path adds one [failed full run](#time-to-diagnose-a-failure) and, on the new version, two focused commands to reproduce and confirm the repair. We assume diagnosis from the full log on the old version. Added costs are medians across three trials, including any unrelated failures.

There is one full browser run on the success path and two on the failure path. The four separate Make goals rebuild UI four times. The combined command builds UI once. The failure experiment changes a browser assertion, so only the browser gate needs repeating.

| Revision | Run | First pass | With setup | Failure and fix | With setup |
| --- | --- | --- | --- | --- | --- |
| Before | cold | 4,744.4 / 9,170.7 | 4,754.1 / 9,181.9 | 8,778.5 / 17,065.6 | 8,788.2 / 17,076.8 |
| Before | warm | 4,500.4 / 8,723.6 | 4,510.2 / 8,734.9 | 8,534.5 / 16,618.5 | 8,544.3 / 16,629.8 |
| After | cold | 1,732.3 / 4,804.4 | 1,740.5 / 4,811.6 | 2,966.7 / 8,637.9 | 2,974.8 / 8,645.2 |
| After | warm | 1,643.8 / 4,590.7 | 1,651.9 / 4,598.0 | 2,878.2 / 8,424.3 | 2,886.3 / 8,431.5 |

First-pass verification on a prepared checkout fell from 79.1 to 28.9 minutes cold and from 75.0 to 27.4 minutes warm. That saved about 63% of elapsed time in each state and 48% and 47% of CPU respectively. The modeled path with one controlled failure fell from 146.3 to 49.4 minutes cold and from 142.2 to 48.0 minutes warm.

For the observed first-checkout failures, adding the failed full command and one explicit replay to the successful route would bring the total to 2,896.9 / 8,422.3 cold and 2,811.6 / 8,199.6 warm. This is a separate estimate. It excludes investigation time.

### Preparation and timing budgets

The setup columns add the measured cost of preparing a checkout, with local images and Chromium and 289 packages in the pnpm store. Only preparation used the network.

| Preparation | Before local | After local | Before downloading 289 | After downloading 289 |
| --- | --- | --- | --- | --- |
| `make setup` | 5.0 / 6.5 | 4.6 / 3.6 | 7.9 / 12.2 | 9.4 / 10.5 |
| `make visual-setup` | 4.8 / 4.8 | 3.6 / 3.7 | 3.5 / 3.6 | 3.5 / 3.6 |

Before 1 reused packages and After 1 downloaded them. Additional fresh copies covered the other store condition on each revision. Before 2 and After 2 both downloaded all 289 packages. Setup plus browser preparation for that pair took 13.8 / 14.0 and 16.5 / 18.4 respectively. Each checkout was ready before the timed browser command.

Each budget keeps all gates, eight CPUs and 16 GiB. Local figures assume a prepared checkout. CI estimates include local-cache setup and assume zero queueing. Actual CI capacity, queue times and image and browser downloads are unknown.

| Budget | Seconds left for full Chromium, cold / warm | Excess minutes for whole cycle, cold / warm |
| --- | --- | --- |
| Local 15 min | 339 / 419 | 13.9 / 12.4 |
| Local 20 min | 639 / 719 | 8.9 / 7.4 |
| CI 10 min | 31 / 111 | 19.0 / 17.5 |
| Release CI 20 min | 631 / 711 | 9.0 / 7.5 |

To test the 20-minute budget, run full Chromium on one machine and the remaining gates on another, each with those quotas. With perfect overlap the browser alone would take 19.5 minutes cold and 19.4 warm before preparation, leaving little room for queueing. Reaching ten minutes would require further changes. These are local projections. No CI timings were measured.

## Make targets and captures

We timed target boundaries with `make --trace` for the four baseline commands and the combined command. Rows sum all executions of a target, including container launches. Devkit records a snapshot for each top-level goal.

| Make target | Before cold | Before warm | After cold | After warm |
| --- | --- | --- | --- | --- |
| `check/packages/ui` | 184.8 / 298.4 | 149.2 / 250.9 | 174.3 / 283.0 | 151.4 / 250.9 |
| `build/packages/ui` | 87.3 / 149.5 | 95.6 / 179.9 | 22.5 / 37.8 | 19.3 / 33.5 |
| `check-playground` | 264.6 / 413.6 | 243.0 / 382.7 | 243.7 / 382.2 | 220.7 / 355.6 |
| `test-playground` | 38.9 / 92.0 | 31.2 / 79.3 | 37.5 / 90.4 | 23.9 / 65.4 |
| `test/packages/ui` | 49.3 / 248.8 | 49.6 / 258.3 | 55.1 / 276.5 | 43.3 / 224.9 |
| `build-playground` | 4.4 / 12.2 | 10.4 / 30.3 | 6.3 / 18.1 | 5.2 / 15.1 |
| `package/packages/ui` | 4.8 / 7.3 | 4.2 / 6.2 | 5.0 / 6.4 | 3.9 / 5.8 |
| Devkit snapshots | 0.7 / 0.8 | 0.8 / 0.9 | 0.8 / 0.8 | 0.7 / 0.8 |
| Total | 635.0 / 1,222.6 | 584.1 / 1,188.5 | 545.2 / 1,095.3 | 468.5 / 951.9 |

Both routes ran formatting, lint, both TypeScript configurations, Vitest, builds, distribution type checks, CSS, client and server entries, visualization checks, `publint` and `attw`. Playground passed 557 tests before and 615 after, including 58 new runner checks. UI passed the same 775. The receipt and all 44 files matched, with archive SHA-256 `f8165ad4fd0c4c4010cbf5dd42a9058240c3233996efe33956599c79d933f571`. Peak sampled PSS was 2,179 / 2,167 MiB before and 2,147 / 2,185 MiB after, cold / warm.

For a direct comparison, we also ran three warm pairs on the new revision. The combined command went first, second and first in the respective pairs. All six graphs passed the same checks and produced the same archive and receipt. The table shows medians and ranges in seconds.

| Stage | Combined elapsed | Separate elapsed | Combined CPU | Separate CPU |
| --- | --- | --- | --- | --- |
| UI builds | 25.3 (19.3–26.4) | 92.0 (85.6–97.9) | 45.5 (33.5–48.9) | 166.6 (155.2–176.0) |
| Static checks | 410.8 (372.2–429.6) | 392.1 (378.4–417.4) | 668.9 (606.5–691.8) | 643.1 (620.5–672.0) |
| All four goals | 519.7 (468.5–549.6) | 582.7 (566.7–591.8) | 1,044.3 (951.9–1,098.9) | 1,173.5 (1,161.9–1,186.6) |

Sharing the UI build saved 66.3–71.5 elapsed seconds and 121.0–127.1 CPU seconds per pair. Static check time varied in both directions. The combined command saved 17.1–123.3 s overall (median 63.0) and 62.9–221.6 CPU seconds (median 142.3). These are paired differences. The shared build requires only a change in how Make is invoked.

### Repeated diagnostics and captures

The [iteration commands](verification.md#iterate) on unchanged files with a current package build gave these medians and ranges across three repeats.

| Command | Before elapsed s | Before CPU s | After elapsed s | After CPU s |
| --- | --- | --- | --- | --- |
| Button Vitest | 9.8 (9.0–10.0) | 12.4 (11.6–12.6) | 6.8 (6.8–8.5) | 8.8 (8.7–10.7) |
| Button ESLint | 10.7 (10.3–10.8) | 18.8 (18.5–19.1) | 9.0 (8.8–9.3) | 16.1 (15.8–16.5) |
| StoryFrame Vitest | 4.7 (4.5–5.7) | 5.5 (5.4–6.2) | 3.6 (3.5–3.6) | 4.3 (4.3–4.4) |
| Inspector Vitest | 18.4 (17.7–18.8) | 23.9 (23.6–24.2) | 14.4 (14.1–15.3) | 19.0 (18.7–20.0) |
| One frame with preflight | 12.1 (12.1–14.0) | 19.9 (19.5–23.7) | 12.5 (12.2–12.5) | 20.5 (20.1–20.6) |
| `visual-setup` alone | 4.3 (4.3–4.9) | 4.3 (4.3–4.3) | 4.6 (3.8–4.7) | 4.5 (3.7–4.7) |

| Capture stage | Before first | Before repeat | After first | After repeat |
| --- | --- | --- | --- | --- |
| Automatic preflight | 3.7 / 3.8 | 3.6 / 3.7 | 3.7 / 3.8 | 3.7 / 3.8 |
| Render with launch | 12.2 / 37.7 | 8.5 / 16.2 | 12.2 / 38.5 | 8.7 / 16.7 |

The capture path was unchanged. First frame cost 15.8 / 41.4 before and 15.9 / 42.3 after. Four sequential frames cost 54.0 / 104.5 and 53.1 / 103.5. All eight 2880 × 2738 PNGs matched, SHA-256 `96a48a34875d86208e5ef18e3402baa756fb4cf12e8db89f5fc40e0ff4170cb0`.

## Cost of a code change

In a disposable copy with a current UI build, change the non-toggle branch of `aria-pressed` in `packages/ui/src/components/Button/Action.tsx` from `undefined` to `false`. Run the [Button unit, browser and inspector diagnostics](verification.md#iterate) before and after restoring the file. Also try the inspector before rebuilding. Time the first stack location separately from exit.

| Diagnostic | Before s / CPU s | After s / CPU s | Time to error before / after, s |
| --- | --- | --- | --- |
| Unit failure | 8.2 / 9.3 | 10.2 / 11.9 | 6.5 / 8.2 |
| Browser failure | 7.7 / 24.2 | 11.0 / 35.2 | 7.6 / 10.3 |
| Reproduce using `failed=` | unavailable | 11.8 / 38.2 | — / 11.0 |
| Inspector on stale output, false pass | 13.6 / 18.1 | 18.2 / 24.4 | — |
| Rebuild UI | 19.7 / 33.5 | 26.8 / 50.1 | — |
| Inspector failure | 14.7 / 18.3 | 20.3 / 25.0 | 13.0 / 18.1 |
| Unit after repair | 6.7 / 8.7 | 10.4 / 13.0 | — |
| Browser after repair | 8.2 / 24.8 | 12.8 / 42.7 | — |
| Rebuild UI | 18.5 / 31.9 | 27.9 / 47.4 | — |
| Inspector after repair | 14.6 / 19.3 | 20.5 / 26.6 | — |

The failure sites were `button.test.tsx:47`, `button.browser.mjs:42` and `unica.contract.test.tsx:231`. Unit, browser, rebuild and inspector took 50.3 / 85.4 before and 68.3 / 122.2 after, excluding optional reproduction. They confirmed the repair in 48.1 / 84.6 and 71.6 / 129.9 respectively. The old browser timings require the diagnostic selector. A multi-step investigation can exceed a minute.

Changing the controls label in `StoryFrame.tsx` from `controls` to `buttons` failed `StoryFrame.test.tsx:75` after 3.4 s on each revision. Both restored tests passed in 3.6 s.

### Repeated edits

We repeated the entire edit three times per revision, alternating which revision went first. Values are median seconds with ranges. Detection and confirmation each include the unit test, browser case, library build and inspector. The last three rows measure individual browser commands. The extra replay uses the same ID before restoring the file. The repaired case uses that ID again.

| Repeated diagnostic | Before elapsed | Before CPU | After elapsed | After CPU |
| --- | --- | --- | --- | --- |
| Detection, four commands | 56.9 (52.2–66.9) | 100.9 (97.5–120.9) | 72.8 (71.4–73.3) | 131.1 (124.0–133.4) |
| Confirmation, four commands | 66.3 (51.2–70.2) | 130.1 (92.7–133.3) | 67.0 (49.1–72.1) | 116.6 (88.5–131.0) |
| Failing browser case | 8.7 (8.5–11.7) | 31.8 (31.1–39.9) | 12.3 (12.2–12.7) | 40.7 (36.8–40.9) |
| Repaired browser case | 12.8 (9.4–13.7) | 46.2 (30.6–46.5) | 11.1 (8.5–13.2) | 32.1 (26.3–43.5) |
| Extra replay before repair | — | — | 11.3 (10.9–13.2) | 35.3 (32.3–38.0) |

In all six trials the stale inspector passed, all intended failures occurred and all repaired checks passed. The browser stack arrived in 8.6 s (8.5–11.6) before and 11.4 s (10.8–11.4) after. StoryFrame reported the broken label in 4.3 s (3.4–4.9) and 3.9 s (3.4–4.7) respectively.

The three commands outside Chromium took a median 48.4 s before and 60.1 s after during detection. Even the unchanged UI build varied. To check for timing effects we ran each step on both revisions back to back, reversing their order on alternate trials. The table shows medians and ranges in seconds for four warm pairs. The totals sum only each revision's own commands. All eight edits produced the expected three failures and three successful checks after repair.

| Same step run consecutively | Before elapsed | Before CPU | After elapsed | After CPU |
| --- | --- | --- | --- | --- |
| Detection, all four | 54.6 (48.5–55.9) | 90.2 (83.3–98.2) | 53.3 (50.1–54.3) | 87.6 (83.1–89.6) |
| Detection, outside Chromium | 46.5 (41.2–46.8) | 65.2 (60.1–69.9) | 45.3 (43.2–46.3) | 63.9 (62.7–67.7) |
| Detection, browser | 7.9 (7.3–9.6) | 25.0 (23.2–28.3) | 7.2 (6.9–9.6) | 21.2 (20.4–26.8) |
| Confirmation, all four | 49.9 (46.9–51.8) | 87.4 (83.4–91.6) | 48.8 (47.2–49.9) | 85.5 (84.0–85.9) |
| Confirmation, outside Chromium | 41.0 (39.0–43.9) | 62.1 (59.1–67.4) | 40.5 (38.5–42.4) | 62.1 (58.0–64.0) |
| Confirmation, browser | 8.0 (7.9–9.8) | 24.2 (24.1–26.5) | 7.5 (7.3–10.5) | 22.8 (21.7–27.5) |

The slowdown in the first series did not repeat with adjacent commands. These trials show no consistent speed advantage for either runner on one isolated Button case. The new Make target makes this check available without editing the runner.

### Static checks

We timed each tool separately on the baseline with a current UI build. Each row includes `make exec` startup. Use `package=ui` and `app=playground` with `command='pnpm exec devkit-verify'`, `command='pnpm run format:check'`, `command='pnpm exec eslint --max-warnings 0 .'` and `command='pnpm exec tsc --noEmit -p tsconfig.json'`. Repeat tsc with `tsconfig.test.json`.

| Tool | UI s / CPU s | Playground s / CPU s |
| --- | --- | --- |
| Devkit verify | 9.8 / 14.6 | 14.2 / 21.1 |
| Prettier | 15.8 / 27.4 | 24.5 / 40.5 |
| ESLint | 99.5 / 160.2 | 153.9 / 273.0 |
| ESLint with `--concurrency 2` | 70.3 / 216.5 | 88.3 / 281.6 |
| tsc | 21.1 / 33.5 | 33.4 / 50.7 |
| tsc test | 36.6 / 56.6 | 65.8 / 93.6 |

Two ESLint workers reduced elapsed time in this trial but increased CPU and peak PSS (1,687 to 3,013 MiB for UI, 1,874 to 3,612 for Playground). Linting the changed `src/components/Button/Action.tsx` alone took 6.3 s (6.1–6.7) and 7.6 s (7.3–10.3) respectively on three warm runs per revision.

We repeated the two ESLint configurations in three warm pairs per component. The default went first, second and first. All 12 commands passed. The medians and ranges below show faster completion with two workers at the cost of more memory on both targets and more CPU on UI. We kept the existing lint settings.

| ESLint | Elapsed s | CPU s | Peak PSS MiB |
| --- | --- | --- | --- |
| UI, default | 110.3 (92.1–117.7) | 176.8 (152.1–185.8) | 1,694 (1,670–1,717) |
| UI, two workers | 68.6 (61.7–68.9) | 212.0 (193.6–217.6) | 3,012 (3,001–3,047) |
| Playground, default | 153.5 (135.4–156.7) | 269.1 (239.4–276.6) | 1,903 (1,897–1,939) |
| Playground, two workers | 82.9 (75.6–86.6) | 269.4 (250.7–275.3) | 3,656 (3,534–3,677) |

A targeted check can miss transitive errors. In a separate copy, narrow the re-exported `ButtonTone` in `Button/index.ts` with `Exclude<Tone, 'danger'>`. The combined command passed UI checks, built UI and failed on the unchanged `button.examples.tsx:22` with TS2322. Make stopped with exit 2 before tests or packaging. Reusing checks based only on unchanged file contents would miss this dependency.

## Time to diagnose a failure

Use a disposable copy of each revision. For each of three independent trials, change only the expected `aria-pressed` value at `button.browser.mjs:42` from `null` to `'false'`. Run unfiltered to completion and check for a nonzero exit. On the new version replay with `failed=` once before and once after restoring the original revision. Check the original report is unchanged.

Name and stack times start at Make launch and end when the recipient sees the Button result. The old reporter wrote the name to stdout and delayed the stack until the end. The new runner sent both to stderr during execution. All three trials per revision are included.

| Series | Name at s | Stack at s | Full s / CPU s | Other failures | Peak MiB | Reproduce s / CPU s | Repaired s / CPU s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Before 1 | 748.7 | 3,822.3 | 3,822.5 / 7,285.5 | content-records | 3,036 | — | — |
| Before 2 | 801.7 | 4,033.9 | 4,034.1 / 7,894.9 | hover-preview | 2,994 | — | — |
| Before 3 | 803.2 | 4,041.5 | 4,041.7 / 7,932.9 | — | 2,837 | — | — |
| After 1 | 230.9 | 230.9 | 1,211.6 / 3,762.7 | — | 2,533 | 11.4 / 37.9 | 11.4 / 32.9 |
| After 2 | 232.9 | 232.9 | 1,212.7 / 3,724.0 | — | 2,821 | 9.4 / 30.2 | 8.3 / 26.0 |
| After 3 | 231.1 | 231.1 | 1,225.5 / 3,804.6 | — | 2,931 | 12.0 / 36.7 | 11.8 / 29.5 |

The median time to the stack fell from 4,033.9 (3,822.3–4,041.5) to 231.1 (230.9–232.9) s. The new runner printed the replay command for the entire failure set only after verifying the final result, 1,212.7 (1,211.6–1,225.5) s from launch. Reproduction showed the stack after 10.6 (8.7–11.2) s and exited in 11.4 (9.4–12.0) s. Confirmation after the repair took 11.4 (8.3–11.8) s. Each trial selected Button alone on both replays and preserved the original report.

In an earlier version, before the [new-tab and render diagnostics](#browser-work-and-isolation), both regular full runs passed in 1,240.1 / 3,866.2 and 1,198.0 / 3,702.8. Three additional injected failures on that version also identified Button alone (median stack time 208.1 s, range 201.8–222.4 s). We kept these trials separate and repeated verification on the corrected runner.

A passing replay checks the repaired case. The full command is still required on the corrected inputs.

### Intermittent cases

All three failure mechanisms were reproducible on both revisions. We kept the original scenarios, assertions and timeouts. The following diagnostic probes used separate copies and fresh browser contexts. They are outside the regular full-run counts.

- **FloatingToolbar** (`content-records.browser.mjs:453`). The test reads the expanded width before the component sees it through `ResizeObserver`. Setting 80px, auto and 80px within one delivery interval caused two timeouts in two probes on each revision. Waiting for the wide layout to be observed passed five in five.
- **Tooltip** (`hover-preview.browser.mjs:120`). Restoring visibility under a stationary cursor can send a trusted `pointerout` from a parent without an ID to the button. That starts a new 600 ms hover timer. Checking before it fires and moving the cursor after it fires reproduced the missing target ID on both versions.
- **Toast** (`toast.browser.mjs:714`). The installed clock keeps advancing during actions. Explicit steps use 1,900 + 3,800 ms of a 6,000 ms budget, leaving at most 300 ms for other active time. Adding a 380 ms delay reproduced the timeout on all nine trials across the old runner and both new worker settings. Pausing the clock before the same sequence passed all nine. Traces in both groups showed exactly 6,000 ms charged. The original full runs had no trace to establish the exact pointer sequence or scheduling delay.

We also invoked each unchanged function 24 times per configuration. FloatingToolbar timed out 7 times before, 3 times after with one worker and 7 times after with two. Tooltip and Toast passed all 72 attempts each. A further 24 Toast attempts alongside the same neighbor also passed.

## Browser work and isolation

For a serial trace, use the [sample procedure](#catalog-and-diagnostic-sample) with these one-based positions in order. Record timestamps around each stage. The first mount includes work shared by later mounts.

```text
native 1,2 · workspace-navigation 1 · button-light 9 · overlay-realms 1
form-authority 13 · root-settings 1 · pagination 8 · textarea 12 · workbench-v3 12,13
```

| Stage, seconds | Before | Group UI only | Pilot with icons | After |
| --- | --- | --- | --- | --- |
| Discovery | 0.15 | 0.23 | 0.25 | 0.19 |
| Chromium launch through Vite listen | 0.21 | 0.22 | 0.51 | 0.34 |
| First native context and page | 0.12 | 0.17 | 0.07 | 0.08 |
| First mount including transformation | 5.03 | 6.72 | 4.15 | 4.51 |
| Next native context's first mount | 0.90 | 0.54 | 0.45 | 0.40 |
| Next navigation in that context | 0.89 | 0.36 | 0.20 | 0.29 |
| Navigation case actions / cleanup | 0.36 / 0.01 | 0.52 / 0.01 | 0.37 / 0.01 | 0.36 / 0.01 |
| Root settings SSR | 3.00 | 3.58 | 2.70 | 2.56 |
| Workbench cases 12 / 13 | 7.92 / 4.95 | 8.39 / 4.99 | 4.21 / 2.50 | 3.99 / 2.47 |
| Entire command, elapsed / CPU | 36.6 / 88.2 | 38.0 / 84.5 | 26.1 / 57.2 | 24.6 / 60.3 |

### Client requests

In separate serial probes we opened three fresh contexts in the order below. All four runs per revision gave the same counts and sizes to the precision shown. Sizes are decimal MB. Arrows compare the baseline and final runner.

| Page | Requests | Resource transfer MB | Optimized dependency bodies MB | Vite styles |
| --- | --- | --- | --- | --- |
| Native fixture | 523 → 104 | 10.6 → 6.1 | 3.6 → 3.4 | 90 → 90 |
| Button states | 1,174 → 770 | 39.0 → 17.1 | 22.1 → 4.5 | 190 → 190 |
| Scrollbar usage | 1,188 → 784 | 41.7 → 19.9 | 24.8 → 7.3 | 190 → 190 |

To reproduce, use temporary scenarios for `mount('native')`, `/?item=button&tab=states&slice=roles` and `/?item=scrollbar&tab=usage#wb-doc-native-geometry`. Count Playwright `request` events and set `performance.setResourceTimingBufferSize(8000)` via `page.addInitScript` before navigation. Wait for the mount or `html[data-wb-ready="1"]` on Workbench pages. Count `style[data-vite-dev-id]` elements. Sum `transferSize` across Resource Timing entries and separately sum `encodedBodySize` for paths containing `/deps/`. The request count includes the document. Resource Timing covers subresources.

With UI grouping alone the Button dependency bodies totaled 21.9 MB. Restricting the optimizer to named icon imports brought that to 4.5 MB. Changing an import took effect on the next launch. A namespace import restored the entire entry and a missing export failed.

### Observing shared state

In separate full runs we traced trusted copy, cut and paste events, Clipboard API calls and SSR. A Linux middle click triggered paste in five more cases than we expected from explicit clipboard calls. In a negative control the first context pasted text written by a second context. Running them exclusively in either order restored the expected text.

The first instrumented run exposed one failure in 1,211 cases. A modified click in Pagination opened a tab without the fixture query. The old runner left that tab unobserved. The new runner caught its missing fixture error in three individual checks. We supplied a local results page, preserved the modified click and verified an injected error there still failed. The original failure ID selected only this case through four replays. The next instrumented run passed all 1,211 cases.

We then checked three errors in the first document of separate new tabs. Page listeners caught an uncaught exception but missed an HTTP 418 and an inline console error. Observing each browser context from creation caught all three. Two adjacent controls passed. A server render that logged to the console and then threw also produced both diagnostics and one failed identity.

A final instrumented run passed all 1,211 cases. We saw 45 scenarios using SSR and 16 using the clipboard. One Popover scenario used both. The event streams verified that all 60 ran alone through cleanup and the remaining scenarios had no observed use of either shared resource.

### Additional controls

- Direct and public imports shared React and UI state. Three intentional query copies plus the normal import produced four different overlay registration functions. Dropping queries collapsed them to one. Changing UI and CSS without a build changed the next result. The ordered 90 style elements matched across page, iframe and shadow root. Separate controls inspected inline styles and CSSOM fallback rules in both directions.
- Late Markdown, fonts and JSX formatting remained interceptable. On both revisions one formatting case can revisit the same fragment without requesting the module again. We forced a fresh document for each visit separately and checked that a missing interception failed.
- Overlapping and subsequent contexts checked storage, cookies, media, direction and routes. A missing POST, stalled touch mount and early rejection during slow SSR exercised cancellation. An uncooperative wait stopped the run. Injected page, console, HTTP and server errors stayed with their cases.
- A synthetic catalog covered ambiguous and literal names, generated cases, incorrect parameters, injected Make flags, two simultaneous launches and interruption. A fast failure reached redirected stderr at 2.37 s while a slower neighbor ended at 4.07 s. Replaying two failures through both repairs preserved the first report. Truncated, stale, linked and incomplete reports were rejected. Cleanup, publication and process exit failures blocked replay.

## Reproduce the comparison

Use independent, disposable checkouts of both revisions with the [repository prerequisites](../README.md). From the repository root, select the measured commit or the commit that introduced this report if the change was squashed.

```sh
candidate=$(git rev-parse --verify --quiet 'b9f466c^{commit}' ||
  git log -1 --format=%H --diff-filter=A -- docs/verification-benchmarks.md)
git ls-tree "$candidate" -- Makefile apps/playground/test/browser apps/playground/vitest.config.mjs scripts/test-browser.sh | sha256sum
mkdir -p .artifacts/bench
git clone --local --no-checkout . .artifacts/bench/before
git clone --local --no-checkout . .artifacts/bench/after
git -C .artifacts/bench/before checkout --detach 528e36f
git -C .artifacts/bench/after checkout --detach "$candidate"
```

The runner inputs above hash to `c3b286f3c899ee3a7f62b8f84f200a1fa60b580c35ba6671a36d6da0734ca3bb`. If they or the shared inputs differ, establish a new comparison on matching product sources.

In each copy, record `git rev-parse HEAD HEAD^{tree}` and `git status --porcelain -uall` before and after each command. Verify that `packages/ui`, `apps/playground/src`, browser fixtures, the lockfile and Devkit match. Two suites need test infrastructure changes. The multipart receiver in `file-attachments` now supports cancellation and shutdown. A Ctrl+click in `pagination` opens a results URL that loses the fixture query. It now receives a local HTML document. All interactions, names and assertions are preserved. Keep the inputs fixed, including dynamic imports. Watch source directories for writes, removals and renames. Discard a run on any change or watcher overflow.

Use the same host, image and quotas. Record stdout and stderr separately from launch to exit. Start in each checkout with the following commands in a fresh shell. Run one command at a time and verify its exit status.

```sh
unset MAKEFLAGS GNUMAKEFLAGS MFLAGS MAKEOVERRIDES
make setup app= package=
make visual-setup
make test-browser
make test-browser
```

Repeat this pair in a second fresh checkout for each revision. Keep all outcomes and investigate unexpected failures. On the new version, follow with `make test-browser list=1` and the [short commands](#short-runs-and-worker-count). Use one checkout per revision to time the corresponding Make sequence below twice before capturing. Also run the four commands on the new version to isolate the effect of sharing a graph. To reproduce the three warm pairs, use the second combined run, then separate, separate, combined, combined, separate.

```sh
# Before
make --trace check app= package=
make --trace test app= package=
make --trace build app= package=
make --trace package app= package=ui

# After
make --trace check test build package app= package=

# Both
make visual item=button tab=states slice=roles family=all scheme=both out=roles.png
```

Compare component targets, outcomes, `packages/ui/release/package-receipt.json` and the names and hashes of unpacked files. Capture four times with different `out` names and compare the PNGs in `.artifacts/visual/`. Keep shared caches in place. For a local-store measurement use a fresh checkout with the same packages present in its pnpm store. Check the reuse and download counts printed by pnpm.

### Catalog and diagnostic sample

In a disposable copy of the baseline create `.artifacts/bench/` and put this in `.artifacts/bench/catalog.mjs`. Run `make exec app=playground command='node ../../.artifacts/bench/catalog.mjs' > .artifacts/bench/all.json`.

```js
import { globSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import process from 'node:process';

const cwd = resolve('test/browser/suites');
const pairs = [];
for (const file of globSync('**/*.browser.mjs', { cwd }).sort()) {
  const { default: suite } = await import(pathToFileURL(resolve(cwd, file)).href);
  for (const [name, run] of Object.entries(suite)) {
    if (typeof run !== 'function') throw Error(file);
    pairs.push([file.slice(0, -'.browser.mjs'.length), name]);
  }
}
process.stdout.write(JSON.stringify(pairs));
```

The ordered JSON without a final newline has SHA-256 `ae261a8126eddcc2846185affe983089da777c27ca59ac89a7d192d9fc677416`. Compare with `make test-browser list=1`. Baseline titles are unique. Match every old spec result back to its pair and verify order and counts. Check the new `START` stream in order and the outcome multiset against the same pairs. Reject any missing, repeated, skipped, canceled or unexpected case. Check exit status independently.

For the 45-case diagnostic sample preserve catalog order and take these **one-based** positions within each baseline suite. Freeze the resulting pairs before either measurement.

```text
button-light 1,9             button 1
editable-picker-shadow 1     file-attachments 1
form-authority 1,2,13        hover-preview-realms 1,3
overlay-realms 1,7           pagination 1,6,7,8
root-settings 1              styles 1,6,8
tags-input 1,4,5,7,9         textarea 8,11,12
tooltip-description 1        workbench-v3 7,12,13,17,25,55,66,71,72
workspace-navigation 1–7
```

The compact JSON array of these pairs has SHA-256 `41309a3cd0def4281040dfd959c3b4d48cfddc2a5bce8bb2ffbda488493018d6`. The old command has no focused mode. For diagnostic comparisons only, insert this adapter into both disposable runners after discovery. Supply the same `pairs` array from the frozen sample. For the two smaller selections on the old version use the exact one or seven pairs. Both versions already import `assert`.

```js
function subset(all, pairs) {
  const index = new Map(all.map(item => [JSON.stringify([item.suite, item.name]), item]));
  const cases = pairs.map(pair => index.get(JSON.stringify(pair)));
  assert.equal(index.size, all.length);
  assert(cases.length && cases.every(Boolean) && new Set(cases).size === cases.length);
  return cases;
}
```

In the old discovery loop record `{ suite: file.slice('suites/'.length, -'.browser.mjs'.length), name, run }` for each entry. Iterate `for (const { name, run: scenario } of subset(scenarios, pairs))` with the original test body. In the new runner set `selection.cases = subset(selection.cases, pairs)` and `selection.mode = 'FOCUSED'` before destructuring. Keep the server, startup and all other steps intact. Each sample uses a single invocation with one server and one Chromium. Remove the adapter for every delivery run.

On the measured profile only, compare `workers=1` and `workers=2` in the modified copy. For the four-worker pilot only, temporarily set the tested limit to four in `queue.mjs` and allow `request === '4'` under the same profile guard as two. The grouping-only trial predates the icon optimization and concurrent queue. Use the intermediate revision `a8de101` where available. To isolate the same change with the final runner, use `workers=1` and replace `...iconDependencies(root)` in `environment.mjs` with `include: ['@phosphor-icons/react', '@phosphor-icons/react/ssr']` in the disposable copy. This variation still includes the final queue. The last five new clipboard reservations and the results tab are outside this sample. Compare the selected identities and the start and outcome streams for each invocation. For the order check, reverse the array of 45 pairs and run one more time with two workers. For each timed selection, keep the first command and three repeats. Remove all instrumentation before measuring a full run with `make test-browser workers=1`.

### Resource accounting

This comparison used a Linux x86_64 host with Docker Engine 29.2.1, Compose 5.0.2, GNU Make 4.3, Devkit 0.5.1, Node 24.22.1, pnpm 12.21.0, Vite 8.3.5, Playwright Core 1.65.0 and headless Chromium 158.0.8127.18. Use the desktop image tag given by `DEVKIT_DESKTOP_RECIPE_HASH` in the checked-in toolchain. The effective cgroup v2 limits were 800000 µs per 100000 µs and 16 GiB. The Docker child reported unlimited CPU. Check the entire ancestor chain, process affinity and container limits.

For equivalent measurements on a host with delegated cgroups, use the following procedure with a separate monitor.

1. Reserve a fresh cgroup parent under Docker for each command. A temporary Docker CLI wrapper on `PATH` inserted `--cgroup-parent=<unique-group>` directly after `docker run`. Pass all other options through, including `--rm`. Keep the parent until all its children exit. For other drivers or Compose, confirm the placement of each container independently.
2. Start a monotonic timer immediately before invoking Make. Read stdout and stderr independently and timestamp incoming chunks. Stop at exit. Check that the group is empty. Read the change in its `cpu.stat` field `usage_usec` through this point, then remove the empty group. Add the difference in user and system CPU from `getrusage(RUSAGE_CHILDREN)` for the separate Make and launcher tree. For stage estimates, sample the parent counter and the Make process's own CPU ticks and those of reaped children in `/proc/<pid>/stat` at each `--trace` boundary. Charge startup to the first target. Count only the top container parent, including short-lived children. Exclude the monitor and shared Docker daemon. Confirm accounting with a short CPU-bound child and a disappearing container before collecting results.
3. Every 200 ms, sum `Pss:` from `/proc/<pid>/smaps_rollup` for live Make descendants and each container's process leaders, once per PID. On a threaded hierarchy intersect `cgroup.threads` with process leaders from `/proc`. Record the largest simultaneous sum, lost samples and reasons. Use `statvfs` via `/proc/<pid>/root` for the container's temporary filesystems. Compare `memory.events` before and after the command. Discard ambiguous results.
4. Avoid overlap between heavy commands. Count unrelated CPU activity separately, using the outer cgroup CPU delta minus command CPU. Leave shared caches in place. Repeat comparable runs when load, timing or failure rates make the decision uncertain.

| Checkout | Run | Free GiB | Other CPU cores | PSS samples | Missed reads | Peak tmp MiB |
| --- | --- | --- | --- | --- | --- | --- |
| Before 1 | cold | 12.1 | 2.60 | 20,355 | 189 | 20.38 |
| Before 1 | warm | 13.1 | 0.76 | 19,433 | 212 | 20.38 |
| Before 2 | cold | 19.3 | 0.53 | 19,825 | 79 | 20.38 |
| Before 2 | warm | 15.2 | 0.57 | 20,682 | 261 | 20.38 |
| After 1 | cold | 20.0 | 0.54 | 5,750 | 205 | 6.23 |
| After 1 | warm | 20.0 | 0.53 | 5,749 | 235 | 6.23 |
| After 2 | cold | 22.3 | 0.54 | 5,799 | 227 | 6.23 |
| After 2 | warm | 23.3 | 0.53 | 5,774 | 174 | 6.23 |

Free space was measured at command start. Other CPU is the mean number of cores used outside the measured process trees. Missed PSS reads occurred when individual processes exited. There were no permission failures. The container used a 128 MiB temporary filesystem and a 256 MiB shared-memory mount. No use of the latter was visible at this interval. All `memory.events` deltas, including `max`, `oom` and `oom_kill`, were zero. The sampled peaks cannot establish the remaining memory margin.

No other tasks used these checkouts. The capture step covering the shared Chromium installation lock and a probe launch took 0.97–1.02 s across eight frames, including any wait.
