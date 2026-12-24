import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import assert from "node:assert/strict";
import { loadTypescript } from "./helpers/load-typescript.mjs";

const load = loadTypescript();
const { units, getUnit, getUnitForRoute, keyFor, modulesFor, unitHref, resources } = load("lib/learning/curriculum-v2/index.ts");
const { sequence, studyPlan, duration, sequenceHref } = load("lib/learning/curriculum-v2/presentation.ts");

test("numbering follows storage order and never changes canonical routes or specialization keys", () => {
  for (const stage of ["foundation","beginner","intermediate","advanced","mathematics"]) {
    modulesFor(stage).forEach((module, i) => {
      assert.equal(module.number, i + 1);
      module.units.forEach((unit, j) => {
        assert.equal(unit.number, `${i+1}.${j+1}`);
        assert.equal(keyFor(unit.id), "v2:" + unit.id);
        assert.equal(unitHref(unit), `/roadmaps/${stage}/lessons/v2%3A${unit.id}`);
        if (stage === "advanced") {
          assert.equal(getUnitForRoute(unit.track,keyFor(unit.id)),unit);
          assert.equal(sequenceHref(unit,stage), unitHref(unit)+"?view=advanced");
        }
      });
    });
  }
  assert.equal(modulesFor("nlp")[0].number, 5);
});

test("sidebar, next and previous use the selected sequence, including extended and final lessons", () => {
  for (const unit of units) {
    for (const full of [false,true]) {
      const {view, current, next, previous, modules} = sequence(unit,full);
      assert.ok(current.units.includes(unit));
      const ordered = modulesFor(view).flatMap(m => m.units);
      assert.deepEqual(modules.flatMap(m => m.units),ordered);
      const index = ordered.indexOf(unit);
      assert.equal(previous,ordered[index-1]);
      assert.equal(next,ordered[index+1]);
      if (next) assert.equal(sequence(next,full).previous,unit);
    }
  }
  assert.ok(sequence(getUnit("python-collections")).next.extended);
  assert.equal(sequence(getUnit("cv-external-practice")).next,undefined);
  assert.equal(sequence(getUnit("cv-external-practice"),true).next.track,"nlp");
});

test("workload handles zero, missing estimates, mixed units and large totals", () => {
  assert.deepEqual([0, 9, 60, 100, 180, 6001, null, undefined, NaN].map(duration),
    ["0m","9m","1h","1h 40m","3h","100h 1m","Not estimated","Not estimated","Not estimated"]);
});

test("no assigned material disappears or gets duplicated and necessary open paths stay visible", () => {
  for (const unit of units) {
    const {study,open,additional} = studyPlan(unit.resources);
    const all = [...study,...open,...additional];
    assert.equal(all.length, unit.resources.length);
    assert.ok(unit.resources.every(r => all.includes(r)));
    if (!unit.extended && unit.resources.some(item => item.role === "primary" &&
      ["login-required","partially-accessible","paid","historical-assignment-unresolved","inaccessible"].includes(resources[item.resource].status))) {
      assert.ok(open.some(item => resources[item.resource].status === "content-inspected"), unit.id);
    }
  }
  const python = studyPlan(getUnit("python-basics").resources);
  assert.equal(python.study.length,4);
  assert.equal(python.additional.length,2);
  assert.ok(studyPlan(getUnit("kaggle-python").resources).open.length);
  assert.ok(studyPlan(getUnit("dls-cnn").resources).additional.some(item=>item.resource==="dls-1"));
});

test("uncertain completion and undo reconcile one exact owner row and never replay the write", async () => {
  let writes = 0, reads = 0, failRead = false, registered = true, completed = true;
  const client = {
    rpc() {
      writes++;
      return { abortSignal:async () => ({error:{code:registered ? "" : "22023"}}) };
    },
    from(table) {
      reads++;
      assert.equal(table, "learning_progress");
      const filters = {};
      return {
        select(){return this;}, eq(key,value){filters[key]=value;return this;}, retry(enabled){assert.equal(enabled,false);return this;},
        then(resolve){
          assert.deepEqual(filters,{user_id:"owner",roadmap_id:"foundation",lesson_id:"v2:python-basics"});
          resolve({data:[{completed_at:completed ? "saved" : null}],error:failRead ? {} : null});
        }
      };
    }
  };
  const {writeOwnCompletion} = loadTypescript({
    "@/lib/auth":{getVerifiedAuth:async()=>({user:{id:"owner"}})},
    "@/lib/supabase/server":{createClient:async()=>client},
    "@/lib/supabase/env":{hasSupabaseEnv:()=>true},
  })("lib/data/learning-progress.ts");
  const save = value => writeOwnCompletion("foundation","v2:python-basics",value);
  assert.ok((await save(true)).success);
  assert.ok((await save(false)).error);
  completed = false;
  assert.ok((await save(false)).success);
  failRead = true;
  assert.ok((await save(true)).needsRefresh);
  registered = false;
  assert.ok((await save(true)).needsRefresh);
  assert.equal(reads,4);
  assert.equal(writes,5);
});

test("notebook practice follows the assignment, including open alternatives", () => {
  const { supportsNotebook } = load("lib/learning/curriculum-v2/presentation.ts");
  assert.equal(units.filter(supportsNotebook).length, 70);
  for (const id of ["python-basics", "practice-search", "numpy-arrays", "pandas-course", "ml-theory-40",
    "kaggle-ml-validation", "micrograd-network", "pytorch-training", "dls-cnn", "dls-transformer",
    "khan-multi-derivatives", "mit-multi-p3", "probability-statistics"]) {
    assert.equal(supportsNotebook(getUnit(id)), true, id);
  }
  for (const id of ["python-review", "pandas-hard", "ml-theory-full", "forecast-completion",
    "school-algebra", "khan-derivatives-context", "mit-single-e3"]) {
    assert.equal(supportsNotebook(getUnit(id)), false, id);
  }
});

test("Colab is an external link without completion controls or embedded content", () => {
  const { ColabLauncher } = load("components/learning/colab-launcher.tsx");
  for (const compact of [false, true]) {
    const html = renderToStaticMarkup(ColabLauncher({ compact }));
    assert.match(html, /<a [^>]*href="https:\/\/colab\.new"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
    assert.match(html, /Create notebook/);
    assert.equal(html.includes("Practice in Google Colab — no local setup required."), !compact);
    assert.doesNotMatch(html, /<(button|form|script|iframe|link)\b/);
  }
});
