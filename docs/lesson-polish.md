# KAIZ lesson experience

## Routes and display numbers

The current lesson screen and the roadmap's Study modules list share server-rendered lesson groups. Foundation, Beginner, Intermediate, Advanced and Mathematics each number their modules from one. A lesson's display number combines this position with its one-based index in its module. Extended lessons count in both positions. Recommendations still prioritize core study. Previous and next follow the displayed order, with an Extended label where applicable.

Computer Vision and NLP use their positions within Advanced, including NLP modules 5–8. A link from the combined Advanced list keeps that sequence via `?view=advanced`. Other specialization visits stay within their track. Specialization aliases continue to redirect to canonical Advanced URLs. The query only selects a navigation context. The server action validates the existing storage roadmap and `v2:` key. No display number enters an identifier or XP calculation.

Home, roadmap entry suggestions and My Learning use these numbers. The 40 earlier routes keep their teaching content and historical progress. Their progress reads now use the selected roadmap. Learning Tree topics remain independent and static. They show linked curriculum lessons where available and never offer completion or workload estimates. The AI Topics catalog and the header are unchanged.

## Access and completion

The main study sequence preserves the order of primary materials. Where a primary path is restricted, only partially verified or requires an account to run Kaggle exercises, open alternatives remain visible. The original gated materials, supplementary material and additional exercises remain available in the counted disclosure. Publisher and source notes retain the original access conditions. For example, Foundation 1.1 shows four Stepik chapters with two optional documentation links. DLS lessons surface open resources before the original enrollment-only content.

A single shared promise supplies private counts, row status and lesson controls. The read returns only lesson IDs and filters by authenticated owner, canonical roadmap, current view's lesson IDs and non-null completions (at most 24 IDs). It replaces the previous single-lesson read so the sidebar can show real counts without additional round trips. No full progress history or curriculum objects are passed to the menu client. The public lesson renders outside the private Suspense boundaries. Dense navigation links disable prefetch.

The RPC remains the sole writer. A successful response confirms the change. A transport failure or timeout triggers a fresh read of that owner's exact lesson, including undone rows. If neither response confirms state, the UI requires a fresh check before another submission. Database denials and authentication problems get separate learner guidance. Logs use an allowlist of codes. Completion is self-assessed and contributes 10 XP once. See [the migration runbook](curriculum-v2-migration.md) for the confirmed production recovery and the separate history check.

## Reproduction

Use Node 24, an isolated local Supabase stack with all migrations applied and the [navigation fixture](navigation-performance.md#repeat-the-checks). Set the public key and QA service key only for that disposable instance. Set KAIZ_PLAYWRIGHT_MODULE, KAIZ_CHROMIUM and KAIZ_EMBEDDED_POSTGRES_MODULE to the installed runner paths. The header suite uses KAIZ_TEST_EMAIL and KAIZ_TEST_PASSWORD for a local test learner with a profile username and saved Beginner progress. Run the application with the same public variables during build and start. The fixture and app run in separate terminals. Run the delay and mutation suites individually because they control the same loopback fixture.

```sh
npm ci
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54325
export KAIZ_LEARNING_URL=http://127.0.0.1:3103
node tests/navigation-delay.fixture.mjs
npm run typecheck
npm run lint
node --test tests/*.test.mjs
node tests/learning-progress.postgres.mjs
npm run build
node tests/learn-cache.build.mjs
npm run start -- --hostname 127.0.0.1 --port 3103
node tests/curriculum-v2.browser.mjs
node tests/curriculum-v2-auth.browser.mjs
KAIZ_SCREENSHOTS=/workspace/review node tests/lesson-experience.browser.mjs
node tests/header-release.browser.mjs
node tests/learn-cache.browser.mjs
node tests/route-transitions.browser.mjs
KAIZ_PERFORMANCE_ORIGINS=http://127.0.0.1:3103 KAIZ_PERFORMANCE_CASES=regression KAIZ_PERFORMANCE_ASSERT=1 node tests/navigation-performance.browser.mjs
```

The new browser suite exercises failed writes, a lost response after a real commit, an unavailable reconciliation read, refresh, XP, sidebar navigation and undo. It captures production-build pages and checks Python, DLS, an MIT exam and a Learning Tree topic at 1440, 1280, 1024, 768, 390 and 320 pixels in both themes at 100% and 200% text size. The navigation regression suite uses the direct lesson row and updated accessible button label. Its timing thresholds and request-count assertions remain unchanged.
