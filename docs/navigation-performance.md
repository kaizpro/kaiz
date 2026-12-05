# KAIZ navigation performance

Baseline is canonical `main` at `f3a2959565b83a0d556af8e59ff56c16bc167912`. The comparison uses two local Next.js 16.4.6 production builds and the same disposable GoTrue 2.196.0, PostgREST 14.6 and PostgreSQL 17.7 services. The configured Vercel deployment and production site were inspected separately. The branch uses the existing dependencies, curriculum, schema and hosting configuration.

## What caused the wait

On the baseline, a signed-in curriculum request waited for the Proxy's `GET /auth/v1/user`, then the renderer's second `GET /auth/v1/user`, then a `learning_progress` read before sending the lesson body. The unscoped query read the learner's full history. The browser also rechecked the header account after a route change. Since the public curriculum is bundled and lesson links deliberately disable prefetch, the missing click feedback left users on the previous page throughout that chain. The delay fixture reproduced this behavior entirely on internal navigation. Separate checks of two original resource destinations returned HTTP 200 from the Python docs in 2.59 seconds and HTTP 403 from Stepik in 1.55 seconds from this executor. The original URLs and new-tab behavior are preserved.

The database plan did not show an index problem. On 8,384 synthetic rows under the authenticated role, the existing `learning_progress_recent_idx` served 131 rows for the full-owner baseline. The primary key served 15 rows for Foundation and one for the lesson. Representative execution times were 0.170 ms, 0.124 ms and 0.043 ms respectively. This local query plan measures PostgreSQL execution. The browser benchmarks separately include the Data API round trip and injected delay.

## Changes

- Current lessons send the objectives, exercises, resources and sequence links before the private completion panel. Legacy lessons also send their educational content and course links before the saved markers and controls. The overview and current roadmaps send their stage links and modules first. The homepage keeps the Atlas controls and discovery content available while its recommendation resolves.
- Progress islands show a neutral status until the authoritative read completes. A session that cannot be verified or a failed query displays the existing unavailable and retry UI. The progress reader uses a single Data API attempt so a 503 can reach the retry control immediately. The read otherwise inherited three additional SDK attempts. The public lesson stays usable, and completion and undo continue through the existing authenticated RPC. Legacy lesson progress still includes the shared Intermediate lesson where the original curriculum uses it. Legacy roadmap and Skill Atlas headers stream before their progress-aware body.
- Public learning GET and HEAD requests retain Supabase's cookie refresh in Proxy. They no longer ask GoTrue to verify a fresh session there. The private read still verifies the user on the server and scopes its query by owner. Server-rendered consumers reuse the verified lookup and client within a single request. Protected routes and mutations retain their Proxy and server checks.
- A lesson reads its one canonical completion key. A current roadmap reads its own storage roadmap, including the shared Advanced keys for CV and NLP. My Learning still reads all relevant rows for XP and recency. The read no longer transfers the unused `started_at` field. The header reuses its verified presentation for an unchanged browser token, checks for account changes and rechecks after profile editing. This browser presentation never authorizes private data.
- Links use Next's pending state for a subtle indicator and an accessible announcement. The Roadmaps overview has a content-shaped loading boundary of its own. Lesson and level routes validate the slug before starting their private Suspense boundaries, so invalid routes still return 404 and canonical aliases still redirect at the HTTP layer.
- Dense curriculum, catalog and detail links keep prefetch disabled. The existing primary navigation can use Next's normal partial prefetch for the Roadmaps overview. Individual lesson fetches still follow navigation intent. All 89 Learn pages remain static, with the existing Proxy exclusions and Learn navigation safeguards.

## Benchmark method

Chromium CDP applies **good** network conditions at 40 ms latency, 30 Mbps download and 10 Mbps upload, **mobile** at 150 ms, 1.6 Mbps and 0.75 Mbps, and **high latency** at 300 ms, 4 Mbps and 2 Mbps. These browser conditions are synthetic. Auth and Data API delay are injected on loopback independently of CDP. The source is Foundation, and the target is the first Curriculum 2.0 Python lesson. The signed-in learner has two existing completions. Each comparison uses five trials from each build. A cold trial uses a fresh browser context. A warm trial visits the lesson once, goes back and clicks again.

Feedback is the first animation-frame sample with a visible navigation indicator, loading fallback or target heading. Content is the rendered target heading. Complete means the completion panel has settled, including a guest sign-in link or an actionable error where appropriate. Request counts come from CDP after the click. Browser requests, server Auth calls and progress calls are counted separately. Reported JavaScript bytes are transferred script bytes for that click. Cached resources and in-flight work can change these totals. Five samples support a median and a range. They provide limited information about tail latency.

