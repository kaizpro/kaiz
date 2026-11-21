# First olympiad task — review and local demo

Base: `6122b9dc3483ad0496648a99066477e3d7beda50` from fresh `origin/main`.
Branch: `codex/first-olympiad-task`. The original Mathematics Guided Learning checkout is separate.

## Running production demo

The verified production build is served at http://127.0.0.1:3295/learn/challenges/bike-demand .
Start from Model Evaluation at http://127.0.0.1:3295/roadmaps/beginner/lessons/first-baseline%3Amodel-evaluation .

To restart it from this worktree:

```sh
npm ci
npm run build
npm start -- --hostname 127.0.0.1 --port 3295
```

## Development as a guest

From this worktree (no `.env.local` or Supabase credentials needed):

```sh
npm ci
npm run dev -- --webpack --hostname 127.0.0.1 --port 3294
```

Open http://127.0.0.1:3294/roadmaps/beginner/lessons/first-baseline%3Amodel-evaluation and follow **Next: Try Your First Olympiad Task**.
Direct task: http://127.0.0.1:3294/learn/challenges/bike-demand

If the shell already exports Supabase variables, start a guest-only process without them:

```sh
env -u NEXT_PUBLIC_SUPABASE_URL -u NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY -u NEXT_PUBLIC_SUPABASE_ANON_KEY npm run dev -- --webpack --hostname 127.0.0.1 --port 3294
```

## Reviewer map

- `lib/learning/first-olympiad-task.ts`: task/asset URLs and return URL derived from the existing lesson registry.
- `lib/learning/beginner-learning.ts`: final core recommendation leads to the task. All existing core lesson IDs and completion records remain intact.
- `app/learn/challenges/bike-demand/`: public static task using KAIZ tokens, responsive workflow, setup guidance, closed hint/reference and lesson/roadmap/archive links.
- `public/learn/challenges/bike-demand/`: unchanged attributed UCI CSV and a notebook with empty outputs and an unfilled second-attempt decision.
- Node contract tests, real-browser smoke test and Python fresh-kernel execution test are included.

No npm dependency, schema, migration, auth or production setting is changed.

## Reproduce verification

```sh
node --test tests/*.test.mjs
npm run lint
npm run typecheck
npm run build
```

Browser test reuses an existing Playwright module; no project dependency is added:

```sh
KAIZ_PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node tests/first-olympiad-task.browser.mjs
```

For notebook QA, create a Python environment outside the repository, then:

```sh
python -m pip install pandas==2.2.3 scikit-learn==1.6.1 nbformat nbclient ipykernel
python tests/bike-demand-notebook.py /tmp/kaiz-first-olympiad-browser
```

The optional argument points to the actual browser-downloaded files. Omit it to use the shipped assets. The test starts independent kernels with its own Python interpreter, checks the chronological dates, excludes leaked targets, recomputes MAE independently and verifies that only `max_depth` differs. It writes executed starter/reference evidence to `/tmp/kaiz-bike-demand-execution`.

## Demo boundaries

Local guest practice, with results and reflection in the notebook. No hosted judge, hidden test, submission storage, new XP or verified mastery. Packages must be installed once; the bundled CSV allows data loading without internet afterward. Weather is supplied observed weather, so the task does not demonstrate operational day-ahead forecasting. Repeated validation tuning can overfit this period. No production deployment is part of this change.

## Executed reference experiment

Measured on 2026-11-21, Python 3.12.8, pandas 2.2.3, scikit-learn 1.6.1, NumPy 2.3.5, SciPy 1.18.1. Both runs use 547 training days and the same 184 validation days. Same seven features, `random_state=42`, training rows only.

| Attempt | Only changed parameter | Validation MAE (rentals/day) |
| --- | --- | ---: |
| Baseline | `max_depth=2` | 1216.262001811594 |
| Second attempt | `max_depth=5` | 1113.173042959976 |

MAE reduction: 103.088958851618 rentals/day (8.5%). A deeper tree can fit more detailed relationships, but this comparison establishes improvement only on this validation period. The largest second-attempt error was 2012-10-29: actual 22, predicted 4775.67; calendar/weather features alone do not explain every day. The notebook shows this error rather than hiding it.

The starter ran unchanged and stopped at an explicit invitation to choose a second depth. A separate edited copy ran both models and printed the comparison. The packaged starter contains neither these scores nor the ready depth-5 change.

Interview version (about 30 seconds):

> KAIZ already taught a student to train and evaluate an Iris model, but the next button sent them back to more lessons. I connected that lesson to one complete, olympiad-style bike demand task. The student runs a CPU notebook, changes one thing and compares two measured attempts on the same future dates. In my reproducible experiment, changing tree depth from two to five reduced MAE from 1,216 to 1,113 rentals per day. The outcome is an experiment the student can explain, including its limitations, rather than just a completed lesson.

## Verification results

- `node --test tests/*.test.mjs`: 321 passed, zero failed/skipped.
- `npm run lint`, `npm run typecheck`, `npm run build`: passed on the unchanged locked Next.js 16.4.3. Task is statically prerendered.
- Chrome guest route tested at 320, 375, 768, 1440px in light/dark themes. Includes lesson CTA, direct entry, return links, closed/open disclosures, visible keyboard focus, notebook/CSV downloads, integrity checks and no horizontal overflow. No browser errors or external-service requests.
- Starter and depth-5 attempt executed in fresh Python kernels; both MAEs checked independently. A deliberate one-day split mutation is rejected by the QA guard.
- Official archive download also executed from the notebook without a local CSV and reproduced MAE 1216.26. This machine's Python installation lacked a default CA file, so that online-only QA used `SSL_CERT_FILE=/etc/ssl/cert.pem`. Downloading the supplied CSV avoids that environment dependency; the normal two-file path needs no such setting. TLS verification was retained.
- Existing dependency finding: `npm audit --omit=dev` reports one moderate vulnerable package, Next.js 16.4.3 (multiple upstream advisories, affected through 16.4.4). No dependency upgrade is bundled into this feature. Review/update Next separately before public deployment. One advisory: https://github.com/advisories/GHSA-mfr8-8qww-v76h .

Local evidence: `/tmp/kaiz-first-task-node-tests.log`, `/tmp/kaiz-first-task-build.log`, `/tmp/kaiz-first-olympiad-browser/` and `/tmp/kaiz-bike-demand-execution/`. Executed reference notebooks are separate from the unexecuted starter. The source CSV SHA-256 matches both the official archive and the browser download.
