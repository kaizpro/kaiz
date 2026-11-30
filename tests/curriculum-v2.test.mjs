import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {loadTypescript} from "./helpers/load-typescript.mjs";

const load=loadTypescript();
const {units,modules,resources,modulesFor,getUnit,getUnitForRoute,currentProgress,historicalProgress,legacyLessons,keyFor,roadmaps}=load("lib/learning/curriculum-v2/index.ts");
const {getTopics}=load("lib/learning/curriculum.ts");
const read=name=>JSON.parse(readFileSync(`content/learning/curriculum-v2/${name}.json`));

test("the versioned graph covers every stage, has valid references and has no cycles",()=>{
  assert.equal(units.length,91);
  assert.equal(new Set(units.map(unit=>unit.id)).size,units.length);
  assert.equal(new Set(modules.map(module=>module.id)).size,modules.length);
  assert.equal(getTopics().length,85);
  assert.equal(legacyLessons.length,40);
  const topics=new Set(getTopics().map(topic=>topic.id));
  const visited=new Set(), stack=new Set();
  function visit(unit) {
    assert.ok(unit&&unit.version===2);
    assert.ok(!stack.has(unit.id),`prerequisite cycle at ${unit.id}`);
    if(visited.has(unit.id))return;
    stack.add(unit.id);
    for(const id of [...unit.required,...unit.recommended])visit(getUnit(id));
    stack.delete(unit.id);
    visited.add(unit.id);
  }
  for(const unit of units){
    assert.match(unit.id,/^[a-z0-9-]+$/);
    assert.ok(unit.workload.every(minutes=>Number.isInteger(minutes)&&minutes>0));
    assert.ok(unit.completion&&unit.practice&&unit.outcomes.length);
    for(const topic of unit.topics)assert.ok(topics.has(topic),`Missing Learning Tree topic ${topic}`);
    for(const link of unit.resources){
      assert.ok(resources[link.resource],`Missing resource ${link.resource}`);
      assert.match(link.url??resources[link.resource].url,/^https:\/\/|^\/(?!\/)/);
    }
    assert.equal(getUnitForRoute(unit.storageRoadmap,keyFor(unit.id)),unit);
    visit(unit);
  }
  for(const view of roadmaps)assert.ok(modulesFor(view.id).length>0);
  assert.ok(modulesFor("advanced").every(module=>["computer-vision","nlp"].includes(module.track)));
});

test("every linked source assignment and CV/NLP role is accounted for",()=>{
  const snapshots=read("source-index");
  assert.deepEqual(snapshots.map(source=>[source.populatedCells,source.uniqueOriginalUrls,Object.keys(source.assignments).length]),[[63,22,23],[100,26,63]]);
  assert.equal(snapshots[0].assignments.B7.resources.length,2);
  assert.equal(snapshots[0].assignments.D12.resources.length,2);
  assert.deepEqual(snapshots[1].resourceRoles.O10,{theory:true,practice:false});
  assert.deepEqual(snapshots[1].resourceRoles.O11,{theory:false,practice:true,practiceType:"homework"});
  assert.equal(snapshots[1].resourceRoles.T10.practiceType,"assignments");
  const seen=new Set();
  for(const source of snapshots){
    const urls=new Set();
    for(const [cell,{resources:linked,scope}] of Object.entries(source.assignments)){
      assert.ok(scope,`Missing assignment scope ${source.key}:${cell}`);
      const ref=`${source.key}:${cell}`;
      assert.ok(units.some(unit=>unit.source.includes(ref)),`Missing provenance ${ref}`);
      for(const id of linked){assert.ok(resources[id]); urls.add(resources[id].url); seen.add(id);}
    }
    assert.equal(urls.size,source.uniqueOriginalUrls);
  }
  assert.equal(seen.size,43);
  for(const id of seen) {
    const record=resources[id];
    for(const key of ["publisher","title","language","status","access","coverage","exercises","reviewed"])assert.ok(record[key],`${id}.${key}`);
  }
  assert.ok(getUnit("khan-multi-applications").source.includes("A:G7"));
  assert.ok(getUnit("mit-multi-p3").resources.some(link=>link.url.includes("2.-partial-derivatives")));
  assert.equal(getUnit("python-review").source.join(),"B:C5");
  assert.ok(getUnit("pandas-hard").resources.some(link=>link.scope.includes("Hard")));
  assert.ok(getUnit("ml-theory-full").resources.some(link=>link.scope.includes("end")));
  assert.equal(read("programming").flatMap(group=>group.problems).length,42);
});

