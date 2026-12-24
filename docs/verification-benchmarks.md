# Verification measurements

For daily commands, see [Verification](verification.md). The [comparison](#reproduce-the-comparison) keeps product sources, host and quotas fixed. **Baseline** is the original runner at `528e36f`. **Updated** is the runner at `3b7145f`.

[Earlier runs](#intermediate-measurements) include the intermediate versions and their failures.

Pairs show **elapsed seconds / CPU seconds** unless labeled otherwise. Command times include Make startup, preflight, containers and cleanup. Peak memory is a [sampled estimate](#resource-accounting) of proportional set size (PSS).

[Short runs](#short-runs-and-worker-count) · [Delivery costs](#cost-of-a-full-verification) · [Make targets](#make-targets-and-captures) · [Code changes](#cost-of-a-code-change) · [Failure diagnosis](#time-to-diagnose-a-failure) · [Browser isolation](#browser-work-and-isolation) · [Method](#reproduce-the-comparison)

## Full Chromium

The updated `make test-browser` ran **3.52–3.73× faster cold and 3.23–3.90× faster warm**. CPU use fell 55.1–56.4% cold and 50.4–59.6% warm. Peak sampled PSS ranged from 14.3% lower to 2.6% higher. Each speedup divides the baseline time by the updated time. The ranges compare every updated run with both baseline runs in the same cache state.

**Cold** is the first run in a fresh, prepared checkout without local results or build products. **Warm** repeats on unchanged inputs. Each browser invocation starts Chromium and Vite with a new temporary directory. Each case gets a fresh context. OS caches can persist. Visual captures also retain their own Vite cache.

| Checkout | Run | Elapsed s | CPU s | Peak PSS MiB | Case p90 s | Failures |
| --- | --- | --- | --- | --- | --- | --- |
| Baseline 1 | cold | 4,093.6 | 7,906.6 | 2,702 | 6.83 | — |
| Baseline 1 | warm | 3,904.2 | 7,515.2 | 2,738 | 6.64 | — |
| Baseline 2 | cold | 3,982.5 | 7,781.3 | 2,995 | 6.72 | — |
| Baseline 2 | warm | 4,159.1 | 8,240.6 | 2,958 | 6.91 | — |
| Updated 1 | cold | 1,096.5 | 3,443.9 | 2,567 | 3.19 | — |
| Updated 1 | warm | 1,067.6 | 3,325.3 | 2,713 | 3.25 | — |
| Updated 2 | cold | 1,130.0 | 3,495.7 | 2,772 | 3.29 | — |
| Updated 2 | warm | 1,208.1 | 3,725.7 | 2,605 | 3.48 | — |

Case p90 is the 90th percentile of the durations printed by each runner. The elapsed and CPU totals cover the entire invocation.

Each command ran the same 1,211 scenarios in 119 suites exactly once. The updated runner and all five [intermediate versions](#intermediate-measurements) matched the independently expanded catalog in `list=1` and in start order, including all eight `styles` cases and their six generated names. Every start had one result. There were no skips, cancellations, automatic retries or infrastructure errors.

All four commands passed on both the baseline and the updated runner (4,844/4,844 cases each). The sample is too small to establish a change in failure rate.

The runner at `b9f466c` reported three failures in 4,844 attempts (0.062%). Two waits timed out and one assertion failed. Both commands in its first checkout failed. We investigated the [intermittent cases](#intermittent-cases), replayed each report explicitly and ran a second cold and warm pair on **both** revisions in new checkouts. All four of these commands passed.

We repeated both pairs after each subsequent change. Each of `7620c32`, `6a4d4d8` and `bc5f3a4` passed all four regular runs. A [separate probe](#observing-shared-state) exposed a timing issue when a second case ran concurrently. The runner at `aa68b0d` passed three of four full commands. Tooltip failed once in 4,844 first attempts (0.021%). Four explicit replays on unchanged inputs passed. The failure report stayed unchanged.

### Short runs and worker count

On the eight-CPU host the updated runner finished each of the two commands below in under 15 seconds on all four attempts. Listing all 1,211 cases took 2.1 seconds.

```sh
make test-browser scenario='Mounts fixtures that have no visible content'
make test-browser suite=workspace-navigation
```

The old command always ran the full catalog. Its short timings require the [diagnostic selector](#catalog-and-diagnostic-sample). Every selection executed exactly the requested cases. Repeats show the median and range of three commands. Memory is first and median repeat peak PSS.

The first two replay rows use the failed runs on `b9f466c`. Dialog covers an [instrumented pass](#observing-shared-state) on `7620c32`. We replayed Pagination after a repair. The other replay rows in this table used unchanged inputs.

| Check | First s / CPU s | Repeat s (range) | Repeat CPU s (range) | Peak MiB first / repeat |
| --- | --- | --- | --- | --- |
| Baseline, one | 9.7 / 32.5 | 7.3 (7.3–9.2) | 23.5 (23.5–29.3) | 1,387 / 1,453 |
| Updated, one | 14.5 / 46.1 | 11.5 (7.0–12.5) | 33.6 (20.2–48.3) | 1,445 / 1,505 |
| Baseline, seven | 14.9 / 44.4 | 16.2 (14.8–17.7) | 47.2 (43.5–51.5) | 1,608 / 1,634 |
| Updated, seven | 10.0 / 30.7 | 10.5 (10.0–11.2) | 32.8 (30.0–36.8) | 1,654 / 1,661 |
| Updated, 72 | 144.3 / 570.5 | 138.3 (132.6–140.6) | 536.2 (518.1–553.7) | 2,498 / 2,473 |
| Replay Toolbar + Tooltip | 9.0 / 25.8 | 9.0 (8.8–9.3) | 25.8 (24.2–26.1) | 1,755 / 1,755 |
| Replay Toast | 7.6 / 24.0 | 7.8 (7.3–8.3) | 25.9 (22.7–28.3) | 1,640 / 1,681 |
| Replay Dialog | 13.1 / 33.7 | 10.7 (8.1–13.0) | 30.0 (25.1–34.0) | 1,776 / 1,781 |
| Replay Tooltip (`aa68b0d`) | 9.5 / 27.0 | 8.7 (8.5–9.0) | 22.3 (22.0–23.5) | 1,503 / 1,562 |
| Pilot replay, Pagination | 7.4 / 23.4 | 10.0 (9.8–10.5) | 25.7 (25.3–26.7) | 1,493 / 1,454 |

Each row represents four successful invocations. The largest suite, `make test-browser suite=workbench-v3`, selected exactly 72 cases in each run. Its 138.3 s median on the updated runner illustrates why a one-minute goal applies to a single case or a small group.

The one-case repeat median exceeded the seven-case median in the first series. We checked the effect of run order using the two commands above in separate prepared checkouts. A and C selected one and seven on `bc5f3a4`. B and D did the same on the updated runner. We ran `ABDC`, `BCAD`, `CDBA` and `DACB`. All 64 cases passed. Time to first `START` varied from 2.4 to 4.8 s across the 16 commands.

On the updated runner the median and range across those four rounds were 8.31 (6.49–12.03) s for one and 12.05 (10.38–14.39) s for seven. One finished 2.36–3.89 s sooner in every round. The two versions produced identical icon entry modules for these sources. The timings do not establish a consistent change in single-case startup cost.

We selected the worker limit on a fixed sample including SSR, clipboard, Workbench and fixture tests. The pilot added icon optimization to UI grouping. We repeated the comparison after [improving popup and server error reporting](#observing-shared-state), after isolating Dialog and after each subsequent change. Four workers were a diagnostic experiment. The supported settings are one and two.

| Mixed sample (45) | First s / CPU s | Repeat s (range) | Repeat CPU s (range) | Peak MiB first / repeat |
| --- | --- | --- | --- | --- |
| Baseline | 133.7 / 284.8 | 144.7 (142.8–151.9) | 330.1 (312.4–342.9) | 2,448 / 2,465 |
| Updated, 1 worker | 78.5 / 151.7 | 78.8 (78.1–79.2) | 151.7 (151.4–152.0) | 2,309 / 2,247 |
| Updated, 2 workers | 58.8 / 145.2 | 61.7 (61.5–63.1) | 154.2 (153.7–159.9) | 2,320 / 2,367 |
| Updated, 4 workers | 55.0 / 148.6 | 70.4 (58.3–70.6) | 187.4 (158.9–194.3) | 2,465 / 2,465 |
| UI grouping only | 122.1 / 223.4 | 121.0 (113.8–125.9) | 216.6 (202.3–231.2) | 2,339 / 2,397 |
| Pilot, 1 worker | 93.9 / 194.6 | 80.0 (76.5–80.0) | 157.5 (149.3–158.5) | 2,069 / 1,981 |
| Pilot, 2 workers | 64.7 / 168.1 | 71.6 (61.0–73.3) | 186.3 (153.3–191.7) | 2,066 / 2,073 |
| Pilot, 4 workers | 63.5 / 180.9 | 69.8 (57.7–73.9) | 190.2 (166.0–205.5) | 2,232 / 2,240 |

Two workers were the lowest count to halve both the first sample time and the median repeat in the pilot and on `b9f466c`. On `b9f466c` two workers took 59% and 52% of the baseline CPU time respectively. Four cut 4.6 s on the first run but added 2.5 s, 31.8 CPU seconds and 174 MiB of peak PSS on the median repeat.

On the updated runner, one worker gave 1.70× on the first attempt and 1.84× on the median repeat. Two gave 2.27× and 2.35×, using 51% and 47% of baseline CPU respectively. On the median repeat four workers used 8.7 s more elapsed time and 33.2 CPU seconds more than two. Their peak PSS was 98 MiB higher. The full catalog is the acceptance workload.

All mixed samples passed, including a separate reverse-order run with two workers in each comparison (pilot 63.7 / 157.6, `b9f466c` 79.5 / 203.1, `aa68b0d` 62.1 / 158.4, `6a4d4d8` 60.7 / 151.8, `bc5f3a4` 69.1 / 180.2, updated 71.7 / 168.8). The event streams confirmed that six SSR and four clipboard cases ran alone through cleanup. In each parallel run 25 cases started while another was running.

To check sensitivity to execution order we ran the same 45 cases in [four additional rounds](#catalog-and-diagnostic-sample) with the baseline and all three worker counts. All 720 executions passed. Each row gives the median and range across the four rounds.

| Runner | Elapsed s | CPU s | Peak MiB | Speedup in the same round |
| --- | --- | --- | --- | --- |
| Baseline | 137.7 (129.3–153.2) | 300.9 (277.1–342.4) | 2,707 (2,652–2,738) | — |
| 1 worker | 85.6 (78.5–93.2) | 170.1 (151.9–187.7) | 2,284 (2,232–2,295) | 1.61 (1.41–1.95)× |
| 2 workers | 65.6 (60.9–69.5) | 158.2 (153.8–174.0) | 2,317 (2,238–2,325) | 2.02 (2.01–2.52)× |
| 4 workers | 67.1 (56.8–73.1) | 188.7 (155.2–201.0) | 2,430 (2,382–2,471) | 2.01 (1.86–2.70)× |

Two workers more than halved elapsed time in every round. Four finished sooner than two in two rounds and later in the other two. The median paired difference was 0.3 s longer with four. They used 1.3–39.8 more CPU seconds and 57–205 MiB more peak PSS in every round. We kept the two-worker limit and verified it on the full catalog. Four-worker measurements cover only the sample.

During the pilot, separate `make test-browser workers=1` full runs took 1,974.0 / 3,661.2 and 1,903.3 / 3,538.6, close to the 2× threshold. The first timed out in FloatingToolbar. The second passed (1/2 failed runs, 1/2,422 failed cases). Explicit replays passed in 8.6 s, then 10.2 s (10.0–10.5), leaving the failure report unchanged.

On `b9f466c` the full serial diagnostic passed twice (2,422/2,422). Cold took 1,972.2 / 3,681.2 with peak PSS of 2,608 MiB. Warm took 2,060.7 / 3,851.8 with 2,614 MiB. Across the two baselines, this was 2.02–2.08× faster cold and 1.89–2.02× faster warm. This missed the 2× target in one comparison.

With `workers=1` the runner at `aa68b0d` completed all 2,422 cases in two diagnostic runs with 1 failure. The cold run took 1,769.1 / 3,263.4 (2,552 MiB, 2.25–2.31×) and failed in FloatingToolbar. The warm run took 1,722.8 / 3,175.5 (2,522 MiB, 2.27–2.41×) and passed.

Four explicit `workers=1` replays of the cold report on unchanged inputs each selected the same case. All four passed. The first took 8.9 s and the other three 8.0 (7.3–8.1) s. The original report stayed unchanged.

Both full serial runs passed at `6a4d4d8` (1,730.5 / 3,193.8 cold and 1,801.4 / 3,349.7 warm). On `bc5f3a4` they passed in 1,886.1 / 3,541.5 cold and 1,969.4 / 3,676.3 warm, including one comparison below 2× (1.98× warm).

On the updated runner the serial cold run passed in 1,914.2 / 3,584.7 (2,895 MiB, 2.08–2.14×). The warm run took 1,927.7 / 3,577.2 (2,981 MiB, 2.03–2.16×) and failed at the [Dialog focus check](#intermittent-cases). This was one failure in 2,422 cases across the two commands. The failing case ran alone.

Four explicit `workers=1` replays of the same report each selected Dialog alone and passed on unchanged inputs. The first took 8.0 s and the remaining three took 7.6 (7.5–7.9) s. A separate full serial verification passed Dialog but timed out in FloatingToolbar (1,210/1,211 in 1,761.1 / 3,252.5, 2,917 MiB). All four replays of that report selected only FloatingToolbar. 3/4 passed, taking 8.60 s on the first attempt and 8.25 (7.60–12.79) s on the remaining three. The second replay hit the same timeout and produced a separate report. Both full-run reports stayed unchanged. The comparison below uses the original cold and warm runs.

One worker fell short of 2× in all mixed series. Two workers cleared 2× in every full comparison within the baseline CPU budget. In matching cache states they saved 12.0–14.3 minutes per full run over one worker. CPU time relative to one ranged from 7.0% lower to 4.2% higher. The default drops to one for lower or unconfirmed quotas.

### Lower CPU limits

We placed Make and its containers in one cgroup with `cpu.max` set to `100000 100000`. All optimized versions selected one worker and rejected `workers=2` before execution. Missing host limits, one-CPU affinity and simulated lower container quotas also selected one. Memory was not physically reduced.

An initial single-case probe on `b9f466c` hit the 20 s fixture readiness limit and exited with an error after 25.1 s. The explicit replay passed in 23.4 s. We then interleaved four independent runs on each of the first two revisions using the same native case. The baseline timed out three times in four (first command 26.5 s, repeats 25.6 s, range 25.5–25.8). The runner at `b9f466c` passed four in four (26.4 s, then 22.0 s, range 21.6–22.2). These measurements include startup and cleanup outside the readiness limit.

At `7620c32` the first attempt also timed out (30.6 s, throttled in 282 of 299 periods). The next three passed in 24.6, 19.5 and 27.0 s. Its explicit replay passed in 22.5 s. All four passed on `aa68b0d` (20.3 s, then 21.1 s, range 18.1–23.0).

All four attempts passed at `6a4d4d8` (23.0 s, then 19.9 s, range 19.1–20.5), at `bc5f3a4` (21.0 s, then 19.8 s, range 19.6–20.9) and on the updated runner. On the update the first took 15.4 s, followed by a median 13.8 (13.4–14.0) s.

Setting `RAYON_NUM_THREADS` to one or two in separate probes still produced two and one timeouts in four attempts respectively. Pinning the runner to one CPU passed four times with elapsed times from 16.6 to 28.6 s. We kept the original timeouts and left thread and CPU placement to the environment. Even serial startup can time out under heavy throttling.

## Cost of a full verification

These estimates sum measured commands run sequentially, excluding developer time. A successful delivery includes checks, Vitest, both builds, packaging, full Chromium and one six-preset frame. For Chromium we use the first successful result in each state. This was checkout 2 on `b9f466c` and checkout 1 everywhere else. Warm uses the first repeat for long commands and the median of three repeats for the frame.

The failure path adds one [failed full run](#time-to-diagnose-a-failure) and, on optimized versions, two focused commands to reproduce and confirm the repair. We assume diagnosis from the full log on the old version. Added costs are medians across three trials, including any unrelated failures.

There is one full browser run on the success path and two on the failure path. We used four separate Make invocations on the baseline and one combined invocation on each optimized version, reducing UI builds from four to one. The experiment changes only a browser assertion. A product fix can require additional checks.

| Revision | Run | First pass | With setup | Failure and fix | With setup |
| --- | --- | --- | --- | --- | --- |
| Baseline | cold | 4,744.4 / 9,170.7 | 4,754.1 / 9,181.9 | 8,778.5 / 17,065.6 | 8,788.2 / 17,076.8 |
| Baseline | warm | 4,500.4 / 8,723.6 | 4,510.2 / 8,734.9 | 8,534.5 / 16,618.5 | 8,544.3 / 16,629.8 |
| Updated | cold | 1,670.6 / 4,592.7 | 1,680.0 / 4,602.0 | 2,814.5 / 8,129.1 | 2,823.8 / 8,138.4 |
| Updated | warm | 1,603.7 / 4,402.9 | 1,613.0 / 4,412.2 | 2,747.5 / 7,939.4 | 2,756.9 / 7,948.7 |

The updated runner and combined Make command cut prepared verification from 79.1 to **27.8 minutes** cold and from 75.0 to **26.7 minutes** warm. The estimated savings are 64.8% and 64.4% of elapsed time and 49.9% and 49.5% of CPU respectively. With a controlled failure the estimates fell from 146.3 to 46.9 minutes cold and from 142.2 to 45.8 minutes warm. Substituting the second checkout's browser measurements with the other steps held fixed gives 28.4 minutes cold and 29.1 minutes warm for a successful prepared delivery.

For the two failed runs on `b9f466c`, adding the failed full command and one explicit replay to the successful route would bring the total to 2,896.9 / 8,422.3 cold and 2,811.6 / 8,199.6 warm. This is a separate estimate. It excludes investigation time.

On the second checkout of `aa68b0d` the cold run reported Tooltip on stderr at 440.5 s, 696.4 s before the replay command. Including the failed full run, one explicit replay and the successful cold path gives 2,803.7 / 8,219.0.

### Preparation and timing budgets

For the setup estimates we used a local store with all 289 packages, a local container image and a local Chromium installation. Only preparation used the network. The download rows started with an empty checkout store and used the same installed image and browser.

Checkouts 1 and 2 correspond to the [full Chromium runs](#full-chromium). The extra copies cover the other store condition. Each checkout was ready before the timed browser command. Totals and individual measurements are rounded independently.

| Checkout | Packages | `make setup` | `make visual-setup` | Total |
| --- | --- | --- | --- | --- |
| Baseline 1 | Local | 5.0 / 6.5 | 4.8 / 4.8 | 9.8 / 11.3 |
| Baseline extra | Download | 7.9 / 12.2 | 3.5 / 3.6 | 11.4 / 15.8 |
| Baseline 2 | Download | 10.2 / 10.4 | 3.6 / 3.6 | 13.8 / 14.0 |
| Updated extra | Local | 4.9 / 4.8 | 4.5 / 4.5 | 9.4 / 9.3 |
| Updated 1 | Download | 7.8 / 20.0 | 3.5 / 3.5 | 11.3 / 23.5 |
| Updated 2 | Download | 10.0 / 16.2 | 3.5 / 3.6 | 13.5 / 19.8 |

Across the four updated runs, 1,098 scenarios per run started alongside a neighbor. The 61 exclusive cases took 78.5–87.6 s in total per run. Holding printed case durations fixed, even perfect balancing between two workers has a lower bound of the exclusive time plus half the remaining case time. Actual elapsed times were 22.1–26.1 s above that bound, including all startup and cleanup. Queue balancing alone offers little room to reach 20 minutes.

The budgets below use the updated runner and keep all gates, eight CPUs and 16 GiB. Local figures assume a prepared checkout. CI estimates include local-cache setup and assume zero queueing. Actual CI capacity, queue times and image and browser downloads are unknown.

| Budget | Seconds left for full Chromium, cold / warm | Excess minutes for whole cycle, cold / warm |
| --- | --- | --- |
| Local 15 min | 326 / 364 | 12.8 / 11.7 |
| Local 20 min | 626 / 664 | 7.8 / 6.7 |
| CI 10 min | 17 / 55 | 18.0 / 16.9 |
| Release CI 20 min | 617 / 655 | 8.0 / 6.9 |

One way to test the 20-minute budget is to run full Chromium on one machine and the remaining gates on another, each with those quotas. With perfect overlap the browser alone on the first checkout would take 18.3 minutes cold and 17.8 warm before preparation. The second warm browser run alone took 20 min 8 s, already over budget. Reaching ten minutes would require further changes. These are local projections. No CI timings were measured.

## Make targets and captures

We timed target boundaries with `make --trace`. The baseline uses four separate commands. We ran both forms on the updated checkout. Rows sum all executions of a target, including container launches. Devkit records a snapshot for each top-level goal.

| Make target | Baseline cold | Baseline warm | Updated cold | Updated warm | Updated separate warm |
| --- | --- | --- | --- | --- | --- |
| `check/packages/ui` | 184.8 / 298.4 | 149.2 / 250.9 | 188.6 / 307.8 | 155.9 / 261.1 | 191.0 / 311.5 |
| `build/packages/ui` | 87.3 / 149.5 | 95.6 / 179.9 | 27.0 / 46.1 | 18.2 / 33.2 | 74.2 / 131.0 |
| `check-playground` | 264.6 / 413.6 | 243.0 / 382.7 | 242.1 / 391.1 | 257.2 / 405.1 | 203.7 / 333.8 |
| `test-playground` | 38.9 / 92.0 | 31.2 / 79.3 | 41.5 / 98.6 | 32.6 / 83.3 | 23.2 / 64.2 |
| `test/packages/ui` | 49.3 / 248.8 | 49.6 / 258.3 | 47.6 / 238.9 | 48.7 / 252.9 | 43.7 / 227.0 |
| `build-playground` | 4.4 / 12.2 | 10.4 / 30.3 | 5.3 / 15.9 | 5.4 / 14.2 | 4.3 / 10.6 |
| `package/packages/ui` | 4.8 / 7.3 | 4.2 / 6.2 | 4.0 / 5.9 | 5.4 / 7.8 | 4.8 / 7.1 |
| Devkit snapshots | 0.7 / 0.8 | 0.8 / 0.9 | 0.8 / 0.8 | 0.8 / 0.8 | 0.7 / 0.8 |
| Total | 635.0 / 1,222.6 | 584.1 / 1,188.5 | 556.8 / 1,105.1 | 524.3 / 1,058.3 | 545.6 / 1,086.0 |

All routes ran formatting, lint, both TypeScript configurations, Vitest, builds, distribution type checks, CSS, client and server entries, visualization checks, `publint` and `attw`. Playground passed 557 tests on the baseline and 647 on the update, including 90 runner tests. UI passed the same 775. The receipt and all 44 files matched, with archive SHA-256 `f8165ad4fd0c4c4010cbf5dd42a9058240c3233996efe33956599c79d933f571`. Peak sampled PSS was 2,179 / 2,167 MiB on the baseline and 2,133 / 2,195 MiB on the update, cold / warm. The separate warm run on the update peaked at 2,167 MiB.

On the updated checkout the separate invocations built UI four times. Combining the goals shared one build and saved 55.9 / 97.8 on that step. Across all four goals the saving was 21.3 / 27.7. In the same pair the two static checks together took 18.4 s longer on the combined route.

The warm comparison on `bc5f3a4` saved 53.5 / 92.9 for UI builds and 50.2 / 87.9 overall. Its playground suite passed 643 tests, including 86 for the runner.

The same comparison on `7620c32` gave 481.7 / 971.1 combined cold, 457.3 / 965.5 combined warm and 518.8 / 1,054.3 separate warm. The build alone saved 56.2 / 102.8 in the warm pair, with 61.5 / 88.8 saved overall.

On `aa68b0d` the combined command took 473.4 / 983.9 cold and 446.9 / 915.4 warm, against 489.4 / 1,012.5 separate warm. Playground passed 627 tests, including 70 for the runner.

To check repeatability, the comparison on `b9f466c` included three warm pairs. Its combined command took 545.2 / 1,095.3 cold and 468.5 / 951.9 warm with peak PSS of 2,147 and 2,185 MiB. This runner added 58 playground tests (615 total). The combined command went first, second and first in the respective pairs. All six graphs passed the same checks and produced the same archive and receipt. The table shows medians and ranges in seconds.

| Stage | Combined elapsed | Separate elapsed | Combined CPU | Separate CPU |
| --- | --- | --- | --- | --- |
| UI builds | 25.3 (19.3–26.4) | 92.0 (85.6–97.9) | 45.5 (33.5–48.9) | 166.6 (155.2–176.0) |
| Static checks | 410.8 (372.2–429.6) | 392.1 (378.4–417.4) | 668.9 (606.5–691.8) | 643.1 (620.5–672.0) |
| All four goals | 519.7 (468.5–549.6) | 582.7 (566.7–591.8) | 1,044.3 (951.9–1,098.9) | 1,173.5 (1,161.9–1,186.6) |

Sharing the UI build saved 66.3–71.5 elapsed seconds and 121.0–127.1 CPU seconds per pair. Static check time varied in both directions. The combined command saved 17.1–123.3 s overall (median 63.0) and 62.9–221.6 CPU seconds (median 142.3). These are paired differences. The shared build requires only a change in how Make is invoked.

### Repeated diagnostics and captures

The [iteration commands](verification.md#iterate) on unchanged files with a current package build gave these medians and ranges across three repeats on the baseline and `b9f466c`.

| Command | Baseline elapsed s | Baseline CPU s | `b9f466c` elapsed s | `b9f466c` CPU s |
| --- | --- | --- | --- | --- |
| Button Vitest | 9.8 (9.0–10.0) | 12.4 (11.6–12.6) | 6.8 (6.8–8.5) | 8.8 (8.7–10.7) |
| Button ESLint | 10.7 (10.3–10.8) | 18.8 (18.5–19.1) | 9.0 (8.8–9.3) | 16.1 (15.8–16.5) |
| StoryFrame Vitest | 4.7 (4.5–5.7) | 5.5 (5.4–6.2) | 3.6 (3.5–3.6) | 4.3 (4.3–4.4) |
| Inspector Vitest | 18.4 (17.7–18.8) | 23.9 (23.6–24.2) | 14.4 (14.1–15.3) | 19.0 (18.7–20.0) |
| One frame with preflight | 12.1 (12.1–14.0) | 19.9 (19.5–23.7) | 12.5 (12.2–12.5) | 20.5 (20.1–20.6) |
| `visual-setup` alone | 4.3 (4.3–4.9) | 4.3 (4.3–4.3) | 4.6 (3.8–4.7) | 4.5 (3.7–4.7) |

| Revision | First preflight | First render | Repeat preflight | Repeat render | Four frames total |
| --- | --- | --- | --- | --- | --- |
| Baseline | 3.7 / 3.8 | 12.2 / 37.7 | 3.6 / 3.7 | 8.5 / 16.2 | 54.0 / 104.5 |
| Updated | 4.5 / 4.4 | 12.7 / 39.2 | 3.6 / 3.7 | 8.2 / 15.6 | 53.0 / 102.2 |

The capture path was unchanged. Each render includes launch. Repeat columns show the median of the next three captures. The first frame on the updated checkout cost 17.3 / 43.6 including preflight. Repeats took 11.8 (11.7–12.3) elapsed seconds and 19.3 (19.2–20.0) CPU seconds. All 28 images (2880 × 2738) matched, SHA-256 `96a48a34875d86208e5ef18e3402baa756fb4cf12e8db89f5fc40e0ff4170cb0`.

## Cost of a code change

In a disposable copy with a current UI build, change the non-toggle branch of `aria-pressed` in `packages/ui/src/components/Button/Action.tsx` from `undefined` to `false`. Run the [Button unit, browser and inspector diagnostics](verification.md#iterate) before and after restoring the file. Also try the inspector before rebuilding. Time the first stack location separately from exit.

| Diagnostic | Baseline s / CPU s | `b9f466c` s / CPU s | Error at s, baseline / `b9f466c` |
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

The failure sites were `button.test.tsx:47`, `button.browser.mjs:42` and `unica.contract.test.tsx:231`. The unit, browser, rebuild and inspector commands took 50.3 / 85.4 on the baseline and 68.3 / 122.2 on `b9f466c`, excluding optional reproduction. They confirmed the repair in 48.1 / 84.6 and 71.6 / 129.9 respectively. The old browser timings require the diagnostic selector. A multi-step investigation can exceed a minute.

Changing the controls label in `StoryFrame.tsx` from `controls` to `buttons` failed `StoryFrame.test.tsx:75` after 3.4 s on the baseline and `b9f466c`. Both restored tests passed in 3.6 s.

One additional pass on `7620c32` took 49.4 / 84.8 to detect and 53.6 / 96.5 to confirm. The stale inspector again gave a false pass. The browser reported the Button stack after 7.2 s. StoryFrame failed in 5.0 s and passed after repair in 3.5 s. The later change at `aa68b0d` affects scheduling for Dialog only.

### Repeated edits

We repeated the entire edit three times each on the baseline and `b9f466c`, alternating which revision went first. Values are median seconds with ranges. Detection and confirmation each include the unit test, browser case, library build and inspector. The last three rows measure individual browser commands. The extra replay uses the same ID before restoring the file. The repaired case uses that ID again.

| Repeated diagnostic | Baseline elapsed | Baseline CPU | `b9f466c` elapsed | `b9f466c` CPU |
| --- | --- | --- | --- | --- |
| Detection, four commands | 56.9 (52.2–66.9) | 100.9 (97.5–120.9) | 72.8 (71.4–73.3) | 131.1 (124.0–133.4) |
| Confirmation, four commands | 66.3 (51.2–70.2) | 130.1 (92.7–133.3) | 67.0 (49.1–72.1) | 116.6 (88.5–131.0) |
| Failing browser case | 8.7 (8.5–11.7) | 31.8 (31.1–39.9) | 12.3 (12.2–12.7) | 40.7 (36.8–40.9) |
| Repaired browser case | 12.8 (9.4–13.7) | 46.2 (30.6–46.5) | 11.1 (8.5–13.2) | 32.1 (26.3–43.5) |
| Extra replay before repair | — | — | 11.3 (10.9–13.2) | 35.3 (32.3–38.0) |

In all six trials the stale inspector passed, all intended failures occurred and all repaired checks passed. The browser stack arrived in 8.6 s (8.5–11.6) before and 11.4 s (10.8–11.4) after. StoryFrame reported the broken label in 4.3 s (3.4–4.9) and 3.9 s (3.4–4.7) respectively.

The three commands outside Chromium took a median 48.4 s before and 60.1 s after during detection. Even the unchanged UI build varied. To check for timing effects we ran each step on both revisions back to back, reversing their order on alternate trials. The table shows medians and ranges in seconds for four warm pairs. The totals sum only each revision's own commands. All eight edits produced the expected three failures and three successful checks after repair.

| Same step run consecutively | Baseline elapsed | Baseline CPU | `b9f466c` elapsed | `b9f466c` CPU |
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

Two ESLint workers reduced elapsed time in this trial but increased CPU and peak PSS (1,687 to 3,013 MiB for UI, 1,874 to 3,612 for Playground). Linting the changed `src/components/Button/Action.tsx` alone took 6.3 s (6.1–6.7) and 7.6 s (7.3–10.3) on the baseline and `b9f466c` respectively, across three warm runs each.

We repeated the two ESLint configurations in three warm pairs per component. The default went first, second and first. All 12 commands passed. The medians and ranges below show faster completion with two workers at the cost of more memory on both targets and more CPU on UI. We kept the existing lint settings.

| ESLint | Elapsed s | CPU s | Peak PSS MiB |
| --- | --- | --- | --- |
| UI, default | 110.3 (92.1–117.7) | 176.8 (152.1–185.8) | 1,694 (1,670–1,717) |
| UI, two workers | 68.6 (61.7–68.9) | 212.0 (193.6–217.6) | 3,012 (3,001–3,047) |
| Playground, default | 153.5 (135.4–156.7) | 269.1 (239.4–276.6) | 1,903 (1,897–1,939) |
| Playground, two workers | 82.9 (75.6–86.6) | 269.4 (250.7–275.3) | 3,656 (3,534–3,677) |

A targeted check can miss transitive errors. In a separate copy, narrow the re-exported `ButtonTone` in `Button/index.ts` with `Exclude<Tone, 'danger'>`. The combined command passed UI checks, built UI and failed on the unchanged `button.examples.tsx:22` with TS2322. Make stopped with exit 2 before tests or packaging. Reusing checks based only on unchanged file contents would miss this dependency.

## Time to diagnose a failure

Use a disposable copy of each revision. For each of three independent trials, change only the expected `aria-pressed` value at `button.browser.mjs:42` from `null` to `'false'`. Run unfiltered to completion and check for a nonzero exit. On each optimized version, replay with `failed=` once before and once after restoring the original revision. Check the original report is unchanged.

Name and stack times start at Make launch and end when the recipient sees the Button result. The old reporter wrote the name to stdout and delayed the stack until the end. The optimized runners wrote the name and stack to stderr during execution. All three trials per revision are included.

| Series | Name at s | Stack at s | Full s / CPU s | Other failures | Peak MiB | Reproduce s / CPU s | Repaired s / CPU s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Baseline 1 | 748.7 | 3,822.3 | 3,822.5 / 7,285.5 | content-records | 3,036 | — | — |
| Baseline 2 | 801.7 | 4,033.9 | 4,034.1 / 7,894.9 | hover-preview | 2,994 | — | — |
| Baseline 3 | 803.2 | 4,041.5 | 4,041.7 / 7,932.9 | — | 2,837 | — | — |
| Updated 1 | 234.4 | 234.4 | 1,193.7 / 3,694.0 | — | 2,383 | 10.3 / 37.0 | 8.8 / 27.5 |
| Updated 2 | 227.2 | 227.2 | 1,131.3 / 3,509.0 | — | 2,773 | 6.2 / 13.5 | 6.3 / 14.0 |
| Updated 3 | 215.3 | 215.3 | 1,105.9 / 3,423.0 | — | 3,018 | 6.0 / 13.4 | 6.2 / 13.6 |

On the updated runner the median wait for the Button stack fell from **4,033.9 to 227.2 s** (215.3–234.4 on the update). The command to replay all failures appeared at 1,131.3 (1,105.9–1,193.7) s. The individual command arrived with the stack. Reproduction printed the stack after 5.6 (5.4–9.6) s and finished in 6.2 (6.0–10.3) s. Confirmation after repair took 6.3 (6.2–8.8) s. Each replay selected only Button and kept the original report unchanged.

The runner at `b9f466c` reduced median time to the stack from 4,033.9 (3,822.3–4,041.5) to 231.1 (230.9–232.9) s. It printed the replay command for the entire failure set only after verifying the final result, 1,212.7 (1,211.6–1,225.5) s from launch. Reproduction showed the stack after 10.6 (8.7–11.2) s and exited in 11.4 (9.4–12.0) s. Confirmation after the repair took 11.4 (8.3–11.8) s. Each trial selected Button alone on both replays and preserved the original report.

On `7620c32` the Button stack arrived after 220.8 s (218.7–226.3). The command for the full failure set followed after 1,138.8 s (1,126.1–1,160.4). Each replay selected Button alone. Reproduction showed the stack after 7.2 s (7.1–7.2) and exited in 7.8 s in all three trials to the nearest tenth. Confirmation took 7.8 s (7.4–8.1). All original reports remained unchanged.

The third trial at `6a4d4d8` caught a [FloatingToolbar timeout](#intermittent-cases), as in the first baseline trial. Each replay of that report selected both cases. Only Button failed before repair and both passed afterward.

In an earlier version, before the [new-tab and render diagnostics](#browser-work-and-isolation), both regular full runs passed in 1,240.1 / 3,866.2 and 1,198.0 / 3,702.8. Three additional injected failures on that version also identified Button alone (median stack time 208.1 s, range 201.8–222.4 s). We kept these trials separate and repeated verification on the corrected runner.

A passing replay checks the repaired case. The full command is still required on the corrected inputs.

### Intermittent cases

The three failures on `b9f466c` were also reproducible on the baseline. We kept the original scenarios, assertions and timeouts. The following diagnostic probes used separate copies and fresh browser contexts. They are outside the regular full-run counts.

- **FloatingToolbar** (`content-records.browser.mjs:453`). The test reads the expanded width before the component sees it through `ResizeObserver`. Setting 80px, auto and 80px within one delivery interval caused two timeouts in two probes on each revision. Waiting for the wide layout to be observed passed five in five.
- **Tooltip** (`hover-preview.browser.mjs:120`). Restoring visibility under a stationary cursor can send a trusted `pointerout` from a parent without an ID to the button. That starts a new 600 ms hover timer. Checking before it fires and moving the cursor after it fires reproduced the missing target ID on both versions.
- **Toast** (`toast.browser.mjs:714`). The installed clock keeps advancing during actions. Explicit steps use 1,900 + 3,800 ms of a 6,000 ms budget, leaving at most 300 ms for other active time. Adding a 380 ms delay reproduced the timeout on all nine trials across the old runner and both new worker settings. Pausing the clock before the same sequence passed all nine. Traces in both groups showed exactly 6,000 ms charged. The original full runs had no trace to establish the exact pointer sequence or scheduling delay.

We also invoked each unchanged function 24 times per configuration. FloatingToolbar timed out 7 times on the baseline, 3 times on `b9f466c` with one worker and 7 times with two. Tooltip and Toast passed all 72 attempts each. A further 24 Toast attempts alongside the same neighbor also passed.

After the additional serial failure we repeated the toolbar probe on the baseline and updated serial runner. With the original sequence and extra observer tracing we saw 3/14 timeouts on the baseline and 5/14 on the serial update. Combining the changes in one task reproduced the timeout twice on each. Waiting for delivery passed five times on each.

The same Tooltip assertion failed once in the full comparison on `aa68b0d`. We then ran `hover-preview` cases 2–4 as consecutive triples under unique names, four rotating batches of 24 triples per configuration. Tooltip passed 96/96 on the baseline, 96/96 with one worker and 96/96 with two on `aa68b0d`. In that last configuration every attempt overlapped a neighbor. Forcing only the middle case to run alone produced one failure in 96. This provides no evidence that isolation helps Tooltip.

**Dialog** (`dialog.browser.mjs:132`). Closing the nested Popover on Escape can leave focus on `body` until `IntersectionObserver` delivers the trigger's visibility. Holding that notification until the assertion reproduced the failure 12 times out of 12 across the baseline and both worker settings at `7620c32`. In all 12, focus then reached the expected trigger. Delivering it before the check passed all 12.

To measure contention we imported the first two Dialog functions into a temporary suite, alternating them under unique names for 24 pairs. We ran four batches per configuration, rotating the order of configurations. One configuration reserved the second case of each pair for exclusive execution. All failures were in the second scenario. It failed 1/96 times on the baseline, 3/96 times on `7620c32` with one worker and 25/96 with two. Running the second case alone in the two-worker queue brought this to 3/96. The updated runner waits for the queue to drain around this exact case. The timing dependency remains.

We repeated the visibility probe on the baseline and the updated serial runner. On each, holding the notification caused four failures and delivering it before the check passed all four. We then ran the same two unmodified Dialog functions in 16 pairs per batch, using all six orders of three configurations. The second case failed 3/96 times on the baseline, 4/96 on the updated serial runner and 1/96 with two workers and the reservation. It ran alone every time. The failed serial run had no observer trace to establish the exact notification time.

## Browser work and isolation

For a serial trace, use the [sample procedure](#catalog-and-diagnostic-sample) with these one-based positions in order. Record timestamps around each stage. The first mount includes work shared by later mounts.

```text
native 1,2 · workspace-navigation 1 · button-light 9 · overlay-realms 1
form-authority 13 · root-settings 1 · pagination 8 · textarea 12 · workbench-v3 12,13
```

| Stage, seconds | Baseline | Group UI only | Pilot with icons | `b9f466c` | `7620c32` |
| --- | --- | --- | --- | --- | --- |
| Discovery | 0.15 | 0.23 | 0.25 | 0.19 | 0.18 |
| Chromium launch through Vite listen | 0.21 | 0.22 | 0.51 | 0.34 | 0.33 |
| First native context and page | 0.12 | 0.17 | 0.07 | 0.08 | 0.07 |
| First mount including transformation | 5.03 | 6.72 | 4.15 | 4.51 | 3.65 |
| Next native context's first mount | 0.90 | 0.54 | 0.45 | 0.40 | 0.88 |
| Next navigation in that context | 0.89 | 0.36 | 0.20 | 0.29 | 0.34 |
| Navigation case actions / cleanup | 0.36 / 0.01 | 0.52 / 0.01 | 0.37 / 0.01 | 0.36 / 0.01 | 0.43 / 0.01 |
| Root settings SSR | 3.00 | 3.58 | 2.70 | 2.56 | 4.11 |
| Workbench cases 12 / 13 | 7.92 / 4.95 | 8.39 / 4.99 | 4.21 / 2.50 | 3.99 / 2.47 | 6.75 / 3.47 |
| Entire command, elapsed / CPU | 36.6 / 88.2 | 38.0 / 84.5 | 26.1 / 57.2 | 24.6 / 60.3 | 33.6 / 69.6 |

### Client requests

In separate serial probes we opened three fresh contexts in the order below. All four runs per revision gave the same counts and sizes to the precision shown. Sizes are decimal MB. Arrows compare the baseline with `7620c32`. The updated runner uses the same delivery code.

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

An instrumented run on `b9f466c` passed all 1,211 cases. We saw 45 scenarios using SSR and 16 using the clipboard. One Popover scenario used both. The event streams verified that all 60 ran alone through cleanup and the remaining scenarios had no observed use of either shared resource.

At `7620c32` one such pass failed in Dialog (1/1,211, 1,135.1 / 3,548.8). Four explicit single-case replays passed on unchanged inputs. A second instrumented pass was clean (1,150.9 / 3,559.8). Both runs kept all 60 resource users exclusive. These extra runs are separate from the unmodified comparisons.

The instrumented passes on `aa68b0d` (1,049.8 / 3,251.1), `6a4d4d8` (1,049.0 / 3,254.1), `bc5f3a4` (1,133.9 / 3,509.3) and the updated runner (1,140.7 / 3,525.2) each passed all 1,211 cases. We again observed 46 renders in 45 cases and 16 clipboard users, with one overlap. We verified all 61 exclusive intervals, including Dialog, in all four passes and across their regular two-worker runs. Each starts after the preceding work completes and ends before the next start.

### Additional controls

- Direct and public imports shared React and UI state. Three intentional query copies plus the normal import produced four different overlay registration functions. Dropping queries collapsed them to one. Changing UI and CSS without a build changed the next result. The ordered 90 style elements matched across page, iframe and shadow root. Separate controls inspected inline styles and CSSOM fallback rules in both directions.
- Late Markdown, fonts and JSX formatting remained interceptable. On the baseline and the updated runner, one formatting case can revisit the same fragment without requesting the module again. We forced a fresh document for each visit separately and checked that a missing interception failed.
- Overlapping and subsequent contexts checked storage, cookies, media, direction and routes. A missing POST, stalled touch mount and early rejection during slow SSR exercised cancellation. An uncooperative wait stopped the run. Injected page, console, HTTP and server errors stayed with their cases.
- A synthetic catalog covered ambiguous and literal names, generated cases, incorrect parameters, injected Make flags, two simultaneous launches and interruption. On the updated runner a fast failure reached redirected stderr at 2.645 s while a slower neighbor ended at 4.349 s. Replaying two failures through both repairs preserved the first report. Truncated, stale, linked and incomplete reports were rejected. Cleanup, publication and process exit failures blocked replay.
- On `7620c32`, removing a picker or suppressing an image request failed only the affected case. The next case ran. Breaking receiver shutdown, even after a timeout, stopped the queue without a replay. Four injected failures left five handlers waiting on the earlier runner and zero after the update. A named icon import in a shared browser module outside the fixture directory rendered correctly.
- We registered the Stepper test factory itself and then wrapped it to return the test function. Both mistakes used to pass without checking any presets. The updated runner caught both. Each report selected just the repaired case covering all six presets. Malformed selectors such as `suite:button`, `-list=1` and `-workers=1` and ambiguous Unicode names failed before execution.
- We imported a named icon from a shared `.mts` module using both `.mjs` and `.mts` specifiers. Both worked. For `.ts`, `.tsx`, `.mts`, `.js`, `.jsx` and `.mjs` sources, direct and public imports returned the same object. Adding a query returned a different object in each case.
- With a request held across page closure, we checked the Playwright handler and the test callback. Early failure previously left the handler waiting. Aborting each held route let the next case start with no active handlers. Both replays selected only the repaired case.
- We imported `AcornIcon` through `/ssr`, `/dist/ssr` and `/dist/ssr/index` alongside existing SSR icon imports. Named and namespace imports rendered the expected SVG in all six cases.

## Reproduce the comparison

Use independent, disposable checkouts of the baseline and the updated version with the [repository prerequisites](../README.md). From the repository root, select the measured commit or the last revision of this report if the branch was squashed or rebased. Check the runner hash before timing either version.

```sh
candidate=$(git rev-parse --verify --quiet '3b7145f^{commit}' ||
  git log -1 --format=%H -- docs/verification-benchmarks.md)
git ls-tree "$candidate" -- Makefile apps/playground/test/browser apps/playground/vitest.config.mjs scripts/test-browser.sh | sha256sum
mkdir -p .artifacts/bench
git clone --local --no-checkout . .artifacts/bench/before
git clone --local --no-checkout . .artifacts/bench/after
git -C .artifacts/bench/before checkout --detach 528e36f
git -C .artifacts/bench/after checkout --detach "$candidate"
```

Verify the runner inputs against the SHA-256 below. If a revision is unavailable, use a checkout with the same inputs. Establish a new baseline if the product or test corpus differs.

| Runner | SHA-256 of Git entries |
| --- | --- |
| `b9f466c` | `c3b286f3c899ee3a7f62b8f84f200a1fa60b580c35ba6671a36d6da0734ca3bb` |
| `7620c32` | `923acf5de51930b3ea6c5a4cc39f305f8f546c5f073ac5b9c34b0f34ffc8f325` |
| `aa68b0d` | `7eba96443c63bd62a19b844c2827755bfe7e00da5bc2429e558e937488fb9d91` |
| `6a4d4d8` | `b2307841dbfa074cd443311f2b5934a668297b469747af9db410b1052974e0e2` |
| `bc5f3a4` | `1995f3b251e7c3b174cf099a6bd2fcaeb732036fb5d8a93b7b0d26eeb17574a1` |
| `3b7145f` | `cf0244065ae1313f9a31114471f0525e2007b3dd658049d95410a7fff5dd2e66` |

In each copy, record `git rev-parse HEAD HEAD^{tree}` and `git status --porcelain -uall` before and after each command. Verify that `packages/ui`, `apps/playground/src`, browser fixtures, the lockfile and Devkit match. Keep inputs fixed, including dynamic imports. Watch source directories for writes, removals and renames. Discard a run on any change or watcher overflow.

Seven suites have infrastructure changes. We compared calls in source order using the TypeScript parser. All 778 assertion calls and 1,091 selected interaction and wait calls in those files matched the baseline.

- The multipart receiver in `file-attachments` now supports cancellation and shutdown. A Ctrl+click in `pagination` opens a results URL that loses the fixture query. It now receives a local HTML document.
- `alert-workbench`, `document-tabs`, `file-attachments` and `workbench-v3` pair event waits with their actions. `workbench-v3`, `skeleton` and `avatar-image` release held routes when a page closes. Image waits support cancellation.

The documentation index is 82 bytes longer. The Alert scenario offers it twice as an invalid file to a YAML-only picker. Both versions reject it by extension and retain the same YAML bytes.

Use the same host, image and quotas. Record stdout and stderr separately from launch to exit. Start in each checkout with the following commands in a fresh shell. Run one command at a time and verify its exit status.

```sh
unset MAKEFLAGS GNUMAKEFLAGS MFLAGS MAKEOVERRIDES
make setup app= package=
make visual-setup
make test-browser
make test-browser
```

Repeat this pair in a second fresh checkout for each revision. Keep all outcomes and investigate unexpected failures. On the updated checkout, follow with `make test-browser list=1` and the [short commands](#short-runs-and-worker-count). Use one checkout per revision to time the corresponding Make sequence below twice before capturing. Then run the separate commands once on the updated checkout to isolate the effect of sharing a graph. To reproduce the three warm pairs on `b9f466c`, use the second combined run, then separate, separate, combined, combined, separate.

```sh
# Baseline
make --trace check app= package=
make --trace test app= package=
make --trace build app= package=
make --trace package app= package=ui

# Updated or intermediate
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

The compact JSON array of these pairs has SHA-256 `41309a3cd0def4281040dfd959c3b4d48cfddc2a5bce8bb2ffbda488493018d6`. The old command has no focused mode. For diagnostic comparisons only, insert this adapter into both disposable runners after discovery. Supply the same `pairs` array from the frozen sample. For the two smaller selections on the old version use the exact one or seven pairs. Both versions already import `assert`. The measured adapter also logged the selected pairs once and labeled the filter `diagnostic manifest`.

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

On the measured eight-CPU profile, compare `workers=1` and `workers=2` in the modified copy. For a four-worker diagnostic, temporarily set the tested limit to four in `queue.mjs` and allow `request === '4'` under the same profile guard as two.

The grouping-only trial predates the icon optimization and concurrent queue. Use `a8de101` where available. To isolate the same change with the final runner, use `workers=1` and replace `...iconDependencies(root)` in `environment.mjs` with `include: ['@phosphor-icons/react', '@phosphor-icons/react/ssr']` in the disposable copy. This variation still includes the final queue. The five additional clipboard reservations, the results tab and the Dialog focus check are outside this sample.

Compare selected identities and the start and outcome streams. For each worker count, keep the first command and three repeats. Reverse the array of 45 pairs and run once more with two workers.

For the additional four rounds, use the original order of pairs. Use a fresh prepared checkout per revision and run one command per condition per round. Let `A` denote the baseline and each digit denote the worker count on the update. Run `A142`, `12A4`, `241A` and `4A21` in sequence. Each condition occupies each position once and directly precedes every other condition once within a round. Compute speedups and paired differences within each round before taking medians. Remove all instrumentation before measuring a full run with `make test-browser workers=1`.

### Resource accounting

This comparison used a Linux x86_64 host with Docker Engine 29.2.1, Compose 5.0.2, GNU Make 4.3, Devkit 0.5.1, Node 24.22.1, pnpm 12.21.0, Vite 8.3.5, Playwright Core 1.65.0 and headless Chromium 158.0.8127.18. Use the desktop image tag given by `DEVKIT_DESKTOP_RECIPE_HASH` in the checked-in toolchain. The effective cgroup v2 limits were 800000 µs per 100000 µs and 16 GiB. The Docker child reported unlimited CPU. Check the entire ancestor chain, process affinity and container limits.

For equivalent measurements on a host with delegated cgroups, use the following procedure with a separate monitor.

1. Reserve a fresh cgroup parent under Docker for each command. A temporary Docker CLI wrapper on `PATH` inserted `--cgroup-parent=<unique-group>` directly after `docker run`. Pass all other options through, including `--rm`. Keep the parent until all its children exit. For other drivers or Compose, confirm the placement of each container independently.
2. Start a monotonic timer immediately before invoking Make. Read stdout and stderr independently and timestamp incoming chunks. Stop at exit. Check that the group is empty. Read the change in its `cpu.stat` field `usage_usec` through this point, then remove the empty group. Add the difference in user and system CPU from `getrusage(RUSAGE_CHILDREN)` for the separate Make and launcher tree. For stage estimates, sample the parent counter and the Make process's own CPU ticks and those of reaped children in `/proc/<pid>/stat` at each `--trace` boundary. Charge startup to the first target. Count only the top container parent, including short-lived children. Exclude the monitor and shared Docker daemon. Confirm accounting with a short CPU-bound child and a disappearing container before collecting results.
3. Every 200 ms, sum `Pss:` from `/proc/<pid>/smaps_rollup` for live Make descendants and each container's process leaders, once per PID. On a threaded hierarchy intersect `cgroup.threads` with process leaders from `/proc`. Record the largest simultaneous sum, lost samples and reasons. A short-lived process can finish between samples even when its CPU is fully counted. Use `statvfs` via `/proc/<pid>/root` for the container's temporary filesystems. Compare `memory.events` before and after the command. Discard ambiguous results.
4. Avoid overlap between heavy commands. Count unrelated CPU activity separately, using the outer cgroup CPU delta minus command CPU. Leave shared caches in place. Repeat comparable runs when load, timing or failure rates make the decision uncertain.

| Checkout | Run | Free GiB | Other CPU cores | PSS samples | Missed reads | Peak tmp MiB |
| --- | --- | --- | --- | --- | --- | --- |
| Baseline 1 | cold | 12.1 | 2.60 | 20,355 | 189 | 20.38 |
| Baseline 1 | warm | 13.1 | 0.76 | 19,433 | 212 | 20.38 |
| Baseline 2 | cold | 19.3 | 0.53 | 19,825 | 79 | 20.38 |
| Baseline 2 | warm | 15.2 | 0.57 | 20,682 | 261 | 20.38 |
| Updated 1 | cold | 13.6 | 0.52 | 5,458 | 213 | 6.23 |
| Updated 1 | warm | 13.6 | 0.50 | 5,316 | 151 | 6.23 |
| Updated 2 | cold | 13.3 | 0.52 | 5,617 | 100 | 6.23 |
| Updated 2 | warm | 10.5 | 0.54 | 6,003 | 135 | 6.23 |

Free space was measured at command start. Other CPU is the mean number of cores used outside the measured process trees. Missed PSS reads occurred when individual processes exited. There were no permission failures. The container used a 128 MiB temporary filesystem and a 256 MiB shared-memory mount. No use of the latter was visible at this interval. All `memory.events` deltas, including `max`, `oom` and `oom_kill`, were zero. The sampled peaks cannot establish the remaining memory margin.

Background CPU was higher during the first cold baseline. Comparing the second baseline separately with the updated cold runs gives 3.52–3.63×. These figures describe this machine and workload. The differences between adjacent optimized versions also include changes in load.

No other tasks used these checkouts. The capture step covering the shared Chromium installation lock and a probe launch took 0.90–1.54 s across all 28 frames, including any wait.

## Intermediate measurements

`b9f466c` included source delivery, concurrency and diagnostics. `7620c32` tightened discovery, cleanup and icon import handling. `aa68b0d` isolated one [Dialog focus check](#intermittent-cases). `6a4d4d8` caught ambiguous selectors and scenarios that returned an uncalled test function. `bc5f3a4` rejected dashed browser options and matched the six client module extensions in both optimizations. The updated runner also finishes held routes on page closure and combines icon names by resolved file. The links return to the baseline and updated results. Pairs are elapsed seconds / CPU seconds.

**[Chromium](#full-chromium)**

| Checkout | Run | Elapsed s | CPU s | Peak PSS MiB | Case p90 s | Failures |
| --- | --- | --- | --- | --- | --- | --- |
| `b9f466c` 1 | cold | 1,155.6 | 3,592.2 | 3,019 | 3.23 | FloatingToolbar, Tooltip |
| `b9f466c` 1 | warm | 1,160.2 | 3,584.8 | 3,000 | 3.26 | Toast |
| `b9f466c` 2 | cold | 1,171.2 | 3,666.8 | 3,092 | 3.23 | — |
| `b9f466c` 2 | warm | 1,162.8 | 3,618.3 | 2,994 | 3.38 | — |
| `7620c32` 1 | cold | 1,111.5 | 3,425.3 | 2,572 | 3.11 | — |
| `7620c32` 1 | warm | 1,152.3 | 3,564.6 | 2,432 | 3.27 | — |
| `7620c32` 2 | cold | 1,163.8 | 3,602.7 | 2,529 | 3.26 | — |
| `7620c32` 2 | warm | 1,125.0 | 3,518.8 | 2,703 | 3.24 | — |
| `aa68b0d` 1 | cold | 1,168.4 | 3,630.4 | 2,512 | 3.30 | — |
| `aa68b0d` 1 | warm | 1,177.3 | 3,649.1 | 2,568 | 3.29 | — |
| `aa68b0d` 2 | cold | 1,136.9 | 3,536.0 | 2,678 | 3.30 | Tooltip |
| `aa68b0d` 2 | warm | 1,133.4 | 3,505.2 | 2,687 | 3.23 | — |
| `6a4d4d8` 1 | cold | 1,083.5 | 3,347.5 | 2,836 | 3.06 | — |
| `6a4d4d8` 1 | warm | 1,079.2 | 3,353.0 | 2,803 | 3.14 | — |
| `6a4d4d8` 2 | cold | 1,068.6 | 3,335.5 | 2,744 | 3.16 | — |
| `6a4d4d8` 2 | warm | 1,075.5 | 3,325.4 | 2,589 | 3.02 | — |
| `bc5f3a4` 1 | cold | 1,112.2 | 3,454.3 | 2,716 | 3.21 | — |
| `bc5f3a4` 1 | warm | 1,110.8 | 3,415.0 | 2,972 | 3.19 | — |
| `bc5f3a4` 2 | cold | 1,198.7 | 3,737.2 | 2,882 | 3.43 | — |
| `bc5f3a4` 2 | warm | 1,146.6 | 3,560.6 | 3,021 | 3.22 | — |

**[Short runs](#short-runs-and-worker-count)**

| Check | First s / CPU s | Repeat s (range) | Repeat CPU s (range) | Peak MiB first / repeat |
| --- | --- | --- | --- | --- |
| `b9f466c`, one | 10.1 / 30.0 | 7.7 (7.5–8.3) | 24.8 (24.7–27.5) | 1,639 / 1,644 |
| `7620c32`, one | 7.7 / 26.7 | 6.6 (6.6–7.2) | 19.2 (18.9–24.6) | 1,474 / 1,539 |
| `aa68b0d`, one | 7.4 / 24.7 | 6.9 (6.8–7.0) | 22.0 (19.6–22.6) | 1,625 / 1,615 |
| `6a4d4d8`, one | 7.4 / 26.9 | 7.5 (7.3–8.2) | 26.5 (24.0–27.1) | 1,398 / 1,401 |
| `b9f466c`, seven | 9.7 / 28.8 | 10.2 (10.2–12.0) | 32.1 (31.7–36.3) | 1,809 / 1,803 |
| `7620c32`, seven | 10.8 / 29.4 | 9.6 (9.5–12.5) | 28.4 (28.2–37.7) | 1,669 / 1,663 |
| `aa68b0d`, seven | 9.6 / 28.9 | 10.0 (9.5–10.4) | 30.3 (28.6–31.7) | 1,738 / 1,733 |
| `6a4d4d8`, seven | 10.1 / 31.8 | 10.2 (9.6–10.3) | 32.0 (29.0–35.3) | 1,553 / 1,533 |
| `b9f466c`, 72 | 141.2 / 566.5 | 142.7 (138.1–152.2) | 567.5 (545.7–590.9) | 2,345 / 2,291 |
| `7620c32`, 72 | 122.3 / 481.7 | 130.9 (122.8–133.7) | 517.2 (481.6–519.2) | 2,476 / 2,523 |
| `aa68b0d`, 72 | 131.8 / 519.1 | 127.2 (125.5–132.5) | 496.6 (495.0–524.1) | 2,572 / 2,582 |
| `6a4d4d8`, 72 | 123.8 / 492.3 | 129.6 (129.2–130.7) | 514.2 (510.4–519.8) | 2,310 / 2,338 |
| `bc5f3a4`, one | 7.4 / 23.8 | 7.4 (7.3–7.6) | 23.5 (22.9–24.4) | 1,624 / 1,686 |
| `bc5f3a4`, seven | 10.8 / 31.8 | 10.6 (10.4–10.7) | 32.1 (32.0–33.6) | 1,802 / 1,849 |
| `bc5f3a4`, 72 | 126.1 / 499.5 | 150.7 (136.6–157.3) | 590.8 (537.1–594.2) | 2,580 / 2,548 |

**[Worker count](#short-runs-and-worker-count)**

| Mixed sample (45) | First s / CPU s | Repeat s (range) | Repeat CPU s (range) | Peak MiB first / repeat |
| --- | --- | --- | --- | --- |
| `b9f466c`, 1 worker | 81.9 / 164.3 | 83.6 (81.0–95.3) | 171.2 (167.8–198.8) | 1,833 / 1,899 |
| `b9f466c`, 2 workers | 64.9 / 168.9 | 67.4 (65.1–77.7) | 170.7 (165.5–205.6) | 1,893 / 1,944 |
| `b9f466c`, 4 workers | 60.4 / 173.0 | 69.9 (69.9–73.0) | 202.4 (201.3–209.5) | 2,079 / 2,118 |
| `aa68b0d`, 1 worker | 76.3 / 159.7 | 77.6 (76.3–78.9) | 154.4 (150.3–158.6) | 1,888 / 1,879 |
| `aa68b0d`, 2 workers | 61.1 / 155.8 | 60.5 (57.9–61.9) | 157.9 (149.8–160.6) | 1,922 / 1,920 |
| `aa68b0d`, 4 workers | 54.7 / 154.4 | 56.1 (55.6–56.1) | 155.1 (152.9–157.3) | 2,074 / 2,102 |
| `6a4d4d8`, 1 worker | 78.3 / 162.0 | 78.8 (77.4–79.0) | 154.2 (152.0–156.6) | 2,061 / 2,048 |
| `6a4d4d8`, 2 workers | 60.7 / 154.3 | 58.9 (58.4–64.0) | 151.4 (149.3–168.9) | 2,091 / 2,105 |
| `6a4d4d8`, 4 workers | 54.9 / 154.8 | 56.6 (55.4–56.6) | 153.6 (152.5–156.1) | 2,130 / 2,216 |
| `bc5f3a4`, 1 worker | 88.7 / 178.3 | 85.8 (84.8–87.0) | 169.4 (169.2–177.9) | 2,135 / 2,064 |
| `bc5f3a4`, 2 workers | 70.3 / 179.5 | 70.3 (62.1–74.8) | 184.3 (153.7–189.2) | 2,121 / 2,091 |
| `bc5f3a4`, 4 workers | 58.1 / 162.0 | 58.0 (56.1–59.7) | 163.1 (160.8–165.5) | 2,238 / 2,284 |

**[Order control](#short-runs-and-worker-count)**

In the first mixed series on `bc5f3a4`, two workers accelerated the first command by 1.90× and the median repeat by 2.06×. All 720 executions passed in the balanced comparison below. The median paired saving for four over two was 5.3 s, with 92–168 MiB more peak PSS in every round. CPU rose in two of four rounds.

| Runner | Elapsed s | CPU s | Peak MiB | Speedup in the same round |
| --- | --- | --- | --- | --- |
| Baseline | 128.3 (125.9–130.9) | 277.6 (267.3–283.9) | 2,561 (2,457–2,617) | — |
| 1 worker | 80.7 (76.2–88.2) | 161.3 (150.5–175.0) | 2,040 (1,897–2,171) | 1.58 (1.48–1.67)× |
| 2 workers | 61.4 (60.3–62.8) | 155.6 (151.4–161.6) | 2,103 (2,011–2,211) | 2.08 (2.02–2.17)× |
| 4 workers | 56.4 (52.9–58.8) | 154.5 (149.0–160.9) | 2,259 (2,151–2,304) | 2.28 (2.23–2.38)× |

**[Delivery](#cost-of-a-full-verification)**

| Revision | Run | First pass | With setup | Failure and fix | With setup |
| --- | --- | --- | --- | --- | --- |
| `b9f466c` | cold | 1,732.3 / 4,804.4 | 1,740.5 / 4,811.6 | 2,966.7 / 8,637.9 | 2,974.8 / 8,645.2 |
| `b9f466c` | warm | 1,643.8 / 4,590.7 | 1,651.9 / 4,598.0 | 2,878.2 / 8,424.3 | 2,886.3 / 8,431.5 |
| `7620c32` | cold | 1,608.1 / 4,431.1 | 1,616.2 / 4,438.9 | 2,762.8 / 8,031.0 | 2,770.9 / 8,038.8 |
| `7620c32` | warm | 1,621.7 / 4,549.6 | 1,629.8 / 4,557.4 | 2,776.4 / 8,149.5 | 2,784.5 / 8,157.3 |
| `aa68b0d` | cold | 1,657.3 / 4,656.0 | 1,665.5 / 4,664.1 | 2,729.4 / 7,975.5 | 2,737.7 / 7,983.6 |
| `aa68b0d` | warm | 1,636.0 / 4,583.9 | 1,644.3 / 4,592.1 | 2,708.1 / 7,903.4 | 2,716.4 / 7,911.6 |
| `6a4d4d8` | cold | 1,539.8 / 4,305.9 | 1,548.0 / 4,314.2 | 2,625.4 / 7,661.4 | 2,633.5 / 7,669.7 |
| `6a4d4d8` | warm | 1,549.4 / 4,302.1 | 1,557.6 / 4,310.4 | 2,635.0 / 7,657.7 | 2,643.2 / 7,666.0 |
| `bc5f3a4` | cold | 1,585.8 / 4,431.5 | 1,593.3 / 4,438.9 | 2,750.7 / 8,061.2 | 2,758.2 / 8,068.6 |
| `bc5f3a4` | warm | 1,570.1 / 4,354.4 | 1,577.6 / 4,361.8 | 2,735.0 / 7,984.1 | 2,742.5 / 7,991.5 |

**[Preparation](#preparation-and-timing-budgets)**

| Checkout | Packages | `make setup` | `make visual-setup` | Total |
| --- | --- | --- | --- | --- |
| `b9f466c` extra | Local | 4.6 / 3.6 | 3.6 / 3.7 | 8.2 / 7.3 |
| `b9f466c` 1 | Download | 9.4 / 10.5 | 3.5 / 3.6 | 12.9 / 14.0 |
| `b9f466c` 2 | Download | 12.0 / 13.8 | 4.5 / 4.6 | 16.5 / 18.4 |
| `7620c32` extra | Local | 4.7 / 4.3 | 3.5 / 3.5 | 8.2 / 7.8 |
| `7620c32` 1 | Download | 9.9 / 17.4 | 3.5 / 3.5 | 13.4 / 20.9 |
| `7620c32` 2 | Download | 13.5 / 22.2 | 5.9 / 3.9 | 19.3 / 26.1 |
| `aa68b0d` extra | Local | 4.0 / 3.9 | 4.2 / 4.2 | 8.3 / 8.2 |
| `aa68b0d` 1 | Download | 9.4 / 14.2 | 3.6 / 3.6 | 13.0 / 17.9 |
| `aa68b0d` 2 | Download | 8.9 / 13.6 | 3.6 / 3.7 | 12.5 / 17.3 |
| `6a4d4d8` extra | Local | 4.7 / 4.7 | 3.5 / 3.6 | 8.1 / 8.3 |
| `6a4d4d8` 1 | Download | 7.5 / 13.0 | 3.4 / 3.5 | 10.9 / 16.5 |
| `6a4d4d8` 2 | Download | 9.5 / 16.8 | 3.5 / 3.6 | 13.0 / 20.4 |
| `bc5f3a4` extra | Local | 3.9 / 3.8 | 3.5 / 3.6 | 7.5 / 7.4 |
| `bc5f3a4` 1 | Download | 11.9 / 13.6 | 4.6 / 4.7 | 16.6 / 18.3 |
| `bc5f3a4` 2 | Download | 7.5 / 10.9 | 3.8 / 3.8 | 11.2 / 14.7 |

**[Captures](#repeated-diagnostics-and-captures)**

| Revision | First preflight | First render | Repeat preflight | Repeat render | Four frames total |
| --- | --- | --- | --- | --- | --- |
| `b9f466c` | 3.7 / 3.8 | 12.2 / 38.5 | 3.7 / 3.8 | 8.7 / 16.7 | 53.1 / 103.5 |
| `7620c32` | 3.6 / 3.6 | 11.2 / 31.1 | 3.6 / 3.7 | 8.5 / 15.9 | 55.4 / 98.1 |
| `aa68b0d` | 3.5 / 3.5 | 12.0 / 38.2 | 3.5 / 3.5 | 8.2 / 16.0 | 50.3 / 99.9 |
| `6a4d4d8` | 3.4 / 3.5 | 11.6 / 35.3 | 3.6 / 3.6 | 8.4 / 15.9 | 50.6 / 97.4 |
| `bc5f3a4` | 3.5 / 3.6 | 10.8 / 28.8 | 3.4 / 3.4 | 8.1 / 15.4 | 49.6 / 90.6 |

**[Controlled failures](#time-to-diagnose-a-failure)**

| Series | Name at s | Stack at s | Full s / CPU s | Other failures | Peak MiB | Reproduce s / CPU s | Repaired s / CPU s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `b9f466c` 1 | 230.9 | 230.9 | 1,211.6 / 3,762.7 | — | 2,533 | 11.4 / 37.9 | 11.4 / 32.9 |
| `b9f466c` 2 | 232.9 | 232.9 | 1,212.7 / 3,724.0 | — | 2,821 | 9.4 / 30.2 | 8.3 / 26.0 |
| `b9f466c` 3 | 231.1 | 231.1 | 1,225.5 / 3,804.6 | — | 2,931 | 12.0 / 36.7 | 11.8 / 29.5 |
| `7620c32` 1 | 220.8 | 220.8 | 1,126.1 / 3,500.6 | — | 2,748 | 7.8 / 23.8 | 7.8 / 23.2 |
| `7620c32` 2 | 218.7 | 218.7 | 1,138.8 / 3,553.7 | — | 3,048 | 7.8 / 23.3 | 8.1 / 22.9 |
| `7620c32` 3 | 226.3 | 226.3 | 1,160.4 / 3,598.3 | — | 2,863 | 7.8 / 23.9 | 7.4 / 20.4 |
| `aa68b0d` 1 | 197.0 | 197.0 | 1,056.5 / 3,270.8 | — | 2,740 | 7.6 / 24.0 | 7.9 / 24.7 |
| `aa68b0d` 2 | 201.0 | 201.0 | 1,065.3 / 3,326.5 | — | 2,594 | 7.5 / 24.6 | 7.4 / 20.5 |
| `aa68b0d` 3 | 196.5 | 196.5 | 1,039.2 / 3,216.0 | — | 2,735 | 7.8 / 22.9 | 7.6 / 23.7 |
| `6a4d4d8` 1 | 201.2 | 201.2 | 1,055.1 / 3,286.2 | — | 2,672 | 8.8 / 33.0 | 7.9 / 23.8 |
| `6a4d4d8` 2 | 214.2 | 214.2 | 1,084.6 / 3,342.0 | — | 2,899 | 6.9 / 22.4 | 7.8 / 23.2 |
| `6a4d4d8` 3 | 203.6 | 203.6 | 1,069.5 / 3,308.5 | content-records | 2,983 | 8.2 / 24.3 | 7.9 / 22.7 |
| `bc5f3a4` 1 | 206.0 | 206.0 | 1,062.8 / 3,291.8 | — | 2,485 | 12.2 / 47.4 | 8.2 / 26.2 |
| `bc5f3a4` 2 | 206.9 | 206.9 | 1,154.6 / 3,567.7 | — | 2,805 | 11.7 / 37.8 | 7.8 / 24.2 |
| `bc5f3a4` 3 | 199.2 | 199.2 | 1,147.8 / 3,582.0 | — | 2,799 | 10.2 / 31.9 | 6.9 / 19.1 |

**[Resource samples](#resource-accounting)**

| Checkout | Run | Free GiB | Other CPU cores | PSS samples | Missed reads | Peak tmp MiB |
| --- | --- | --- | --- | --- | --- | --- |
| `b9f466c` 1 | cold | 20.0 | 0.54 | 5,750 | 205 | 6.23 |
| `b9f466c` 1 | warm | 20.0 | 0.53 | 5,749 | 235 | 6.23 |
| `b9f466c` 2 | cold | 22.3 | 0.54 | 5,799 | 227 | 6.23 |
| `b9f466c` 2 | warm | 23.3 | 0.53 | 5,774 | 174 | 6.23 |
| `7620c32` 1 | cold | 12.9 | 0.58 | 5,534 | 244 | 6.23 |
| `7620c32` 1 | warm | 12.7 | 0.56 | 5,730 | 161 | 6.23 |
| `7620c32` 2 | cold | 8.0 | 0.56 | 5,784 | 156 | 6.23 |
| `7620c32` 2 | warm | 7.3 | 0.56 | 5,605 | 285 | 6.23 |
| `aa68b0d` 1 | cold | 7.3 | 0.57 | 5,810 | 131 | 6.23 |
| `aa68b0d` 1 | warm | 7.0 | 0.56 | 5,858 | 262 | 6.23 |
| `aa68b0d` 2 | cold | 7.1 | 0.54 | 5,663 | 221 | 6.23 |
| `aa68b0d` 2 | warm | 7.3 | 0.51 | 5,627 | 287 | 6.23 |
| `6a4d4d8` 1 | cold | 7.0 | 0.52 | 5,400 | 213 | 6.23 |
| `6a4d4d8` 1 | warm | 7.0 | 0.51 | 5,381 | 236 | 6.23 |
| `6a4d4d8` 2 | cold | 6.7 | 0.50 | 5,316 | 256 | 6.23 |
| `6a4d4d8` 2 | warm | 6.7 | 0.50 | 5,361 | 200 | 6.23 |
| `bc5f3a4` 1 | cold | 5.5 | 0.45 | 5,534 | 144 | 6.23 |
| `bc5f3a4` 1 | warm | 5.3 | 0.43 | 5,530 | 87 | 6.23 |
| `bc5f3a4` 2 | cold | 3.9 | 0.48 | 5,962 | 249 | 6.23 |
| `bc5f3a4` 2 | warm | 12.0 | 0.45 | 5,701 | 137 | 6.23 |