| Profile | Feedback ms | Content ms | Settled ms | Browser requests | Script bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Guest, good, cold | 267 → 77 | 267 → 161 | 267 → 161 | 3 → 3 | 1,326 → 772 |
| Guest, good, warm | 104 → 60 | 104 → 68 | 104 → 68 | 2 → 2 | 0 → 0 |
| Guest, mobile, cold | 392 → 56 | 392 → 342 | 392 → 342 | 3 → 3 | 1,326 → 772 |
| Signed in, good, cold | 454 → 66 | 454 → 123 | 454 → 424 | 5 → 3 | 1,326 → 772 |
| Signed in, good, warm | 325 → 60 | 325 → 74 | 325 → 374 | 3 → 2 | 0 → 0 |
| Signed in, mobile, cold | 340 → 73 | 340 → 341 | 340 → 341 | 5 → 3 | 1,326 → 772 |
| Signed in, high latency, cold | 659 → 73 | 659 → 638 | 659 → 638 | 4 → 3 | 1,326 → 772 |
| Signed in, mobile, cold, 2 s progress | 2,767 → 68 | 2,767 → 349 | 2,767 → 2,101 | 4 → 3 | 1,326 → 772 |
| Signed in, good, cold, 2 s Auth | 4,524 → 64 | 4,524 → 125 | 4,524 → 2,153 | 5 → 3 | 1,326 → 772 |

Each cell shows the median from baseline to candidate. The local target for fast feedback was approximately 100 ms.

| Example profile | Source TTFB ms | Source load ms | Source LCP ms | Click-phase JS execution ms |
| --- | ---: | ---: | ---: | ---: |
| Guest, good, cold | 184 → 104 | 1,694 → 1,155 | 912 → 828 | 167 → 100 |
| Signed in, good, cold | 668 → 88 | 1,515 → 989 | 1,164 → 644 | 116 → 92 |
| Signed in, mobile, cold | 301 → 89 | 2,799 → 2,593 | 1,076 → 948 | 56 → 178 |
| Signed in, high latency, cold | 390 → 77 | 1,992 → 1,908 | 964 → 912 | 83 → 315 |

The raw trial files include per-trial ranges, CDP request timings, browser transfer observed by the settled frame, and sanitized GoTrue and PostgREST durations. Each lesson click made one RSC request in both builds. The warm repeat still used RSC, even where it met the 300 ms target. Signed-in cold clicks typically moved from two server Auth calls plus one browser Auth check to one server Auth call and no repeat browser Auth check. The two seeded completion rows used 413 response bytes on the baseline. The narrowed lesson read used 158 bytes. With 2 s injected Auth delay, one representative baseline RSC took 4,320 ms and started at 2,177 ms. The optimized RSC started at 45 ms and streamed the owner state after its delayed verification.

Source LCP, layout shift and Event Timing samples are lab observations. The suite reports maximum observed Event Timing duration where the API emitted an entry. The highest source CLS was 0.0013 on the baseline and 0.020 on the candidate. Dedicated React hydration timing and field INP were unavailable. Signed-in mobile content time was effectively flat without backend delay. Private settling on the warm signed-in run rose from 325 to 374 ms. Measured script time also increased on ordinary mobile and high-latency signed-in runs. The CDP script metric includes the measurement code, so a targeted browser trace is needed to isolate that increase.

## Cache and deployment

The local production build test checked HTML, HEAD, RSC and cookie variants for all 89 Learn routes. Learn content stayed static and cacheable. The signed-in lesson and dashboard responses stayed private. The dynamic Roadmaps requests still require server rendering when clicked. Vercel billing impact requires deployed traffic data.

Anonymous production checks from the executor saw about 1.1–1.4 seconds to response headers on four direct requests. `/roadmaps` and the sampled lesson returned private `MISS` responses. `/learn` and the sampled Learn topic returned public `HIT` responses. Separate Chromium spot checks observed about 0.99 seconds from Home to Roadmaps and 0.50 seconds from Foundation to the first lesson. These are small guest samples from the executor. The production edge identifier began with `cle1`. Function and database placement require dashboard verification. The deployment URL linked by the baseline commit and the primary-roadmaps PR preview both redirected to Vercel SSO. Production authenticated timing, field CWV, function execution and Kazakhstan network measurements remain unverified.

## Repeat the checks

