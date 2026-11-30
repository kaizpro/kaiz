# KAIZ Curriculum 2.0

See the [final educational and release review](curriculum-v2-final-review.md) for current readiness counts, verification, and source maintenance.

## Founder review

Curriculum 2.0 replaces the default 40-lesson roadmap with 91 units. Four stages guide students from Python to independently evaluated AI models. Mathematics continues in parallel. Advanced includes both Deep Learning School semesters and dedicated Computer Vision and NLP views. Each unit separates study, practice, and a self-check. The directory offers four starting profiles and students can open any unit at any time.

The implementation is based on canonical `main` at `85c934b` (platform redesign PR #72). No `feat/curriculum-v2` remote ref was advertised and the available Git history contained no matching interrupted implementation. The pre-existing topic and lesson registries contained 85 public topics and 40 progress-bearing lessons. The visual implementation reuses the approved roadmap cards, artwork, tokens, typography and progress controls.

## Curriculum structure

| View | Units | Modules and unit counts |
| --- | ---: | --- |
| Foundation | 15 | Python programming 5, programming practice 6, mathematical foundations 3, foundation readiness 1 |
| Beginner | 18 | NumPy and Pandas 5, supervised learning and first models 5, data preparation and stronger baselines 4, readiness and forecasting 4 |
| Intermediate | 11 | Micrograd 3, Central University and Deep-ML 4, PyTorch and reproducible training 2, Olympiad readiness 2 |
| Advanced | 24 | DLS Semester 1 and supplementary vision study 13, DLS Semester 2 and supplementary language study 11 |
| Mathematics for AI | 23 | AP Calculus BC 5, MIT single-variable calculus 10, Khan multivariable calculus 3, MIT multivariable calculus 4, probability and statistics 1 |
| Computer Vision | 13 | Neural networks 5, computer vision 4, generative models and project 3, supplementary study 1 |
| NLP | 11 | Embeddings and sequence models 4, Transformers and GPT 3, evaluation and project 3, supplementary study 1 |

Advanced owns the CV and NLP units. Its specialization views display the same units, completion and XP. Foundation contains 42 Codeforces problems across six skills, matched by contest ID, index, official name and rating in the public problemset API. Core study uses a readiness subset in each group, and ratings above 1300 are extended. Programming practice and the stage self-checks are KAIZ additions.

The current course paths retain the two Python scopes, both data-library explanations, the NumPy 100 exercises, the three Pandas difficulty bands, the exact Andrew Ng playlist range and full assignment, the full Kaggle courses, and the mathematics exams. Kaggle and ML theory can run in parallel. The original full 3Blue1Brown playlists remain available with selected publisher chapter links. Advanced and extended math have their own entry points.

The Summer Plan’s July Week 2 starts Intermediate with one Micrograd video, Central University lessons 1, 2.4 and 3–5, and Deep-ML practice. Weeks 3 and 4 and August Week 1 retain the exact next lesson ranges and two distinct Deep-ML exercises each. PyTorch appears after these weeks, with free official tutorials as the readiness path.

## Source reconciliation

| Source | Populated cells | Mapped coordinates | Unique original URLs | Repeated work |
| --- | ---: | ---: | ---: | --- |
| Prep for IOAI Gold | 63 | 23 | 22 | Multivariable Unit 3 at F7 and G7. LeetCode repeats with distinct Easy/Medium and Hard requirements. |
| Summer Plan | 100 | 63 | 26 | Two algebra weeks, two Stepik Python ranges, recurring MIT sections and exams, four Central University ranges, four Deep-ML practice weeks, and the later DLS 1 reference. |

The 86 mapped coordinates include educational cells, linked assignments, phase context and CV/NLP role flags. There are 43 distinct original URLs across both sheets. Prep for IOAI Gold cells B7 and D12 each have two distinct links. Extraction used the Sheets cell-level `hyperlink`, `textFormatRuns.format.link`, typed link format and entered text. Both sheets were inspected through Z100 and a values read confirmed rows 101–1000 were empty. The development snapshot retains original text, URLs, rich-link offsets, cell coordinates, historical dates, notes and both sheet IDs. It is stored separately from the repository at `/workspace/scratch/kaiz-curriculum/source-snapshot.json`. The checked-in [source index](../content/learning/curriculum-v2/source-index.json) contains mapped coordinates, resource IDs and theory/practice roles.

The source dates and placement are historical context. The apparently out-of-order October ranges in Prep for IOAI Gold remain verbatim in the snapshot. Its daily planning instructions, goals and expected medals are historical material. The product uses editorial workload guidance and self-checks, and never promises a competitive result. Sheet headings, blank space and dates carry no learner progress. Yes/No flags describe resources. Source A’s unlinked YSDA reference and Source B’s historical Central University lesson scope remain unresolved. The YSDA unit labels the available study as a KAIZ selection.

Sources provided by the founders are [Prep for IOAI Gold](https://docs.google.com/spreadsheets/d/1v6LvUmi02gX8RrzIuzNbmF5pnCgMBFiCVZedFwCC65g/edit?gid=0), [Summer Plan](https://docs.google.com/spreadsheets/d/1kWZ9_5tsj1GjHygU0-IDvtDroL4BcSuKfA-eYPxekek/edit?gid=0).

## Resource review

The [review register](../content/learning/curriculum-v2/resources.json) records each original URL and each KAIZ-selected resource with publisher, title, language, purpose, exercises, access, verification state and review date. The source index joins the original URLs to source cells. Review date is 2026-11-30.

| Status | Original URLs | Evidence and limitations |
| --- | ---: | --- |
| Content inspected | 18 | Publisher syllabus, catalog, course repository or material inspected. Includes both MIT courses, both original Python URL forms, Teach-in, Deep-ML, NumPy 100, 3Blue1Brown, LeetCode, Stanford, YSDA, Micrograd and Voita NLP. |
| Public description verified | 9 | Seven Kaggle courses and two Keith Galli tutorials. Course descriptions and named lessons were checked where accessible. Signed-in exercise execution and video playback were outside the review. |
| Partially accessible | 11 | Eight Khan units, the Andrew Ng playlist and two Russian data-library playlists. Exact original ranges and URLs remain available. Full playlist ordering and some unit exercise pages were unavailable. |
| Login or enrollment required | 2 | Spring 2026 DLS course and lesson metadata are public. The API marks the individual lessons non-public. The body, homework execution and enrollment availability were unconfirmed. |
| Paid | 1 | Stepik PyTorch course 186169 marks access as paid and reported a listed price of ₽2,550. KAIZ uses the free PyTorch Basics sequence for core work. |
| Historical assignment unresolved | 1 | Central University’s current public course description confirms programming, ML and maths. The exact historical numbered syllabus could not be resolved. The original numbers are retained alongside free practice and reading. |
| Inaccessible during review | 1 | CV-GML channel review was blocked. Stanford CS231n and DLS provide accessible complementary theory. |

DLS alternatives include the publisher’s open course archives, PyTorch tutorials, Stanford handouts, the YSDA materials and Voita’s course as appropriate. These alternatives support the same KAIZ readiness outcomes. The courses and private course services may require enrollment for submissions. DLS and Stanford editions are identified where the provider exposes them. The YSDA CV homework link is a third-party archive. The program uses its task materials as optional practice.

## Verified DLS progression

The [Semester 1 Stepik record](https://stepik.org/api/courses/272073) and [Semester 2 Stepik record](https://stepik.org/api/courses/272087) lead to 25 and 21 ordered sections. The [syllabus snapshot](../content/learning/curriculum-v2/dls-sections.json) has all 47 Semester 1 and 38 Semester 2 lesson metadata entries. Each unit links the assigned sections and associated lectures, seminars, homework and projects in sequence. The product distinguishes the open KAIZ practice route from the enrolled publisher path.

| Semester 1 order | Study unit | Stepik sections |
| ---: | --- | --- |
| 1 | Machine learning and linear models | 1–6, onboarding, introduction to AI, ML and linear models with homework |
| 2 | Ensembles and competition model selection | 7–8, ensembles/model selection and ML competition homework |
| 3 | Neural networks with PyTorch | 9, neural-network lecture, PyTorch seminar and supplementary maths |
| 4 | Convolutional and fully connected networks | 10–11, lectures, PyTorch CNN seminar and homework |
| 5 | Train networks reliably | 12, advanced training lecture and seminar |
| 6 | CNN architectures and fine-tuning | 13–14, image classification lecture/seminar and Simpsons classification homework |
| 7 | Semantic segmentation | 15–16, segmentation lectures and seminars, then homework |
| 8 | Explainable AI for vision models | 17, additional explainability lecture and seminar |
| 9 | Object detection | 18–19, lecture, seminar and homework |
| 10 | Generative models and autoencoders | 20–21, lecture, seminar and homework |
| 11 | Generative adversarial networks | 22–23, GAN and StyleGAN seminars, then homework |
| 12 | Semester 1 final project | 24–25, project and extra-credit section |

| Semester 2 order | Study unit | Stepik sections |
| ---: | --- | --- |
| 1 | Text processing and word embeddings | 1–3, onboarding, embeddings, text processing and ranking homework |
| 2 | Recurrent models for text classification | 4–5, RNN lecture, seminar and classification homework |
| 3 | Language modeling | 6–7, lecture, seminar and homework |
| 4 | Machine translation and attention | 8, lecture and seminar |
| 5 | The Transformer architecture | 9, lecture and seminar |
| 6 | Pretraining and fine-tuning language models | 10–11, lecture, BART summarization seminar and Transformer homework |
| 7 | GPT, zero-shot learning and retrieval | 12–14, GPT lectures, RAG seminar and homework |
| 8 | Interpret transformers and evaluate text detectors | 15–17, lectures, seminars and text-detection homework |
| 9 | Cloud materials and language-model agents | 18–19, supplemental material |
| 10 | Semester 2 final project | 20–21, project and extra-credit section |

## Previous curriculum retention

All 12 previous modules stay accessible for legacy review, and the former 40-lesson order is superseded in the default roadmap. This table classifies which educational purpose carries forward.

| Previous module | Treatment in Curriculum 2.0 |
| --- | --- |
| Python, with algebra alongside | Covered by exact Stepik, Kaggle Python and Teach-in assignments in Foundation. |
| NumPy, then Pandas | Covered by reviewed original sources in Beginner. |
| Build your first ML baseline | Publisher study supersedes the old module. The KAIZ bike-demand baseline is retained for an independent validation and reproducibility check. |
| Understand training, then choose a direction | Covered by Micrograd, the free PyTorch route, DLS and explicit CV/NLP choices. |
| Work with numerical and tabular data | NumPy and Pandas are covered by the new sequence. KAIZ descriptive statistics fills the sampling and uncertainty gap. |
| Prepare data deliberately | Covered by Kaggle Data Visualization, Feature Engineering and Intermediate ML. |
| Build a classical model | Covered by Andrew Ng and Kaggle. The baseline exercise connects them to practice. |
| Validate before competing | Cross-validation and leakage are taught by Kaggle. KAIZ validation material supports Olympiad experiment design. |
| Make evaluation match the task | Relevant KAIZ validation and metric reasoning retained in the baseline and competition experiment. |
| Build a trainable representation | Superseded by PyTorch and DLS. |
| Run controlled experiments | KAIZ experiment tracking and tuning retained as part of one reproducible experiment. Ensembles are covered by source courses. |
| Study, solve and upsolve | Problem Archive and Kaggle workflow remain optional practice within the Olympiad readiness milestone. |

The official 2027 syllabus was used to identify a small unsupervised-methods extension. The core additions also include probability and uncertainty, practice organization, and experiment reproducibility. [Official IOAI 2027 syllabus](https://ioai-official.org/wp-content/uploads/2026/11/IOAI_Syllabus.pdf)

## Progress and routes

The migration extends the existing `learning_lesson_keys` table and seeds 91 `v2:` keys. The composite progress key and existing authorization, owner-only RLS, timestamp guard and idempotent completion RPC stay in force. CV and NLP are views over canonical Advanced keys. Specialization lesson aliases redirect to those same canonical URLs. Each saved completion contributes 10 Learning XP. An undo removes the one contribution.

Previous records and timestamps remain in place. My Learning includes their XP and displays accessible previous lessons in its own disclosure. The previous stages are reachable with `?view=legacy`. Previously shared lesson URLs and `/start` routes still resolve. There is no confirmed one-to-one equivalence between the old lesson scopes and the new units, so none of the historical completions is transferred. Skill Atlas remains addressable with `?view=map`; the home Atlas now offers Foundation and points its map link at the independent Learning Tree. The 85 public topics still render statically and now link to their relevant current roadmaps.

## Planning data

The [typed curriculum](../lib/learning/curriculum-v2/index.ts) exposes one versioned unit identity, stage, track and module, distinct assumed and recommended prerequisites, outcomes, publisher and assignment references, independent practice and completion evidence, difficulty, editorial theory/practice workload, source coordinates and Learning Tree topic mappings. V2 records and the legacy relationship field are available separately. The profile chooser recommends entry points without changing progress or locking exploration. A future planner still needs collected learner goals and weekly time budget, scheduling logic, and a way to record evidence of prior knowledge. Current completion is a self-report.

External resources and course metadata are local build inputs. Public Learn uses its existing prerender and proxy exclusions. Roadmap views use existing request-scoped learning-progress reads where the user is authenticated.

## Release preparation

Review the current branch with `git diff origin/main...HEAD`. The change covers the roadmap and My Learning routes, home Atlas links and related topic recommendations, curriculum data and components, additive SQL registry, and regression checks. Apply [the registry migration](../supabase/migrations/202611300001_curriculum_v2_registry.sql) before enabling V2 progress in an authorized deployment. Existing lesson keys and data remain usable before and after the migration.

Suggested pull request title is **Replace the KAIZ roadmaps with Curriculum 2.0**.

> Introduces four guided roadmap stages, a parallel Mathematics track and DLS-based CV and NLP specializations from the two founder-provided plans. Adds four entry recommendations, source and resource review records, structured practice and readiness checks, and a versioned progress registry. Preserves previous lessons, historical XP, the Learning Tree and the approved KAIZ visual design.

## Verification

| Command | Result |
| --- | --- |
| `npm ci` | Installed the locked dependencies. |
| `npm run typecheck` | Passed. |
| `npm run lint` | Passed. |
| `node --test tests/*.test.mjs` | 327 passed. Tests include source coverage, complete unit IDs and references, prerequisites, the July Week 2 transition, both DLS syllabuses, access-status assertions and historical completion relationships. |
| `npm run build` | Passed with disposable loopback Auth and Data API configured. |
| `node tests/learn-cache.build.mjs` | Passed. All 89 public Learn pages are prerendered, private dashboard cache is disabled, query/cookie/RSC variants preserve cache behavior and unknown topic routes return 404. |
| `node tests/learning-progress.postgres.mjs` with local PostgreSQL 17.12 | 265 assertions across 12 migrations. The fixture proves pre-migration rows and timestamps survive. Registry contains 131 keys. RLS, concurrent retries, undo and duplicate credit are covered. |
| `node tests/curriculum-v2.browser.mjs` on the loopback production build | 66 route, viewport and theme combinations. Verified 320px, 375px and 1440px layouts, 200% text at 320px, four entry recommendations and 131 unit or legacy lesson routes. |
| `node tests/curriculum-v2-auth.browser.mjs` on disposable GoTrue and PostgREST | Passed with two temporary users. Tested email sign-in, historical XP, completion and undo, shared Advanced/CV XP, refresh and private owner-only reads. Deleted both accounts after the check. |
| `git diff --check` | Passed. |

The browser suites used the installed Chromium and an isolated Playwright installation. The first dev-server screenshot run hit disk capacity while downloading the full Supabase stack. QA resumed with the production build and a smaller disposable Auth, Data API and PostgreSQL stack. No hosted services were used. The dedicated browser matrices were used for this review. The older opt-in browser suites were not all rerun.

Rendered screenshots are in `/workspace/shared/downloads/kaiz-curriculum`. The review archive pairs the overview, all stages, Mathematics, specializations and sample DLS units with desktop and mobile light/dark captures. It also includes the profile chooser and authenticated My Learning.

## Changed files

- Roadmaps and private progress presentation. `app/start/page.tsx`, `app/start/[level]/page.tsx`, `app/roadmaps/[level]/lessons/[lesson]/page.tsx`, `app/roadmaps/actions.ts`, `app/dashboard/page.tsx`.
- Learning navigation. `app/page.tsx`, `app/atlas.css`, `app/learn/[slug]/page.tsx`, `components/atlas-entry.tsx`, `components/learning/source-topic-row.tsx`.
- UI and curriculum. `components/learning/curriculum-entry.tsx`, `components/learning/curriculum-v2.tsx`, `components/learning/curriculum-v2.module.css`, `components/learning/roadmap-progress-list.tsx`, `lib/learning/curriculum-v2/`, `content/learning/curriculum-v2/`.
- Progress registry and ownership checks. `supabase/migrations/202611300001_curriculum_v2_registry.sql`, `supabase/tests/learning_progress_security.test.sql`, `tests/learning-progress.postgres.mjs`.
- Curriculum and presentation verification. `tests/curriculum-v2*.mjs` and the existing affected unit, navigation and browser suites. The full path inventory is available with `git diff --name-status origin/main...HEAD`.
