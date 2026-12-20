# Curriculum 2.0 production migration runbook

Run this only after the founders approve the release and authorize production changes. The review exercised the migration on disposable PostgreSQL.

## Preflight and backup

1. Record the approved application commit, the deployed application commit, the intended Supabase project reference and the operator. Review [202611300001_curriculum_v2_registry.sql](../supabase/migrations/202611300001_curriculum_v2_registry.sql) at the release commit. It replaces the registry's roadmap-ID check and inserts 91 rows.
2. Confirm the migration history through `202610260001_results_privacy_hardening` agrees with the repository. Confirm `202611300001_curriculum_v2_registry` is pending once, with no unexpected pending migrations, out-of-order migrations or schema drift. The check named `learning_lesson_keys_roadmap_id_check` must exist. The registry must contain the 40 expected active legacy identities, zero `v2:` identities, and the existing composite primary and foreign keys. Verify the progress RLS policies, authenticated RPC grant and trigger against `202610150001_learning_progress.sql`.
3. Schedule a low-write window. The registry constraint change takes a table lock. Stop and reschedule if there are long-running transactions, unexpected locks, or the migration cannot complete inside the maintenance window.
4. Confirm a recent recoverable database snapshot and point-in-time recovery where available. Verify the backup contains the registry, all progress rows and timestamps, and migration history. Restore-test the backup on an isolated project. Keep the backup in the approved access-controlled location. Record the backup time, recovery target and restore verification. Use aggregate preflight counts when reporting, and keep learner data out of deployment logs.
5. Rehearse both builds on a disposable database. Confirm the old build can still read, complete and undo a legacy lesson after migration. Confirm the new build can complete and undo a Foundation, Mathematics, CV and NLP lesson. Confirm the lesson registry matches the application exactly.

## Apply before deploying

1. From the approved release checkout and the independently confirmed linked production project, run `supabase db push --linked --dry-run`. Proceed only if the output lists `202611300001_curriculum_v2_registry.sql` as the sole pending change. On a mismatch, stop and reconcile migration history first.
2. Use the authorized migration workflow, `supabase db push --linked`, and record the applied version. Let the migration runner apply the constraint replacement and inserts together. Keep the existing build deployed during the migration.
3. Check the registry and progress before deploying the new build. The exact expected V2 counts are Foundation 15, Beginner 18, Intermediate 11, Advanced 24 and Mathematics 23. The CV and NLP routes share the 24 Advanced keys. No registry key uses either specialization as its storage roadmap.

   ```sql
   select roadmap_id, count(*) filter (where lesson_id not like 'v2:%' and active) as legacy,
          count(*) filter (where lesson_id like 'v2:%' and active) as curriculum_v2
   from public.learning_lesson_keys
   group by roadmap_id
   order by roadmap_id;
   ```

   Compare the actual `(roadmap_id, lesson_id)` pairs with the legacy and V2 lists in the migration chain. Verify existing learner completions and timestamps against the protected preflight baseline, accounting for legitimate activity during the rollout.
4. Deploy the approved application only after the registry check passes. Test an approved operator account from browser login to My Learning. Verify completion and undo in Foundation and Mathematics, a direct CV or NLP unit route resolving to its canonical Advanced ID, unchanged historical XP, and absence of duplicate XP across views. Check owner isolation with two approved QA accounts, then clean up test activity. Check an anonymous public Learn page still serves the prerendered experience. Monitor failed completion writes, especially RPC code `22023`, and database lock errors.

## Preview behavior and recovery

A preview connected to an unmigrated database can render the curriculum and read or write existing legacy progress. A new `v2:` completion is rejected by the existing active-key guard with `22023`. The application reports an unsuccessful save. Use a migrated disposable database for progress acceptance, and treat preview results against the old schema as browse-only for V2.

For application rollback, redeploy the last known-good build and keep the expanded registry and progress rows. The old build counts the legacy syllabus while existing V2 completions stay stored for the corrected build. For a data issue, stop the rollout and reconcile the affected keys and migration history. Prefer an additive forward repair. Preserve and reconcile any new writes before considering a separately authorized disaster-recovery restore. Keep all learner progress intact during routine rollback.

## Diagnosing a rejected completion on an existing deployment

The 2026-12-20 read-only check of the public registry configured by kaizpro.com returned HTTP 200 with an exact total of 40. All 40 active keys matched the historical curriculum (Beginner 15, Intermediate 14, Advanced 11). No V2 key was present, including `foundation / v2:python-basics`. The checked-in guard rejects that pair with SQLSTATE 22023 on the previous schema. The application previously reported this code as unknown. The registry gap is sufficient to block every V2 write. The public result cannot establish the contents of the private migration ledger or the precise error from any particular request.

1. Confirm that both the deployment’s browser and server point to the intended project. Run [the read-only SQL](learning-registry-preflight.sql) with an approved database role and compare the results to the preflight above. Inspect each result set. If the editor displays only the last result, run the SELECT statements individually. Check for version `202611300001`, the active Foundation key, authenticated execute permission, no anonymous execute permission, enabled RLS, the owner policies and the enabled guard. Compare the actual functions with the migration source. Match the registry to the canonical lists, including inactive rows. If the ledger lists the version but rows are missing, stop and investigate drift. Do not replay or mark migrations as applied.
2. If the version is pending and the schema matches, follow **Preflight and backup** and **Apply before deploying** above with separate founder approval. A UI release alone cannot repair missing keys. The deployed V2 client already expects these keys and the migration leaves the RPC signature and historical rows intact.
3. Repeat the SQL after the approved migration. Expect 40 active legacy keys, 91 active V2 keys, no inactive rows, and the Foundation flag true. Reconcile saved counts and timestamps with the protected backup. Test with two approved QA accounts as described above. Previously rejected writes need to be explicitly resubmitted by the learner after the registry is corrected.
