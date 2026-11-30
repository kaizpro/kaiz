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