Use a disposable Supabase instance with all repository migrations applied. The delay fixture forwards loopback traffic to that instance at `127.0.0.1:54321` by default. Set its upstream with `KAIZ_FIXTURE_SUPABASE` if needed. Build and start both applications with `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54325` and the instance's browser key. Supply the disposable service key to QA as `KAIZ_LOCAL_SERVICE_KEY`. Use a local Playwright module and Chromium executable for the two browser variables.

```sh
npm ci
npm run typecheck
npm run lint
node --test tests/*.test.mjs
npm run build
node tests/learn-cache.build.mjs
# Use the same Webpack production build for both sides of the comparison.
npm run build -- --webpack
KAIZ_EMBEDDED_POSTGRES_MODULE=/absolute/path/to/embedded-postgres/dist/index.js node tests/learning-progress.postgres.mjs

node tests/navigation-delay.fixture.mjs
# In separate shells, start baseline and candidate production builds.
npm run start -- --hostname 127.0.0.1 --port 3101
npm run start -- --hostname 127.0.0.1 --port 3000
# With KAIZ_PLAYWRIGHT_MODULE, KAIZ_CHROMIUM and disposable Supabase env set.
KAIZ_PERFORMANCE_ORIGINS=http://127.0.0.1:3101,http://127.0.0.1:3000 node tests/navigation-performance.browser.mjs
KAIZ_PERFORMANCE_ORIGINS=http://127.0.0.1:3000 KAIZ_PERFORMANCE_CASES=regression KAIZ_PERFORMANCE_ASSERT=1 KAIZ_SCREENSHOTS=/absolute/path/to/screenshots node tests/navigation-performance.browser.mjs

# Set KAIZ_LEARNING_URL=http://127.0.0.1:3000 for these browser checks.
node tests/curriculum-v2.browser.mjs
node tests/curriculum-v2-auth.browser.mjs
node tests/learn-cache.browser.mjs
node tests/route-transitions.browser.mjs
# Provide a disposable KAIZ_TEST_EMAIL and KAIZ_TEST_PASSWORD with saved Beginner progress.
node tests/header-release.browser.mjs
```

| Check | Result |
| --- | --- |
| TypeScript, ESLint, production builds and `git diff --check` | Passed with both the default Turbopack build and the Webpack build used for benchmarking. |
| `node --test tests/*.test.mjs` | 330 passed. The affected 11 learning-progress tests passed again after the retry setting changed. |
| `node tests/learning-progress.postgres.mjs` | PostgreSQL 17.7. All 12 migrations, 131 registered keys and 269 security and persistence assertions passed. |
| `node tests/curriculum-v2.browser.mjs` | 66 route, viewport and theme combinations passed. All 131 current and legacy lesson URLs returned successfully. |
| `node tests/curriculum-v2-auth.browser.mjs` | Two real disposable GoTrue users passed completion and undo, legacy XP, CV/NLP aliases, and owner-only progress checks through PostgREST. |
| `node tests/learn-cache.build.mjs` and `node tests/learn-cache.browser.mjs` | 89 static Learn paths, private dashboard, no guest Auth traffic from Learn, keyboard navigation, 200% text and native filter history passed. |
| `node tests/route-transitions.browser.mjs` | Four desktop and mobile configurations passed keyboard, section transitions, reduced motion and browser history. |
| `node tests/header-release.browser.mjs` | 48 cases passed with a disposable signed-in learner, including delayed browser Auth, focus, menu scrolling, theme, archive filtering and sign-out. |
| Public navigation smoke | Actual links covered Home, Roadmaps, Foundation, Beginner, the next lesson, the return to roadmap, CV specialization, the Learning Tree, Practice, Olympiads and Community. |
| HTTP and privacy | Invalid roadmap and cross-specialization lesson requests returned 404. Canonical lesson aliases returned 307. Authenticated lesson HTML and RSC were private. The expanded user ID was absent from the lesson RSC response. |

### Final slow-backend checks

Each row shows one final production-build regression trial. The 10-second injections used the mobile profile. The other trials used the good profile. The measured comparison above used the same success paths before the final change to 503 handling.

| Injection | Feedback ms | Public lesson ms | Progress settled ms |
| --- | ---: | ---: | ---: |
| Auth 500 ms | 53 | 119 | 586 |
| Auth 2 seconds | 72 | 105 | 2,105 |
| Auth 5 seconds | 55 | 122 | 5,105 |
| Auth 10 seconds | 68 | 368 | 10,318 |
| Auth 503 after 500 ms | 96 | 196 | 562 |
| Progress 500 ms | 68 | 218 | 984 |
| Progress 2 seconds | 98 | 215 | 2,498 |
| Progress 5 seconds | 96 | 179 | 5,329 |
| Progress 10 seconds | 73 | 390 | 10,190 |
| Progress 503 after 500 ms | 56 | 173 | 740 |

