# KAIZ navigation regression follow-up

This follow-up compares canonical `main` at `f3a2959565b83a0d556af8e59ff56c16bc167912`, the recovered implementation at `0b6430671853c791c823075113aef0afb2725b7f`, and the follow-up in [PR #75](https://github.com/kaizpro/kaiz/pull/75). [The recovery report](navigation-performance.md) contains the historical Webpack measurements.

## Why one click could produce four Auth reads

The default Turbopack production build reproduced the fan-out. The four-read sample contained one lesson RSC request and three script-initiated RSC requests from the shared header. All three speculative requests carried `Next-Router-Prefetch: 1`. Each dynamic destination ran the Auth proxy, so the click window contained four successful server `GET /auth/v1/user` calls and one lesson-scoped progress read.

| Destination | Purpose | Auth cost in the reproduced window |
| --- | --- | ---: |
| `/roadmaps/foundation/lessons/v2%3Apython-basics` | Clicked lesson, one non-prefetch RSC request | 1 |
| `/competitions` | Speculative header prefetch | 1 |
| `/problems` | Speculative header prefetch | 1 |
| `/discussions` | Speculative header prefetch | 1 |

In another sample, `/roadmaps` also prefetched the overview fallback and the count stayed at four Auth reads. The header now prefetches only the static Learn index, and it continues to disable that prefetch from within Learn. The lesson trace showed one request to the clicked lesson, with successful Auth responses spread across different route fetches. That distinguishes the fan-out from retries and duplicate rendering of the lesson. A source load can separately verify the account in the browser, which the fixture labels as browser traffic. The failed-read recovery test also intentionally issues a second navigation when the user selects **Retry saved progress**. The browser and backend evidence now both capture the first click before that retry. The strict assertion still requires one Auth verification and one non-prefetch lesson request. It still checks that the progress read is scoped to the lesson.

The Home trace also found speculative requests for the discussion directory and featured competition detail from the page cards, independent of the shared header. Those cards now wait for navigation intent and use the same pending indicator.

The existing 3 px pending indicator now appears on the first pending paint. Its prior CSS waited 50 ms before revealing it. The two Strategist actions and their return links use the same indicator, and Next.js still owns the navigation lifecycle.

## Controlled local comparison

Each build used the default Next.js 16.4.6 Turbopack production build, the same migrated loopback database and Auth service, and the same 20 seeded competition editions. We ran one Chromium 156 browser at a time at 1440 × 960 with reduced motion. Two preliminary runs stopped during source-page setup. The final run used a hydrated guest header as its readiness signal. Clicks used the same 40 ms network profile at 30 Mbps down and 10 Mbps up, with source setup outside the timed window. No other QA ran during the comparison.

A cold trial used a fresh browser context. The warm trial went back to the source and clicked again in that context. Build order alternated on each run. Lesson content means the visible lesson heading. Olympiads content means the visible heading and a seeded edition card. p95 uses the nearest rank, so for 12 samples it is the maximum. App and navigation request counts cover the click through first content. Prefetch counts include the source-page visit and click window.

| Route | Mode | Build | n | Content ms p50 / p95 | App requests p50 / p95 | Navigation p50 / p95 | Prefetch p50 / p95 |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Lesson | cold | Canonical main | 12 | 137 / 253 | 1 / 2 | 1 / 1 | 13 / 13 |
| Lesson | cold | Recovered commit | 12 | 148 / 275 | 1 / 1 | 1 / 1 | 10 / 10 |
| Lesson | cold | Follow-up | 12 | 178 / 429 | 1 / 1 | 1 / 1 | 4 / 4 |
| Lesson | warm | Canonical main | 12 | 98 / 238 | 1 / 2 | 1 / 1 | 0 / 0 |
| Lesson | warm | Recovered commit | 12 | 115 / 190 | 1 / 1 | 1 / 1 | 0 / 0 |
| Lesson | warm | Follow-up | 12 | 106 / 329 | 1 / 1 | 1 / 1 | 0 / 0 |
| Olympiads | cold | Canonical main | 12 | 374 / 844 | 4 / 5 | 1 / 1 | 14 / 14 |
| Olympiads | cold | Recovered commit | 12 | 392 / 893 | 4 / 4 | 1 / 1 | 14 / 14 |
| Olympiads | cold | Follow-up | 12 | 417 / 1,411 | 4 / 4 | 1 / 1 | 4 / 4 |
| Olympiads | warm | Canonical main | 12 | 349 / 582 | 2 / 2 | 1 / 1 | 0 / 0 |
| Olympiads | warm | Recovered commit | 12 | 339 / 641 | 2 / 2 | 1 / 1 | 0 / 0 |
| Olympiads | warm | Follow-up | 12 | 382 / 504 | 2 / 2 | 1 / 1 | 0 / 1 |


Feedback is the first animation frame with a visible pending indicator, loading boundary or destination content. The timer samples the DOM, so it cannot measure the physical display refresh.

| Route | Mode | Main feedback ms p50 / p95 | Recovered | Follow-up |
| --- | --- | ---: | ---: | ---: |
| Lesson | cold | 137 / 253 | 90 / 147 | 16 / 30 |
| Lesson | warm | 98 / 238 | 68 / 120 | 11 / 18 |
| Olympiads | cold | 63 / 580 | 88 / 322 | 21 / 53 |
| Olympiads | warm | 45 / 122 | 51 / 172 | 9 / 65 |

The earlier 620 → 1,653 ms and 502 → 2,154 ms single-trial jumps did not repeat at the median. Follow-up median content was still slower than main by 41 ms cold and 8 ms warm on Lesson, and 43 ms cold and 33 ms warm on Olympiads. Cold tails deserve more sampling, particularly the 1,411 ms Olympiads observation.

Six additional paired cold Olympiads traces per build varied source asset readiness, with three pairs waiting for visible images and fonts. Main ranged from 380 to 1,625 ms and the follow-up from 190 to 1,272 ms. At click time main had 4–8 outstanding source requests and the follow-up had zero. In the slowest follow-up trace the single navigation request started at 13 ms and took 98 ms to first byte. The route script started at 711 ms and took another 359 ms to first byte. This leaves streaming, browser scheduling and chunk delivery to investigate. These separate traces do not establish the cause of the 1,411 ms sample or a consistent multi-second regression.

## Delayed keyboard navigation on the follow-up build

One trial per route and delay held the destination request locally and then released it to the application. Feedback is measured to a visible pending indicator. Post-release time includes the normal request, response and content paint.

| Destination | Target hold (ms) | Actual hold (ms) | Feedback (ms) | Content (ms) | Post-release (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Roadmaps | 2,000 | 2,000 | 13 | 2,514 | 489 |
| Roadmaps | 5,000 | 5,002 | 15 | 5,651 | 622 |
| Roadmaps | 10,000 | 10,003 | 26 | 10,799 | 765 |
| Strategist Preparation | 2,000 | 2,002 | 26 | 2,267 | 224 |
| Strategist Preparation | 5,000 | 5,016 | 8 | 5,209 | 174 |
| Strategist Preparation | 10,000 | 10,001 | 24 | 10,194 | 164 |
| Strategist Olympiads | 2,000 | 2,000 | 7 | 2,121 | 108 |
| Strategist Olympiads | 5,000 | 5,001 | 11 | 5,121 | 102 |
| Strategist Olympiads | 10,000 | 10,004 | 11 | 10,153 | 135 |


The earlier 317 ms feedback sample included the old 50 ms reveal delay. Its cause and the extra time in that 5-second trial cannot be broken down without a request release timestamp. The new trials separately report the actual injected delay and the remaining time after release.

## Strict signed-in delay suite

Every row passed the original timing and exact Auth-count assertions on the default Turbopack build. Each began with one non-prefetch lesson RSC request and one server Auth read. The Auth 503 case stopped before reading progress. The progress 503 case issued one owner-scoped read. The deliberate retry restored saved progress in both cases. Session renewal, switched users, interrupted navigation and Back/Forward also passed.

| Injection | Feedback (ms) | Lesson content (ms) | Private controls settled (ms) |
| --- | ---: | ---: | ---: |
| auth 500 | 16 | 96 | 636 |
| auth 2000 | 12 | 176 | 2,204 |
| auth 5000 | 11 | 140 | 5,170 |
| auth 10000 | 12 | 280 | 10,948 |
| auth failure | 15 | 161 | 582 |
| progress 500 | 25 | 299 | 958 |
| progress 2000 | 24 | 425 | 2,603 |
| progress 5000 | 116 | 936 | 5,994 |
| progress 10000 | 45 | 486 | 10,539 |
| progress failure | 35 | 1,180 | 1,864 |

The original frame timestamp could precede the click when both occurred in one frame. The suite now samples performance.now() inside the frame callback and rejects negative or missing feedback in the delayed cases.

## Verification and production scope

Local checks covered TypeScript, ESLint, the default production build, 330 unit tests and 269 disposable database assertions. Browser and cache checks covered all 89 static Learn pages, query and cookie variants, the private dashboard, 91 current and 40 legacy lesson URLs, 66 layout and theme cases, keyboard and history, two-user isolation, completion, undo and XP. The follow-up leaves the proxy, server identity checks, RLS and cache configuration unchanged.

Separate signed-out HTTP probes to kaizpro.com returned median TTFB of 5,737 ms for Home, 4,833 ms for Roadmaps, 4,602 ms for Foundation, 1,788 ms for the lesson, 2,840 ms for Olympiads and 1,568 ms for Strategist (three GETs per route). These public probes overlapped other setup activity and measure a different network and deployed version. They cannot establish a production change in click latency. Vercel headers included `cle1::iad1`. The database region remains unverified. We had no authenticated production or protected preview measurements.

## Reproduce locally

Apply the repository migrations to a disposable Supabase instance with GoTrue and PostgREST. Follow the [fixture setup](navigation-performance.md#repeat-the-checks), seed a public competition with slug `kaiz-benchmark-0`, and use the same disposable backend, public key, and default `npm run build` for each checkout. Start each build with `next start` on a distinct loopback port. Set `KAIZ_PLAYWRIGHT_MODULE` and `KAIZ_CHROMIUM` to the local Playwright module and Chromium executable.

```sh
KAIZ_BENCHMARK_ORIGINS=http://127.0.0.1:3101,http://127.0.0.1:3104,http://127.0.0.1:3103 KAIZ_BENCHMARK_RUNS=12 node tests/navigation-comparison.browser.mjs
KAIZ_BENCHMARK_ORIGINS=http://127.0.0.1:3103 KAIZ_BENCHMARK_MODE=delay node tests/navigation-comparison.browser.mjs
KAIZ_PERFORMANCE_ORIGINS=http://127.0.0.1:3103 KAIZ_PERFORMANCE_CASES=regression KAIZ_PERFORMANCE_ASSERT=1 node tests/navigation-performance.browser.mjs
```

## Founder checks on production and the protected preview

1. Open the preview from the Vercel check in PR #75 using the existing Vercel team sign-in. Confirm that the deployment SHA matches the PR head. Run the same checks separately on `https://kaizpro.com`, and label the results with the host, commit, browser and network. Keep deployment protection enabled.
2. In Chromium DevTools, enable Preserve log and record the Performance timeline. In a fresh browser context, navigate Foundation → the first Python lesson and Home → Olympiads. Measure from click or Enter to visible pending feedback and to the lesson heading or edition list. Navigate Back and click again for the warm run. Repeat cold and warm runs separately using the same device and throttling. For RSC requests, inspect the destination and the `Next-Router-Prefetch` or `Next-Router-Segment-Prefetch` header. Record click-window request counts alongside the timings.
3. Repeat Home → Roadmaps and both Strategist options with browser-only 2,000 ms, 5,000 ms and 10,000 ms latency profiles. While a route is pending, select another route or use Back. Confirm that feedback clears, the interrupted page stays canceled, and Back and Forward restore the expected pages. Check Enter, a modified click, the mobile menu, and dark mode.
4. With authorized disposable QA learners on the protected preview, complete and undo a lesson with the first learner, verify XP reflects the change, and confirm the second learner sees only their own progress. Check authenticated lesson and My Learning responses for private caching and verify the guest Learn index still serves public cached content. Use the loopback fixture for intentional Auth and progress failures. Use approved access to function and Auth logs for server request counts, since browser traces cover only browser-visible requests.
