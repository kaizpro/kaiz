-- Run in the approved project's SQL editor with read access to migration history.
-- No learner IDs, private rows or provider messages are returned.
begin transaction read only;

select version, name from supabase_migrations.schema_migrations
order by version desc limit 15;

select roadmap_id,
  count(*) filter (where active and lesson_id not like 'v2:%') as legacy,
  count(*) filter (where active and lesson_id like 'v2:%') as v2,
  count(*) filter (where not active) as inactive
from public.learning_lesson_keys group by roadmap_id order by roadmap_id;

select exists (
  select 1 from public.learning_lesson_keys
  where roadmap_id = 'foundation' and lesson_id = 'v2:python-basics' and active
) as foundation_1_1_registered,
  has_function_privilege('authenticated','public.set_learning_completion(text,text,boolean)','EXECUTE') as authenticated_rpc,
  has_function_privilege('anon','public.set_learning_completion(text,text,boolean)','EXECUTE') as anonymous_rpc;

select conrelid::regclass, conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid in ('public.learning_lesson_keys'::regclass,'public.learning_progress'::regclass)
order by conname;

select relname, relrowsecurity from pg_class
where oid in ('public.learning_lesson_keys'::regclass,'public.learning_progress'::regclass);

select tablename, policyname, roles, cmd, qual, with_check
from pg_policies where schemaname = 'public'
  and tablename in ('learning_lesson_keys','learning_progress');

select tgenabled, pg_get_triggerdef(oid)
from pg_trigger where tgrelid = 'public.learning_progress'::regclass and not tgisinternal;
select pg_get_functiondef('public.guard_learning_progress()'::regprocedure),
       pg_get_functiondef('public.set_learning_completion(text,text,boolean)'::regprocedure);

select count(*) as progress_rows, count(completed_at) as completed_rows,
       max(updated_at) as most_recent_update from public.learning_progress;
select count(*) as transactions_over_one_minute from pg_stat_activity
where datname = current_database() and xact_start < now() - interval '1 minute';
select relation::regclass, mode, granted, count(*) from pg_locks
where relation in ('public.learning_lesson_keys'::regclass,'public.learning_progress'::regclass)
group by relation, mode, granted;

rollback;