The 503 runs rendered the unavailable panel and restored real saved progress after retry. The final progress failure made one Data API request. Session tests also covered an expired cookie with real token rotation, an invalid cookie, dashboard resume, sign-out, signing in as a different account, a repeat click, an interrupted lesson navigation and rapid back and forward.

The desktop and mobile evidence captures show the lesson and its neutral pending progress panel during the 5-second and 10-second Data API delays. Evidence files include the sanitized baseline, candidate, stress and route smoke JSONL captures.

## Production checks for release

1. In the KAIZ Vercel project, open **Settings → Functions** and check the configured region. Check any per-function or deployment overrides. In **Observability → Functions**, compare matched paths and equal-duration windows for invocations, execution duration and cold starts. Use **Observability → CDN** for the Learn cache rate and route-level hit/miss counts.
2. In the Supabase project, check its region under the project's infrastructure or general settings. In **SQL Editor**, run the read-only query `select version from supabase_migrations.schema_migrations where version = '202611300001';` to confirm the Curriculum 2.0 registry migration before release. For query timing, inspect **Reports → Database** or Query Performance for `learning_progress` and compare with Auth request durations. The local registry has all 131 keys. Production migration state was unavailable.
3. Compare real signed-in navigation and token renewal on Kazakhstan connections after an authorized deployment. Capture the function region and database latency on the same request before recommending a region change. An expired token still needs a round trip in Proxy to persist its replacement cookie. That round trip can delay arrival of public HTML even though the link gives immediate pending feedback.
4. Compare deployed authenticated and anonymous HTML and RSC cache headers, plus equivalent Learn invocation windows. Include main-page and lesson timings from an actual Kazakhstan device to validate the targets.

## Suggested pull request description

**Stream KAIZ curriculum before saved progress**

Move public lesson and roadmap content off the signed-in progress critical path. Preserve server-side identity verification, cookie renewal, owner-scoped reads and completion writes. Add accessible navigation feedback without widening curriculum prefetching, and verify the behavior against identical production builds with a disposable Auth and database delay fixture. The release uses the existing Curriculum 2.0 migration.

<details>
<summary>Changed files</summary>

- `app/dashboard/page.tsx`
- `app/globals.css`
- `app/page.tsx`
- `app/roadmaps/(overview)/loading.tsx`
- `app/roadmaps/(overview)/page.tsx`
- `app/roadmaps/[level]/lessons/[lesson]/page.tsx`
- `app/start/[level]/page.tsx`
- `app/start/page.tsx`
- `components/atlas-entry.tsx`
- `components/competition-row.tsx`
- `components/discussion-row.tsx`
- `components/header-account.tsx`
- `components/learning/classic-lesson-contents.tsx`
- `components/learning/course-modules.tsx`
- `components/learning/course-progress.tsx`
- `components/learning/course.module.css`
- `components/learning/curriculum-entry.tsx`
- `components/learning/curriculum-v2.module.css`
- `components/learning/curriculum-v2.tsx`
- `components/learning/guided-lesson.tsx`
- `components/learning/ioai-overview.tsx`
- `components/learning/learning-link.tsx`
- `components/learning/progress-pending.tsx`
- `components/learning/recommended-unit.tsx`
- `components/learning/roadmap-progress-list.tsx`
- `components/link-pending.tsx`
- `components/main-nav.tsx`
- `components/navigation-link.tsx`
- `components/problem-row.tsx`
- `components/site-header.tsx`
- `docs/navigation-performance.md`
- `lib/auth.ts`
- `lib/data/learning-progress.ts`
- `lib/learning/course.ts`
- `lib/supabase/server.ts`
- `proxy.ts`
- `tests/classic-roadmaps.test.mjs`
- `tests/helpers/load-typescript.mjs`
- `tests/helpers/render-settled.mjs`
- `tests/ioai-content-quality.test.mjs`
- `tests/ioai-guidance.test.mjs`
- `tests/ioai-presentation.test.mjs`
- `tests/learning-progress.test.mjs`
- `tests/navigation-delay.fixture.mjs`
- `tests/navigation-performance.browser.mjs`
- `tests/progress-experience.test.mjs`

</details>
