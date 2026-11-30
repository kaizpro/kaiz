# Curriculum 2.0 final educational and release review

The review starts from `feat/curriculum-v2` at `8d57ca5`. All 91 units were reviewed for prerequisites, time budget, study material, practical work and completion checks. The release keeps all 91 IDs and the original assignment mappings. It adds open study material to the required units that depend on partly verified, gated or historical sources. Original links are still available in each affected unit.

## Educational findings and changes

| Area | Review result |
| --- | --- |
| Foundation | Python units now pair Stepik with the public Python tutorial and local checks. The Kaggle notebook unit has a JupyterLite route. Sorting/search and prefix-sum/greedy practice are extended. Learners can start at the profile's suggested unit and use the existing readiness task to check prior skills. |
| Classical ML | NumPy and pandas now link to the publishers' documentation. The two required Andrew Ng ranges have public Google ML Crash Course sections mapped to regression, loss, classification and generalization outcomes. Kaggle units retain their original coursework and add open examples and locally reproducible checks where needed. |
| Olympiad study | The four Central University ranges remain attributed to the historical source. Their KAIZ study links cover the actual Deep-ML exercises in each week, including matrix operations, regression updates, autograd and an optimization loop. Official PyTorch sections provide a complete free route for the work introduced by the paid course. |
| Computer Vision | Stanford convolution notes and the open DLS notebook support the CNN unit. DLS segmentation now has a lecture and an open practice notebook. Transfer learning, detection and the final project use accessible tutorials and guidance. Autoencoders and GANs are extended. CV-GML remains an original extended link with Stanford theory available. |
| NLP | The DLS embeddings link now points to the correct archive directory. Language modeling, transfer learning, retrieval, interpretation and text detection have links to the exact public DLS directories with lecture and practice material. The final project offers a Stanford guide and KAIZ experiment guidance. |
| Mathematics | The first three Khan calculus units offer MIT readings and problem sets. Probability and statistics can proceed alongside ML. MIT and Khan enrichment remain selectable independently. |

The audit identified 25 core units with a primary resource that is partly accessible, enrollment-gated, paid or historically unresolved. Each now has an inspected open study source and a practice check. Core practical work may be completed using the source assignment or the alternative route where offered. Reference examples and notebook materials were inspected at their publisher links. All 53 distinct external alternative URLs responded successfully during the review. Running the complete external course workloads was outside this review.

## Core and extended study

| Roadmap | Core | Extended |
| --- | ---: | ---: |
| Foundation | 12 | 3 |
| Beginner | 12 | 6 |
| Intermediate | 10 | 1 |
| Advanced, both specializations | 16 | 8 |
| Computer Vision, within Advanced | 7 | 6 |
| NLP, within Advanced | 9 | 2 |
| Mathematics for AI | 4 | 19 |
| Unique total across tracks | 54 | 37 |

My Learning displays core and extended totals separately. All-track totals include both Advanced paths and Mathematics. A learner uses the specialization page for their readiness denominator and can pursue CV, NLP or both. A saved Advanced completion resumes in its own specialization. Extended study has a separate action after core work. Core lesson navigation skips extended units.

Core requirements have no transitive dependency on an extended unit, parallel Mathematics or the other specialization. CV assumes neural-network training before CNNs and uses that result for image modeling. NLP embeddings assume NumPy, and training-dependent NLP units assume PyTorch. A learner who already has those skills may open any unit. Entry profile selections do not set completion. The graph distinguishes required skills from helpful study and records exercise evidence.

The data is ready to inform a future Personal AI Strategist. Each unit has a stable ID, an explicit or default core classification, track, required and recommended links, theory and practice estimates, and an outcome check. Estimates range from 90 to 450 minutes per unit and are editorial planning budgets. A weekly planner can place study and practice in separate sessions and carry the longer projects across weeks. A future implementation will need learner evidence, target dates and scheduling logic.

## Source preservation and repeatable review

The private snapshot was inspected locally. Reconciliation found 63 populated cells and 22 URLs in Prep for IOAI Gold and 100 cells and 26 URLs in the Summer Plan. The 86 mapped coordinates cover 43 distinct original URLs. The maintained [source index](../content/learning/curriculum-v2/source-index.json) now includes a short English scope for each coordinate. The [resource registry](../content/learning/curriculum-v2/resources.json) holds original URLs, review states and evidence. The [DLS syllabus snapshot](../content/learning/curriculum-v2/dls-sections.json) retains 46 public section records and all 85 associated lesson identities and titles. Unit resources distinguish original/primary, alternative, and supplementary material.

To reproduce the reconciliation:

