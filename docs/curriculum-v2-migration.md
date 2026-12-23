# KAIZ migration history reconciliation

**The production registry transaction already committed. Do not rerun 202611300001 or run a database push for this branch.** No schema or ledger change is included in the application release. A missing history row can cause a future deployment to replay live DDL. Resolve the ledger before any future migration job.

## What is known

The founder ran the original registry migration in a guarded transaction. The post-commit check showed 131 keys, six progress rows retained at that time, both learning tables protected by RLS, Foundation 1.1 present and successful completion in production. The fresh public read against the deployed app's Supabase project returned the exact 131 active pairs. Legacy totals are 15 Beginner, 14 Intermediate and 11 Advanced. Current totals are 15 Foundation, 18 Beginner, 11 Intermediate, 24 Advanced and 23 Mathematics. CV and NLP reuse Advanced. Do not require the live progress count to stay at six.

The following assessment compares the twelve repository files with historical observations. No privileged live catalog, backup or current ledger was available in this session. No whole migration is confirmed missing or partially applied today. The October 15, 2026 [launch inventory](content-design-launch.md) listed versions 1–7. The [October 19 inventory](kazakhstan-results-release-2026-10-19.md) described nine migrations through learning progress. The founder more recently saw October 12 as the last **registered** migration. Verify the same project and the complete ledger to resolve the discrepancy. An effective feature alone cannot establish ledger state.

| Version and migration | Evidence and remaining comparison |
| --- | --- |
| 202609200001 initial_schema | Historically registered. Check schema, enums, pgcrypto, auth trigger, policies, avatar bucket and access. Compare the final definitions after subsequent changes. |
| 202609210001 milestone1_hardening | Historically registered. Inspect handle_new_user replacement and execution revocations. |
| 202609210002 competition_results_foundation | Historically registered. Verify result sets, participant backfill, links and visibility policies. Account for later column restrictions. |
| 202609220001 discussions_milestone | Historically registered. Verify post scores, reply counts, triggers, moderation functions and policies. |
| 202609300001 problem_archive_foundation | Historically registered. Check problem, performance and statistic relations, validation and access. |
| 202610040001 problem_archive_integration_hardening | Historically registered. Verify composite links, linked competition backfill, private performance guard, policy and revocations. |
| 202610070001 external_account_security | Historically registered and guard observed enabled. Check the function, trigger and denied client TRUNCATE/TRIGGER. |
| 202610120001 competition_presentation | Registered per founder, application reported in October inventory. All three tables need non-null JSONB, empty-object defaults, object and 16,000-byte checks. |
| 202610150001 learning_progress | Physical effects observed. Possibly manual or historically registered. Verify key constraints, RPC, owner policies, timestamp guard, indexes and grants. Resolve conflicting history before repair. |
| 202610160001 personal_problem_progress | Absent in October inventory. Current state unverified. Check problem_progress, guard, status RPC, score validators and own_problem_practice security-invoker/barrier view. |
| 202610260001 results_privacy_hardening | Unverified. Inspect restricted result columns, audit and publication RPCs, admin checks, security modes, search paths and grants independently of practice. |
| 202611300001 curriculum_v2_registry | Manual application confirmed. No history repair reported. Verify the widened roadmap check, exact active pairs and existing FKs before considering a ledger-only repair. |

## Read-only checks for the founder

1. Confirm project reference and environment against the deployed app in the authenticated consoles. Record UTC, database version, operator and reviewed Git SHA. Save outputs privately. Run these SQL Editor queries separately from any write.
2. Run [the learning checks](learning-registry-preflight.sql) for constraints, trigger, functions, policies, privileges, RLS and aggregate counts. [The catalog comparison](migration-catalog-check.sql) is a single read-only transaction. Run it in full. It compares 287 sorted groups with the final state built from all twelve migrations in a fresh PostgreSQL 17.9 database using the repository's disposable Supabase fixture. The expected result on that fixture is zero differences. Missing relations referenced directly cause a SQL error, which also requires investigation.
3. Compare each reported group with its canonical SQL. Inspect definitions with pg_get_constraintdef, pg_get_triggerdef, pg_get_functiondef and pg_get_viewdef, policies in pg_policies and privileges in information_schema. Check routine owners, role membership, effective inherited grants, schema usage, other storage policies and default privileges separately. Managed extension placement, owner defaults, role grants or PostgreSQL formatting can cause benign differences. A digest is a triage aid. It cannot prove the execution date, data history, or absence of drift outside the query.

```sql
begin transaction read only;
select current_setting('server_version'), current_database();
select version,name from supabase_migrations.schema_migrations order by version;

-- Both roles should return zero exposed private result columns.
select r.role_name, count(*) filter (where has_column_privilege(
  r.role_name, 'public.' || t.rel, t.col, 'SELECT')) as exposed
from (values ('anon'),('authenticated')) r(role_name)
cross join (values ('competition_result_sets','created_by'),
 ('competition_result_sets','updated_by'),('competition_results','created_by'),
 ('competition_results','updated_by'),('competition_results','metadata'),
 ('competition_results','external_reference')) t(rel,col)
group by r.role_name;

-- Inspect the complete definitions locally, including who can call them.
select oid::regprocedure, pg_get_userbyid(proowner), prosecdef, proconfig,
 has_function_privilege('anon',oid,'EXECUTE') as anon_exec,
 has_function_privilege('authenticated',oid,'EXECUTE') as member_exec,
 pg_get_functiondef(oid)
from pg_proc where pronamespace='public'::regnamespace and proname in
('guard_learning_progress','set_learning_completion','guard_problem_progress',
 'set_problem_status','practice_score_range','validate_private_practice_score',
 'get_competition_result_audits','set_competition_results_publication');
rollback;
```

4. Compare historical DML in the protected restore against migration-time evidence, including participant names and result-set assignment, linked performance context, discussion counters, avatar configuration and seeded keys. Subsequent legitimate edits can change values. Keep evidence aggregate and preserve original records. Test authorization and mutations only on an isolated copy with temporary users.

## Decision and controlled repair

- Ledger entry plus full effects verified means leave it alone. Ledger entry with missing or incorrect effects means drift. Missing entry with no effects means pending. Missing entry with incomplete effects means partial. In all three mismatch cases stop and review a separate targeted forward fix or authorized release. Never mark an incomplete version applied.
- A missing entry with **all** effects independently verified, including data changes and superseding definitions, is eligible for a history-only repair. Record the evidence per exact version. If there are unknown versions, conflicting project IDs or unclear results, stop.
- Before any repair, pause migration automation, confirm a recent recoverable snapshot and PITR target where available, and export the ledger, grants, registry and progress with timestamps to approved encrypted storage. Verify a restore on a separate project. Rehearse the exact history repair there. Review a before/after ledger diff, unchanged schema and unchanged data. Require explicit founder approval for each production version.
- In an authenticated checkout of the reviewed SHA, verify the linked project again and run `supabase migration list --linked`. Only for one approved, proven missing ledger entry run `supabase migration repair <verified-version> --status applied --linked`. This edits the ledger. It does not execute the migration. Replace the placeholder with that single version. After each repair repeat the ledger query, list, catalog and data checks. Stop on any unexpected difference. A dry run of the future release plan may follow a clean reconciliation. Do not apply pending SQL as part of this procedure.
- On an incorrect history edit, stop automation and use the saved ledger and restore rehearsal to prepare a separately approved correction. Never drop registry keys, overwrite new progress, or roll the database back to undo a UI release. An app rollback can leave the additive registry in place.
