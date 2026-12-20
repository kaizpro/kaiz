import { Suspense } from "react";
import { ChevronDown, Circle, CircleCheck } from "lucide-react";
import { keyFor, modulesFor } from "@/lib/learning/curriculum-v2";
import type { Module, Unit, RoadmapView } from "@/lib/learning/curriculum-v2/model";
import { sequenceHref } from "@/lib/learning/curriculum-v2/presentation";
import type { RoadmapProgress } from "./curriculum-v2";
import { RecommendedUnit } from "./recommended-unit";
import Link from "./learning-link";
import course from "./course.module.css";
import s from "./study.module.css";

type Props = { progress: RoadmapProgress; view: RoadmapView; active?: Unit };

export async function ModuleMeter({ module, progress, bar }: Pick<Props,"progress"> & { module: Module; bar?: boolean }) {
  const { state, progress: { done } } = await progress;
  const total = module.units.length;
  if (!state.user || state.error) return bar ? null : <span>{total} {total === 1 ? "lesson" : "lessons"}</span>;
  const count = module.units.filter(unit => done.has(keyFor(unit.id))).length;
  return bar ? <progress className={course.bar} aria-label={`${module.title} completion`} value={count} max={total}/> :
    <span aria-label={`${count} of ${total} completed`}>{count} / {total}</span>;
}

async function Status({ unit, progress, recommend }: Pick<Props,"progress"> & { unit: Unit; recommend: boolean }) {
  const { state, progress: { done, next } } = await progress;
  if (state.error) return null;
  const completed = done.has(keyFor(unit.id));
  const Icon = completed ? CircleCheck : Circle;
  return <>
    {recommend && next === unit && <><RecommendedUnit/><span className="sr-only">Recommended</span></>}
    {state.user && <Icon className={completed ? s.done : s.circle} size={18} aria-label={completed ? "Completed" : "Not completed"}/>}
  </>;
}

export function LessonGroups({ progress, view, active }: Props) {
  return <div>{modulesFor(view).map((module, index) =>
    <details className={s.group} key={module.id} open={active ? active.module === module.id : index === 0} data-curriculum-module>
      <summary>
        <span className={s.badge}>{module.number}</span>
        <span>{module.title}</span>
        <small><Suspense fallback={null}><ModuleMeter module={module} progress={progress}/></Suspense></small>
        <ChevronDown size={16} aria-hidden="true"/>
      </summary>
      <ol>{module.units.map(unit => <li key={unit.id}>
        <Link href={sequenceHref(unit, view)} aria-current={active === unit ? "page" : undefined}>
          <span className={s.badge}>{unit.number}</span>
          <span>{unit.title}{unit.extended && <> <span className={s.extended}>Extended</span></>}</span>
          <Suspense fallback={null}><Status unit={unit} progress={progress} recommend={!active}/></Suspense>
        </Link>
      </li>)}</ol>
    </details>
  )}</div>;
}