test("the July 2 transition retains the exact assignments and one Micrograd video",()=>{
  const groups=["1, 2.4, 3–5","6–10","11–15","16–19"];
  groups.forEach((assignment,index)=>{
    const unit=getUnit(`olympiad-week-${index+1}`);
    assert.ok(unit.resources.find(link=>link.resource==="central-university").scope.includes(assignment));
    assert.equal(unit.resources.filter(link=>link.resource==="deep-ml").length,2);
  });
  const video=getUnit("micrograd-graphs").resources.find(link=>link.resource==="micrograd-video");
  assert.equal(video.url,"https://www.youtube.com/watch?v=VMj-3S1tku0");
  assert.equal(resources["central-university"].status,"historical-assignment-unresolved");
  assert.equal(resources["pytorch-paid"].status,"paid");
  assert.ok(getUnit("pytorch-tensors").resources.some(link=>link.resource==="pytorch-official"&&link.role==="primary"));
});

test("all 46 DLS sections are published as structured units and share a canonical Advanced key",()=>{
  for(const [semester,track,count] of [["semester1","computer-vision",25],["semester2","nlp",21]]){
    const sections=read("dls-sections")[semester];
    const lessons=modulesFor(track).flatMap(module=>module.units);
    assert.equal(sections.length,count);
    assert.ok(sections.every(section=>lessons.some(unit=>unit.resources.some(link=>link.url===section.url))));
    assert.ok(sections.every(section=>section.lessons.length>0));
    assert.ok(lessons.some(unit=>unit.resources.some(link=>link.kind==="project")));
    for(const unit of lessons)assert.equal(getUnitForRoute(track,keyFor(unit.id)).storageRoadmap,"advanced");
  }
});

test("historical XP and V2 units are independent, including specialization aliases",()=>{
  const old=legacyLessons[0], key=keyFor("dls-cnn");
  const row=(roadmap_id,lesson_id,completed_at="2026-11-30")=>({roadmap_id,lesson_id,completed_at});
  const history=row(old.roadmap,old.id);
  assert.equal(currentProgress([],"advanced").next.id,"dls-neural-networks");
  const records=[history,row("advanced",key),row("advanced",key),row("computer-vision",key)];
  assert.equal(historicalProgress(records).length,1);
  assert.equal(currentProgress(records).count,1);
  assert.equal(currentProgress(records,"advanced").count,1);
  assert.equal(currentProgress(records,"computer-vision").count,1);
  assert.equal(currentProgress(records,"nlp").count,0);
  assert.equal(currentProgress([history,row("advanced",key,null)]).count,0);
});

test("core readiness is independent of extended study and the other specialization",()=>{
  const row=unit=>({roadmap_id:unit.storageRoadmap,lesson_id:keyFor(unit.id),completed_at:"2026-11-30"});
  for(const root of units.filter(unit=>!unit.extended)){
    const pending=[...root.required], visited=new Set();
    while(pending.length){
      const id=pending.pop();
      if(visited.has(id))continue;
      visited.add(id);
      const prerequisite=getUnit(id);
      assert.ok(!prerequisite.extended,`${root.id} requires extended ${id}`);
      if(root.track!=="mathematics")assert.notEqual(prerequisite.track,"mathematics",`${root.id} blocks on the parallel track`);
      if(["computer-vision","nlp"].includes(root.track))assert.ok(prerequisite.track==="core"||prerequisite.track===root.track,`${root.id} requires the other specialization`);
      pending.push(...prerequisite.required);
    }
  }
  const cv=units.filter(unit=>unit.track==="computer-vision"&&!unit.extended).map(row);
  assert.equal(currentProgress(cv,"computer-vision").coreCount,7);
  assert.equal(currentProgress(cv,"computer-vision").nextCore,undefined);
  assert.ok(currentProgress(cv,"computer-vision").nextExtended.extended);
  assert.equal(currentProgress(cv,"nlp").coreCount,0);
  assert.equal(currentProgress(cv,"advanced").count,7);
  assert.equal(currentProgress([]).coreTotal,54);
  assert.equal(currentProgress([]).extendedTotal,37);
});

test("core units with limited primary materials provide open study and a practical check",()=>{
  const limited=new Set(["partially-accessible","login-required","paid","historical-assignment-unresolved","inaccessible"]);
  const theory=new Set(["reading","course section","full course","video","playlist segment"]);
  const affected=units.filter(unit=>!unit.extended&&unit.resources.some(link=>link.role==="primary"&&limited.has(resources[link.resource].status)));
  assert.ok(affected.length>=23);
  for(const unit of affected){
    const material=unit.resources.find(link=>link.role==="alternative"&&theory.has(link.kind)&&resources[link.resource].status==="content-inspected"&&!link.extended);
    assert.ok(material,`${unit.id} needs open theory`);
    assert.ok(unit.practice.length>40&&unit.completion.length>30,`${unit.id} needs a check`);
    assert.ok(unit.workload.every(minutes=>minutes<=360),`${unit.id} needs budgetable study and practice estimates`);
  }
});
