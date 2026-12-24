# Imported verification record (original bundle)

These are historical measurements. See the [local security gate](gate.md) for the revised interface and current limitations.

## Reproduce locally

Node 24.22.3, npm 11, Chromium 156, Playwright 1.66.1, Linux, two CPU quota, 8 GiB container. The browser and PostgreSQL harnesses use external test dependencies, in keeping with the existing repository tests. Substitute absolute harness paths. Use dummy public settings for the guest cache checks, never real user or service keys.

```sh
npm ci
export NEXT_PUBLIC_KAIZ_PLAYGROUND_LOCAL_TEST=1
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=local-only NEXT_PUBLIC_SUPABASE_ANON_KEY=local-only
export KAIZ_LEARNING_URL=http://127.0.0.1:3108
export KAIZ_CHROMIUM=/usr/bin/chromium
export KAIZ_PLAYWRIGHT_MODULE=/absolute/path/node_modules/playwright/index.mjs
export KAIZ_EMBEDDED_POSTGRES_MODULE=/absolute/path/node_modules/embedded-postgres/dist/index.js
npm run build
npm run lint
npm run typecheck
node --test tests/*.test.mjs
node tests/learning-progress.postgres.mjs
node tests/learn-cache.build.mjs
npm start -- -H 127.0.0.1 -p 3108
# In another shell with the same exports
node tests/learn-cache.browser.mjs
node tests/playground.browser.mjs
timeout 120 node tests/playground-performance.browser.mjs
```

The first asset preparation used NODE_USE_ENV_PROXY=1 for outbound HTTPS and builds used NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1 for Google fonts. Build artifacts and browser runtime files are regenerated locally.

## Results

- Production builds, ESLint and TypeScript checks succeeded. Repository tests passed 340/340, including curriculum, existing lesson rendering, Colab eligibility, historical XP, completion idempotency and undo.
- Disposable embedded-postgres 17.9 passed 269 assertions across six SQL suites after 12 local migrations. The registry matched 91 canonical plus 40 historical identities. Includes retry, undo and persistence across connections. No hosted mutations. Signed-in browser flows with real Supabase Auth and Storage were not run.
- Learn build and browser checks passed. All 89 Learn routes remain static. Cookie, query and RSC checks hit public cache. Missing topics returned 404. Dashboard remained uncached. Guest Learn filters and tree changes made no server or auth requests.
- Chromium guest production checks passed. Starters failed at least one public case each. Correct answers passed 4/4, 4/4 and 3/3. Tested syntax errors, oversized output, manual stop, timeout, repeated execution, aborted JS download and retry, reload, reset refusal and acceptance, navigation away during a loop, keyboard entry and Tab exit. No width overflow at the tested 390 and 1440 px widths. Screenshots below. Device emulation does not exercise a phone keyboard or screen reader.
- Inside the actual worker, Python reached JS but saw origin null and lacked document, localStorage and parent. IndexedDB open threw. Credentialed XMLHttpRequest to a dedicated loopback HTTP listener threw and the listener recorded zero hits. Browser tooling can report an attempted request even when no HTTP reaches the listener. No live secrets or accounts used. Browser-specific results, no guarantee against browser vulnerabilities or local resource exhaustion.
- Separate check on the loops lesson saw no pilot. No Python files or YouTube requests before interaction. Clicking the NumPy tutorial requested the official privacy-enhanced player. With that request deliberately blocked, the original YouTube link remained visible. Playback and publisher availability were not verified.

## Cost on this machine

One cold and one repeat Check per runtime on loopback, after the editor opened. Startup includes file acquisition, worker launch, Pyodide startup and NumPy import. Execution-to-display includes the tests and UI update. Times are single observations. No artificial network delay. Browser transferSize includes estimated headers.

| Runtime | Cold transfer | Cold startup | Cold execution to display | Repeat startup | Repeat execution to display | Peak renderer RSS increase |
|---|---:|---:|---:|---:|---:|---:|
| Python | 5,544,905 B | 5,644 ms | 14 ms | 3,563 ms | 17 ms | ~205 MiB |
| Python + NumPy | 8,654,853 B | 7,453 ms | 36 ms | 5,579 ms | 25 ms | ~190 MiB |

Repeat transfer was zero in both runs. The editor chunk was 404,455 bytes before compression, about 135 KB with gzip. Runtime assets were absent on lesson entry and editor open. RSS is sampled every 50 ms from the existing Chromium renderer processes, relative to the open editor. Shared pages, process churn and missed peaks make this approximate. Do not infer that NumPy reduces memory. Early runs during concurrent regression tests took up to 15 s for basic Python. Use the optional NumPy exercise selectively and budget several seconds even with cache. A fresh worker trades startup cost for clean state. For a school connection at 5 Mbit/s, transfer alone would take roughly 9 or 14 seconds before protocol overhead.

Foundation roadmap → first lesson, three Playwright clicks after network idle, elapsed to visible heading. Before integration on the same checkout with runtime dependencies installed, 238/247/208 ms and four requests. Final build 279/430/187 ms and five requests. Median increased 41 ms in this small sample. Both used one RSC request, a learning image and favicon. The new build had two JS requests instead of one, including a 215-byte dynamic import loader. No runtime or editor payload was prefetched. This is a local smoke comparison, not a production latency estimate.

## Rendered evidence

| Pilot | Full lesson with feedback | Passing editor |
|---|---|---|
| Basic Python, desktop | [Lesson](screenshots/python-basics-lesson.webp) | [Editor](screenshots/python-basics.webp) |
| Lists, mobile dark | [Lesson](screenshots/python-collections-lesson.webp) | [Editor](screenshots/python-collections.webp) |
| NumPy, desktop | [Lesson](screenshots/numpy-arrays-lesson.webp) | [Editor](screenshots/numpy-arrays.webp) |