1. Obtain read-only access to the two Google Sheets identified in the index. For each, use Google Sheets API `spreadsheets.get` with the tab in `ranges`, `includeGridData=true`, and a field mask containing `spreadsheetId,sheets(properties(title),data(startRow,startColumn,rowData(values(formattedValue,userEnteredValue,hyperlink,userEnteredFormat(textFormat),textFormatRuns)))`. The snapshot used `'Лист1'!A1:Z100` and checked the remainder of the used grid for populated cells. Excel/CSV value-only exports can lose the two links in Prep for IOAI Gold cells B7 and D12.
2. Keep the authenticated API responses or the normalized snapshot in protected local storage outside Git. Pass the two Sheets JSON payloads in A/B order to `node scripts/verify-curriculum-sources.mjs /private/plan-a.json /private/plan-b.json`, or pass the one normalized snapshot. The verifier compares every linked cell with the URLs in the checked-in resource registry and prints counts and mismatched coordinates only.
3. If a source changes, examine the assignment scope and URL difference privately, then update the reviewed coordinate, normalized scope or public resource metadata. Preserve historical version and access limits. Do not add raw cell text, private URLs, access tokens, or publisher material copies. Verify new alternatives against the exact publisher section or archive directory and record what was accessible.

For a DLS refresh, read Stepik public metadata at `/api/courses/272073` and `/api/courses/272087`. Resolve the course's section IDs using `/api/sections?ids%5B%5D=<id>`, follow each section's unit IDs through `/api/units` and each unit's lesson ID through `/api/lessons` with the same query shape. Preserve the publisher order, titles, lesson URLs and public flags. Check any new body access separately. For open DLS archive alternatives, verify the exact branch and section through the publisher's GitHub contents API and inspect whether the directory includes lectures, notebooks or only assignment instructions.

Remaining limits include Spring 2026 Stepik DLS lesson bodies requiring enrollment, the paid original PyTorch course, unresolved Central University historical lesson numbering, inaccessible CV-GML, and incomplete confirmation of some exact playlist ordering. The YSDA-only entry in Prep for IOAI Gold has no course link. These source limits are retained explicitly. The open options cover the stated outcomes without claiming historical equivalence.

## My Learning screenshot finding

Opening the Previous Curriculum disclosure scrolled the browser before the old full-page capture. The header stayed pinned to its viewport, so it appeared mid-image. Separately, browser-side Auth verification in the old disposable gateway failed because its cross-origin preflight returned no allowed origin. This explained the persistent neutral Account state even though server-side progress was authenticated.

The corrected browser harness used the same application header with a local gateway that handles the browser origin. It waited for the signed-in controls, checked the header top before and after scrolling, restored the viewport to the top, and captured both a viewport and full-page screenshot. Shared Learn HTML still uses neutral account markup and remains static. The release requires no header code change.

## Verification and release

| Check | Result |
| --- | --- |
| `npm run typecheck` and `npm run lint` | Passed. |
| `node --test tests/*.test.mjs` | 329 passed, including seven curriculum integrity tests. |
| `npm run build` | Passed with disposable loopback Auth and Data API. |
| `npm run build -- --webpack` at `85c934b` | Passed for the pre-V2 application used in compatibility QA. |
| `node scripts/verify-curriculum-sources.mjs <private snapshot>` | Passed for both plans and all 43 original URLs. |
| `node tests/learning-progress.postgres.mjs` | PostgreSQL 17.12, all 12 migrations and 269 SQL assertions passed. Verified 131 exact active keys, unchanged legacy rows/timestamps, unmigrated V2 write rejection, and PostgreSQL owner, retry, undo and alias behavior. |
| `node tests/curriculum-v2.browser.mjs` | 66 route, viewport and theme combinations passed. 131 current and legacy unit routes responded successfully. |
| `node tests/curriculum-v2-auth.browser.mjs` | Two-user authenticated QA passed for signed-in header capture, legacy XP, Foundation/Mathematics, CV and NLP canonical keys, completion/undo and owner-only reads. The pre-V2 app authenticated against the same migrated database, counted legacy progress and completed and undid a legacy lesson. |
| `node tests/learn-cache.build.mjs` | 89 public Learn pages preserved static cache behavior, including query, cookie and RSC variants. My Learning remained private. |
| `git diff --check` | Passed. |

The historic capture and local gateway failure were reproduced before the corrected browser run. The completed suites reported zero test failures. Browser acceptance used the dedicated curriculum and authentication suites.

The existing registry migration is the release artifact. Its constraint permits Foundation and Mathematics under the `v2:` prefix. The action accepts both canonical roadmap IDs and validates each unit pairing. The existing RPC and trigger enforce the active registered key and authenticated ownership. Progress QA covered both Foundation and Mathematics through the browser and database.

Production rollout remains pending founder approval. See the [migration runbook](curriculum-v2-migration.md) for the planned preflight, backup, migration-first deployment, verification and data-preserving recovery.

### Suggested pull request description

> Complete the Curriculum 2.0 educational and release review. Add verified free theory and practical routes for restricted core material, preserve every original assignment and lesson ID, and make core readiness visible independently of extended study and specialization choice. Reconcile the source maps, confirm authenticated My Learning and legacy compatibility on disposable PostgreSQL, and document the migration-first rollout and safe application rollback.
