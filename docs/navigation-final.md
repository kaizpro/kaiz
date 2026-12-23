# Navigation after PR 75

## Scope

The reference builds are main at `642c3c0` (PR 75) and the recovered learning branch at `d318dda`. Use the same local Supabase instance, seed, runtime and default Next production configuration for all three. The revised branch retains Learn prerendering and the existing proxy matcher. No server-wide user cache, keep-alive traffic or background polling is added.

## Reproduce

Use a disposable instance only. See [lesson test setup](lesson-polish.md#reproduction) for browser, fixture and credential variables. Seed a synthetic signed-in learner with a username and completed Beginner NumPy arrays, Foundation loops and collections. Add a visible discussion with slug `qa-post` and title `Local benchmark discussion`, a published task with slug `qa-baseline` and title `Local benchmark problem`, and 20 visible competitions with slugs `kaiz-benchmark-0` through `kaiz-benchmark-19` and corresponding titles `Local benchmark edition 0` through `Local benchmark edition 19`. Avoid any real learner data. Leave the first Foundation unit incomplete. Configure KAIZ_TEST_EMAIL and KAIZ_TEST_PASSWORD through the local test environment.

Run `npm run build` in each separate checkout with the same loopback fixture URL and public environment. Use `npm run start -- --hostname 127.0.0.1 --port 3101` on main, port 3102 on the recovered branch and 3103 on the candidate. Use the final checkout's test clients against all three servers. Run them one at a time. The fixture resets counters between samples.

```sh
export KAIZ_LEARNING_URL=http://127.0.0.1:3103
export KAIZ_BENCHMARK_RUNS=5
KAIZ_BENCHMARK_ORIGINS=http://127.0.0.1:3101,http://127.0.0.1:3102 node tests/navigation-matrix.browser.mjs > before.ndjson
KAIZ_BENCHMARK_ORIGINS=http://127.0.0.1:3103 node tests/navigation-matrix.browser.mjs > after.ndjson
node tests/navigation-interrupt.browser.mjs
export KAIZ_BENCHMARK_ORIGINS=http://127.0.0.1:3101,http://127.0.0.1:3102,http://127.0.0.1:3103
KAIZ_BENCHMARK_RUNS=1 node tests/navigation-payloads.mjs > payloads.ndjson
KAIZ_MEMBERS_ONLY=1 KAIZ_CASES='Practice → Problem' node tests/navigation-matrix.browser.mjs > status.ndjson
KAIZ_BENCHMARK_ORIGINS=http://127.0.0.1:3102,http://127.0.0.1:3103 KAIZ_BACKEND_MS=80 node tests/navigation-payloads.mjs > distance.ndjson
KAIZ_PERFORMANCE_ORIGINS=http://127.0.0.1:3103 KAIZ_PERFORMANCE_CASES=regression KAIZ_PERFORMANCE_ASSERT=1 node tests/navigation-performance.browser.mjs
```

## Interpretation

- Each fresh desktop Chromium context first hydrates the source, waits for header account state, a visible heading and a short settling interval, then clicks a real link. Warm means Back and repeat the click in the same tab. The click profile uses 40 ms latency and 30/10 Mbps, reduced motion and 1440 × 960. Cold denotes fresh browser state. It says nothing about the age of a hosted function. Header links open the two header cases. Guests have no My Learning link. Main has no direct cross-module lesson link.
- Feedback is the first animation frame with a visible pending indicator, loading shell or destination heading. Public content uses the destination h1. This measures DOM readiness, not last paint, hydration completion or full interactivity. Private readiness uses progress, completion, totals, task status or the dashboard summary where applicable. The extra task run isolates that marker. Scripts and layout use the CDP deltas for ScriptDuration and LayoutDuration plus RecalcStyleDuration respectively. These are partial work counters, not a full trace of every CPU cost.
- Requests are observed through 150 ms after sampling readiness. Source and click prefetch count router-marked browser requests, including permitted static Learn segments. RSC counts exclude these. Auth and DB count completed server verification and PostgREST calls in the fixture window, including overlapping speculation. The fixture excludes browser-originated Auth from these counts. Trace entries contain relation or endpoint, relative start, elapsed milliseconds and HTTP status. Starts are relative to the first returned call in the browser run, so a parallel call can have a negative offset. The fixture measures service round trips, not SQL execution alone.
- CDP bytes count finished responses during the sample window. Streaming and cancellation make these lower bounds. Zero can mean a response is still open. The separate payload pass reads complete compressed bodies with an RSC header, no router state and no prefetch. It measures full route trees independent of the browser's incremental responses. The 80 ms experiment applies deterministic delay to each verification and database round trip and alternates build order. It isolates backend sequencing from browser prefetch, with no claim about real region latency.
- Compare counts and waterfalls before small timing differences. Five observations per cell make the nearest-rank p95 the maximum. CPU scheduling on a shared two-core host, intermittent build/test work during the baseline and separate build batches limit inference. Review a real field trace before attributing intermittent hosted latency to Vercel, session rotation or regional distance.

## Hosted verification

Use one approved test learner in an authenticated preview with an isolated backend. Keep preview SSO. Confirm the deployed SHA and public API project. At desktop and phone widths, try a fresh visit and a repeat, keyboard navigation, Back/Forward, and two rapid destination clicks. Confirm the progress control, roadmap, XP and undo across reloads. Check a second approved account sees only its own state. Do not use production records for mutation tests.

For an actual slow production click, collect UTC, coarse region, path template, role, warm/cold browser state, build, request ID, response cache headers, RSC wait/transfer and a sanitized performance trace. Exclude cookies, bearer headers, query strings, payloads and learner identifiers. Correlate the same request with Vercel function region, initialization time, runtime, resource limits and duration. Compare the configured database region and nearby Auth, token rotation and PostgREST timings. Use existing read-only logs and query statistics where available. Separate a long initial wait from a slow streamed private result, browser long tasks or cancelled prefetch. A cache MISS alone cannot establish a cold start.

## Local results

790 navigations covered five repeats per route, phase, build and relevant role. Main had 250 clicks. Both later builds had 270. Compared with the recovered redesign, the candidate reduced recorded click-window prefetch requests from 441 to 20, server Auth calls from 273 to 110 and database reads from 476 to 430. Each of the 270 final clicks used one demand RSC request. Feedback was 11 ms median, 14 ms p95 and 29 ms maximum. The earlier redesign measured 11 ms median and 83 ms p95. The new sidebar used a single 74-byte completed-ID result instead of the recovered 322-byte row set for two completions.

Selected signed-in cold clicks below show median/p95 milliseconds to the heading.

| Route | Main | Recovered | Candidate |
| --- | --- | --- | --- |
| Foundation to lesson | 85/140 | 151/232 | 154/187 |
| Lesson to next | 77/113 | 96/157 | 101/149 |
| Learn to topic | 124/145 | 129/178 | 138/185 |
| Learn to Practice | 431/588 | 430/491 | 388/400 |
| Practice to Olympiads | 362/500 | 347/368 | 114/127 |
| Community to discussion | 185/440 | 182/424 | 137/157 |
| Header to My Learning | 458/507 | 440/554 | 409/424 |

The largest timing improvement was the public competitions list, which no longer waits for an unnecessary identity lookup. Learn to topic feedback improved from 129 ms to 10 ms median even though the heading did not arrive sooner. The richer lesson has more content than main. It remained slower to the heading in this sample, with no extra verification or database call. The evidence supports reducing speculative work and redundant verification. It does not establish that every hosted delay is resolved.
