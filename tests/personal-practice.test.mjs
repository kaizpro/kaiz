import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {loadTypescript} from './helpers/load-typescript.mjs';
const load=loadTypescript();
const {practiceScoreBounds,validatePracticeScore}=load('lib/validation/problem.ts');

test('every catalogued source has a stable internal detail route, including held and unavailable sources',async()=>{
 const {buildPracticeArchive,getArchiveSource}=load('lib/learning/unified-archive.ts');
 const items=buildPracticeArchive([]);assert.equal(items.length,31);assert.equal(new Set(items.map(i=>i.href)).size,31);
 for(const item of items){assert.match(item.href,/^\/problems\/sources\//);assert.equal(getArchiveSource(encodeURIComponent(item.id)).id,item.id);}
 for(const id of ['__proto__','missing','%GG','publisher%253Abeginner'])assert.equal(getArchiveSource(id),undefined);
 const Page=load('app/problems/sources/[id]/page.tsx').default;
 for(const id of ['source-a-problem-2','source-a-problem-10']){const html=renderToStaticMarkup(await Page({params:Promise.resolve({id})}));assert.match(html,/Back to archive/);assert.match(html,/detail page remains available/);assert.doesNotMatch(html,/href="https:|Mark Solved|Raw score/);}
 const parent=renderToStaticMarkup(await Page({params:Promise.resolve({id:'source-a-problem-20'})}));assert.match(parent,/Catalogued source entries/);assert.match(parent,/source-a-problem-27/);assert.match(parent,/Solve on Source/);
});
test('generic error-page titles and unsafe source URLs never become active task links',()=>{
 const {buildPracticeArchive,publicExternalUrl}=load('lib/learning/unified-archive.ts');
 const items=buildPracticeArchive([]);assert.ok(items.every(i=>!i.title.includes('Your Home for Data Science')));
 for(const item of items.filter(i=>['held','unavailable'].includes(i.availability)))assert.equal(item.originalHref,null);
 for(const href of ['javascript:alert(1)','http://example.test','https://user:pass@example.test','https://www.kaggle.com/t/private-capability'])assert.equal(publicExternalUrl(href),null);
 const {hasStatementPermission}=load('lib/learning/problem-detail.ts');assert.equal(hasStatementPermission({}),false);assert.equal(hasStatementPermission(null),false);assert.equal(hasStatementPermission({statement_permission:'granted'}),true);assert.equal(hasStatementPermission({statement_license:'CC-BY-4.0'}),true);
});
test('metric-aware scores preserve direction, zero, signed metrics and source-backed maximums',()=>{
 for(const metric of ['Accuracy','F1','F1 macro','AUC','ROC-AUC']){assert.equal(validatePracticeScore('0',metric),null);assert.equal(validatePracticeScore('1',metric),null);assert.ok(validatePracticeScore('1.01',metric));assert.ok(validatePracticeScore('-0.1',metric));}
 assert.equal(validatePracticeScore('99','Accuracy (%)'),null);assert.ok(validatePracticeScore('101','Accuracy (%)'));
 assert.equal(validatePracticeScore('0','RMSE'),null);assert.equal(validatePracticeScore('123','RMSE'),null);assert.ok(validatePracticeScore('-1','RMSE'));
 assert.equal(validatePracticeScore('-2','R2'),null);assert.equal(validatePracticeScore('-2','Custom signed metric'),null);
 assert.equal(validatePracticeScore('100','Points',{score_bounds:{min:0,max:100}}),null);assert.ok(validatePracticeScore('101','Points',{score_bounds:{min:0,max:100}}));
 assert.ok(validatePracticeScore('-1','Points'));assert.ok(validatePracticeScore('NaN','F1'));assert.ok(validatePracticeScore('Infinity','F1'));
 assert.ok(practiceScoreBounds('Points',{score_bounds:{max:'100'}}).error);assert.ok(practiceScoreBounds('F1',{score_bounds:{min:2,max:1}}).error);
 assert.equal(practiceScoreBounds('Points',{reference_score:10}).max,undefined,'reference score is not a maximum');
});
test('archive renders private status only for individual tasks and never infers solved from score',()=>{
 const {ArchiveList}=load('components/learning/archive-list.tsx');
 const item={id:'problem:a',external:false,title:'Task',competition:'Independent',tags:[],source:'KAIZ',type:'task',difficulty:'unrated',availability:'open',href:'/problems/task'};
 const state={problem_id:'a',status:'attempted',latest_score:0.8,metric_name:'F1'};
 const html=renderToStaticMarkup(React.createElement(ArchiveList,{items:[item,{...item,id:'collection:a',external:true}],personal:[state]}));
 assert.equal((html.match(/data-status="attempted"/g)||[]).length,2);assert.match(html,/Latest: 0.8 F1 · Self-reported/);assert.doesNotMatch(html,/Solved — Self-reported/);
 const solved=renderToStaticMarkup(React.createElement(ArchiveList,{items:[item],personal:[{...state,status:'solved'}]}));assert.match(solved,/✓ Solved — Self-reported/);
 const guest=renderToStaticMarkup(React.createElement(ArchiveList,{items:[item]}));assert.doesNotMatch(guest,/Unattempted|Latest:|data-status/);
});

test('premium archive cards use one internal full-surface link without nested controls or lost provenance',()=>{
 const {ArchiveList}=load('components/learning/archive-list.tsx');
 const {buildPracticeArchive}=load('lib/learning/unified-archive.ts');
 const items=buildPracticeArchive([]);
 const html=renderToStaticMarkup(React.createElement(ArchiveList,{items}));
 assert.equal((html.match(/<article/g)??[]).length,31);assert.equal((html.match(/<a /g)??[]).length,31);
 assert.equal((html.match(/<details/g)??[]).length,31);assert.equal((html.match(/aria-label="View details:/g)??[]).length,31);
 assert.doesNotMatch(html,/<a [^>]*>[\s\S]*?<button|<a [^>]*href="https:|data-status=/);
 for(const item of items){assert.ok(html.includes(item.href));assert.ok(html.includes(item.provenance.replaceAll('&','&amp;')));}
});
test('personal DAL scopes every read/count, bounds history and retains unknown on failure',async()=>{
 let signedIn=false,fail=false;const calls=[];
 const query={select(...args){calls.push(['select',...args]);return this;},eq(...args){calls.push(['eq',...args]);return this;},in(...args){calls.push(['in',...args]);return this;},order(){return this;},limit(n){calls.push(['limit',n]);return this;},then(resolve){return Promise.resolve({data:[],count:fail?null:0,error:fail?{code:'PGRST205'}:null}).then(resolve);}};
 const dal=loadTypescript({'@/lib/supabase/env':{hasSupabaseEnv:()=>true},'@/lib/auth':{getCurrentUser:async()=>signedIn?{id:'owner'}:null},'@/lib/supabase/server':{createClient:async()=>({from:()=>query})}})('lib/data/problem-progress.ts');
 assert.equal((await dal.getOwnProblemProgress()).signedIn,false);assert.equal(calls.length,0);
 signedIn=true;const empty=await dal.getOwnProblemProgress();assert.equal(empty.attempted,0);assert.equal(empty.solved,0);assert.equal(empty.error,null);assert.equal(calls.filter(c=>c[0]==='eq'&&c[1]==='user_id'&&c[2]==='owner').length,3);assert.ok(calls.some(c=>c[0]==='limit'&&c[1]===20));
 fail=true;const unknown=await dal.getOwnProblemProgress();assert.ok(unknown.error);assert.equal(unknown.attempted,null);assert.equal(unknown.solved,null);
});
test('status action reauthenticates, validates and derives owner at RPC boundary',async()=>{
 let signedIn=false;const writes=[],paths=[];
 const client={from(){return {select(){return this;},eq(){return this;},maybeSingle:async()=>({data:{id:'94000000-0000-4000-8000-000000000001',slug:'task'},error:null})};},rpc:async(name,args)=>{writes.push({name,args});return {error:null};}};
 const {setPersonalProblemStatus}=loadTypescript({'@/lib/auth':{getCurrentUser:async()=>signedIn?{id:'owner'}:null},'@/lib/supabase/server':{createClient:async()=>client},'next/cache':{revalidatePath:path=>paths.push(path)}})('app/problems/actions.ts');
 const form=new FormData();form.set('status','solved');form.set('user_id','victim');form.set('verified','true');
 const id='94000000-0000-4000-8000-000000000001';assert.ok((await setPersonalProblemStatus(id,{},form)).error);assert.equal(writes.length,0);
 signedIn=true;assert.ok((await setPersonalProblemStatus('bad-id',{},form)).error);assert.equal(writes.length,0);
 assert.ok((await setPersonalProblemStatus(id,{},form)).success);assert.equal(writes[0].name,'set_problem_status');assert.deepEqual(Object.keys(writes[0].args).sort(),['p_problem_id','p_status']);for(const path of ['/problems','/problems/task','/dashboard'])assert.ok(paths.includes(path));
 form.set('status','clear');assert.ok((await setPersonalProblemStatus(id,{},form)).success);assert.equal(writes[1].args.p_status,null);
});

test('archive keeps results and retry filters when personal progress is unavailable', async () => {
 const Page = loadTypescript({
  '@/lib/auth': { getCurrentUser: async () => ({ id: 'owner' }) },
  '@/lib/supabase/env': { hasSupabaseEnv: () => true },
  '@/lib/data/problems': { listProblems: async () => [] },
  '@/lib/data/problem-progress': { getOwnProblemProgress: async () => ({
   signedIn: true, items: [], attempted: null, solved: null, error: 'Saved task progress could not be loaded.',
  }) },
 })('app/problems/page.tsx').default;
 const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ source: 'Kaggle', status: 'solved' }) }));
 assert.match(html, /<h2>21 results<\/h2>/);
 assert.match(html, /role="status">Progress unavailable/);
 assert.match(html, /href="\/problems\?source=Kaggle&amp;status=solved"[^>]*>Retry/);
 assert.match(html, /<summary>Details<\/summary><p>Saved task progress could not be loaded/);
 assert.doesNotMatch(html, /name="status"|aria-label="Personal task totals"|data-status=/);
});

test("individual problem skips account totals and retains owner and task filters", async () => {
  const calls = [];
  const query = {
    select(){return this;},
    eq(...args){calls.push(args);return this;},
    in(...args){calls.push(args);return {data:[],error:null};},
  };
  const dal = loadTypescript({
    "@/lib/auth": {getCurrentUser: async () => ({id:"owner"})},
    "@/lib/supabase/env": {hasSupabaseEnv: () => true},
    "@/lib/supabase/server": {createClient: async () => ({from: () => query})},
  })("lib/data/problem-progress.ts");
  const result = await dal.getOwnProblemProgress(["task"], {totals:false});
  assert.equal(result.error, null);
  assert.equal(result.attempted, null);
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [["user_id","owner"],["problem_id",["task"]]]);
});
