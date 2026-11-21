# Try Your First Olympiad Task — V1

Status: implemented and locally verified. Base: origin/main `6122b9d` (checked 2026-11-21).

## Objective and contract
After Beginner → First ML Model → Model Evaluation, a guest can open one KAIZ-authored olympiad-style task, download a CPU starter notebook, run a regression baseline on a new dataset, change one tree parameter, compare both attempts on identical held-out dates and explain the result in English. This is practice, not an official olympiad or judged submission.

## Scope and design
- `/learn/challenges/bike-demand`: static task; primary Model Evaluation CTA leads here. Return links derive from the existing lesson identity. Keep roadmap, topic, archive and existing progress IDs.
- Reuse KAIZ typography, cyan accent, semantic light/dark tokens, restrained borders and lesson disclosures. One primary download action; numbered workflow; single column on phones; 44px controls and visible focus.
- Bundle the unchanged UCI `day.csv` with attribution, license link and SHA-256. Notebook tries its adjacent CSV first, otherwise downloads the official archive with integrity verification. No KAIZ/Supabase/GPU required. Package setup needs internet once.
- Fixed chronological split: training before 2012-07-01; held-out validation from 2012-07-01. MAE in daily rentals; lower is better. No shuffling, refitting on validation, or target components (`casual`, `registered`). Weather is supplied observed weather: conditional demand estimation, not a deployable day-ahead forecast.
- Baseline: shallow decision tree; student changes only max_depth. Starter does not contain the ready improvement. A collapsed hint may show a reference experiment separately.
- No schema, auth, public settings or deployment changes. No hosted judge, leaderboard, verified mastery or new XP. Reused validation is for learning; no unbiased final-test claim.

## Implementation and verification sequence
1. Add failing navigation contract, then task identity and CTA; verify existing Beginner sequence remains intact.
2. Package data and notebook; run untouched starter and an independently edited second attempt in fresh CPU kernels. Verify split, leakage exclusion, metrics and comparison.
3. Build task UI and return navigation. Browser check from Model Evaluation, direct entry, actual notebook/CSV downloads, hints, light/dark and 320/375/768/1440 widths without Supabase.
4. Run all Node tests, lint, typecheck and production build. Review complete diff and leave local demo, reproducible commands, two executed metrics and limitations.

## Sources
Fanaee-T, H. (2013). Bike Sharing [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5W894
Dataset: https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset
License stated by UCI: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/
Archive checked successfully: https://archive.ics.uci.edu/static/public/275/bike+sharing+dataset.zip
`day.csv`: 57,569 bytes; SHA-256 `a6bcf826782d3c0fbfdcbeead17cd0884185a0dafe8ff10cd48a874ee7ba18be`.
