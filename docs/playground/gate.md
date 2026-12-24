# Playground V1 local security gate

Keep the PR in draft. Public execution is disabled. The original commit is b4908ba3571075266f5b496883eeb74dfd03f070, tree 004c849de6c55525cff2ef94d20911a452fd4085. The local production build tested the three pilots at b7e56a7.

## Scope and evidence

- A fresh PostgreSQL 17.9 database, Supabase Auth v2.200.0, PostgREST v16.8 and a loopback gateway provided disposable identities and real sessions. Auth was built from source with the Unix-only socket reuse hook omitted for Windows. Storage schema fixtures supported migrations. This did not exercise managed Storage or a hosted API gateway.
- The browser harness signed in through KAIZ, required the completion control and a session cookie, then ran a public Python exercise. The worker reported a null origin, no document, parent, cookie store or web storage, and a blocked IndexedDB open. A credentialed XHR to a dedicated loopback listener produced zero hits. The harness checked that 4/4 passed without creating a learning progress row, then signed out during a loop and checked iframe removal and tab draft cleanup.
- Chromium guest tests exercised all three starter and corrected solutions, syntax errors, HTML-like output as plain text, long output expansion, reset, reload, a blocked runtime asset and retry, manual stop, timeout and navigation away. Simulating a missing Worker API showed the fallback with zero runtime downloads.
- The opaque sandbox allows scripts only. A dedicated port separates the parent from the worker. The broker limits messages and the application checks public result types, lengths and count. React renders strings as text. Forged results remain possible and confer no XP or competition credit.
- 341 tests passed. The separate PostgreSQL suite passed 269 assertions using repository LF line endings. TypeScript, ESLint, production build and the 89-route Learn cache checks passed.

## Chromium timings

School profile used 5 Mbps down, 1 Mbps up and 150 ms latency. Single cold and repeat checks, including worker startup and display, with concurrent local testing.

| Exercise | Cold | Repeat | Cold runtime bytes | Repeat bytes |
| --- | ---: | ---: | ---: | ---: |
| Python basics | 16.2 s | 5.3 s | 5,544,905 | 0 |
| NumPy | 22.5 s | 6.8 s | 8,654,853 | 0 |

The collections lesson ran unthrottled in 4.6 s cold and 6.2 s warm. Cache reuse saves transfer, not worker initialization. No runtime requests appeared on Learn, the non-pilot loops lesson, pilot entry or editor open. The observed speculative navigation target was the existing /learn route.

## Release limits

No hard memory limit. Extreme allocations or worker message floods can exhaust a tab before cancellation. Each run starts a fresh worker. Timeouts are 90 seconds for initialization and five seconds for execution. The display clips output at 8,000 characters and actual case values at 500. Tests cover specific browsers and an HTTP canary, not every network channel, browser version, device or account transition. Mobile screenshots use emulation. No physical school device, hosted origin, cross-tab sign-out or managed Storage testing was performed. Keep the local switch off in shared builds. Reassess the boundary separately before enabling any public execution.

## Authenticated results and founder checks

Chromium, Firefox and WebKit passed the authenticated Python basics sequence above. The first WebKit run read the initial placeholder. Repeating with keyboard activation and an explicit wait for the Stop control passed. The full guest three-lesson suite ran in Chromium. The other engines received the narrower Python basics checks.

1. On the draft preview, verify that Study, the exercise, independent practice, Colab and self-check appear in order and execution is unavailable.
2. In the disposable local build, run each starter, compare a failure with the expected value, then correct it. Expect 4/4, 4/4 and 3/3 without progress changes.
3. Stop a loop, run again and sign out. Verify that the sandbox closes and a different learner cannot see the previous draft.
4. On an actual school device, check the keyboard, loading time, failure recovery and available memory before considering broader availability.
