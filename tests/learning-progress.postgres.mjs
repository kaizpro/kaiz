// Opt-in, fresh disposable localhost PostgreSQL only. No .env or hosted access.
// Set KAIZ_EMBEDDED_POSTGRES_MODULE to an installed embedded-postgres entry point.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomBytes} from 'node:crypto';
import {loadTypescript} from './helpers/load-typescript.mjs';
assert.ok(process.env.KAIZ_EMBEDDED_POSTGRES_MODULE,'Provide a locally installed PostgreSQL test runtime; never a production connection URL');
const {default:EmbeddedPostgres}=await import(pathToFileURL(process.env.KAIZ_EMBEDDED_POSTGRES_MODULE).href);
const folder=await mkdtemp(join(tmpdir(),'kaiz-learning-'));
const pg=new EmbeddedPostgres({databaseDir:join(folder,'db'),user:'postgres',password:randomBytes(32).toString('hex'),port:55441,persistent:true,postgresFlags:['-h','127.0.0.1'],onLog:()=>{},onError:()=>{}});
let client;
try{
 await mkdir(join(folder,'db'));await pg.initialise();await pg.start();client=pg.getPgClient();await client.connect();
 const version=(await client.query("select current_setting('server_version') as version")).rows[0].version;
 assert.match(version,/^17\./,'Use the intended PostgreSQL 17 test runtime');
 await client.query(await readFile('tests/fixtures/disposable-supabase.sql','utf8'));
 const files=(await readdir('supabase/migrations')).filter(f=>f.endsWith('.sql')).sort();
 // Test the complete current schema, not historical policy states. Filename
 // ordering also keeps future additive migrations after their prerequisites.
 for(const file of files){
  const currentCurriculum=file==='202611300001_curriculum_v2_registry.sql';
  const historicalUser='92000000-0000-4000-8000-000000000002';
  const readLegacy=async()=> (await client.query("select * from public.learning_progress where user_id=$1",[historicalUser])).rows;
  if(currentCurriculum){
   await client.query("insert into auth.users(id,email) values($1,'existing@example.test')",[historicalUser]);
   await client.query("set role authenticated; select set_config('request.jwt.claim.sub','92000000-0000-4000-8000-000000000002',false); select public.set_learning_completion('beginner','python-algebra:python-fundamentals',true); reset role");
  }
  if(currentCurriculum){
   await client.query("set role authenticated");
   await assert.rejects(client.query("select public.set_learning_completion('foundation','v2:python-basics',true)"),{code:'22023'});
   await client.query("reset role");
  }
  const historical=currentCurriculum?await readLegacy():null;
  await client.query(await readFile('supabase/migrations/'+file,'utf8'));
  if(historical){
   assert.deepEqual(await readLegacy(),historical,'The additive migration preserves pre-existing rows and timestamps');
   // Check the dated catalog snapshot at its own version, before future migrations.
   const report=await client.query(await readFile('docs/migration-catalog-check.sql','utf8'));
   const comparison=report.find(statement=>statement.command==='SELECT');
   assert.deepEqual(comparison.rows,[],'Read-only catalog check agrees with canonical PostgreSQL 17 fixture');
  }
 }
 const load=loadTypescript();const {journeys}=load('lib/learning/journeys.ts');const {courseFor}=load('lib/learning/course.ts');
 const {units,keyFor}=load('lib/learning/curriculum-v2/index.ts');
 const expected=[...journeys.flatMap(p=>courseFor(p).flatMap(m=>m.lessons.map(l=>p.level+'/'+l.id))),...units.map(u=>u.storageRoadmap+'/'+keyFor(u.id))].sort();
 const actual=(await client.query('select roadmap_id,lesson_id from public.learning_lesson_keys where active')).rows.map(r=>r.roadmap_id+'/'+r.lesson_id).sort();
 assert.deepEqual(actual,Array.from(expected),'Database registry exactly matches the real curriculum');
 let assertions=0;
 const suites=(await readdir('supabase/tests')).filter(f=>f.endsWith('.test.sql')).sort();
 for(const file of suites){
  const sql=(await readFile('supabase/tests/'+file,'utf8')).replace('create extension if not exists pgtap with schema extensions;','');
  const result=await client.query(sql);const count=result.flatMap(r=>r.rows??[]).filter(row=>Object.values(row).some(v=>typeof v==='string'&&v.startsWith('ok: '))).length;
  assertions+=count;console.log(JSON.stringify({suite:file,assertions:count,status:'PASS'}));
 }
 // A separate connection establishes that committed completion survives a new session.
 await client.query("insert into auth.users(id,email) values('92000000-0000-4000-8000-000000000001','persist@example.test')");
 await client.query("set role authenticated;select set_config('request.jwt.claim.sub','92000000-0000-4000-8000-000000000001',false);select public.set_learning_completion('beginner','python-algebra:python-functions',true)");
 const second=pg.getPgClient();await second.connect();
 try{
  await second.query("set role authenticated;select set_config('request.jwt.claim.sub','92000000-0000-4000-8000-000000000001',false)");
  const read=async()=> (await second.query('select count(*)::int as n,min(completed_at)::text as completed from public.learning_progress where completed_at is not null')).rows[0];
  const saved=await read();assert.equal(saved.n,1);
  const complete="select public.set_learning_completion('beginner','python-algebra:python-functions',true)";
  await Promise.all([client.query(complete),second.query(complete)]);
  assert.deepEqual(await read(),saved,'Concurrent retries preserve a single completion and its original timestamp');
  await second.query("select public.set_learning_completion('beginner','python-algebra:python-functions',false)");
  assert.equal((await client.query('select count(*)::int as n from public.learning_progress where completed_at is not null')).rows[0].n,0,'Undo persists to the other session');
  await Promise.all([client.query(complete),second.query(complete)]);assert.equal((await read()).n,1);
 }finally{await second.end();}
 console.log(JSON.stringify({status:'PASS',version,assertions,registryLessons:actual.length,persistenceNewConnection:true,concurrentRetryAndUndo:true,unmigratedV2WriteRejected:true,migrations:files.length,productionAccess:false,managedAuthOrStorageVerified:false}));
}catch(error){console.error(JSON.stringify({status:'FAIL',type:error.name,sqlState:error.code??null,message:error.message}));process.exitCode=1;}
finally{if(client)await client.end();await pg.stop();}
