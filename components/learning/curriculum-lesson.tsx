import { Suspense } from "react";
import { ArrowLeft, ArrowRight, BookOpen, ChevronLeft, ChevronRight, ClipboardCheck, CodeXml, Target } from "lucide-react";
import { getTopicBySlug, topicHref } from "@/lib/learning/curriculum";
import { getRoadmap, getUnit, keyFor, resources, roadmapHref, unitHref } from "@/lib/learning/curriculum-v2";
import type { AssignedResource, RoadmapView, Unit } from "@/lib/learning/curriculum-v2/model";
import { accessNote, duration, sequence, sequenceHref, studyPlan, supportsNotebook } from "@/lib/learning/curriculum-v2/presentation";
import { ProductIllustration } from "@/components/product/page-hero";
import Link from "./learning-link";
import { LessonGroups, ModuleMeter } from "./lesson-groups";
import { LessonMenu } from "./lesson-menu";
import { AdditionalMaterials, StudyList } from "./study-list";
import { readRoadmapProgress, SourceAttribution, type RoadmapProgress } from "./curriculum-v2";
import { ColabLauncher } from "./colab-launcher";
import { CompletionControl } from "./completion-control";
import { ProgressUnavailable } from "./progress-unavailable";
import { ProgressPending } from "./progress-pending";
import { PilotLesson, PilotStudy } from "./playground/lesson";
import { pilots } from "./playground/pilots";
import s from "./study.module.css";

function Materials({ links }: { links: AssignedResource[] }) {
  return <StudyList items={links.map(link => {
    const item = resources[link.resource];
    const title = link.url ? link.scope.replace(/^\d+\. /, "") : item.title;
    return { href: link.url ?? item.url, title, publisher: item.publisher,
      note: !link.url && link.scope !== title ? link.scope : undefined, access: accessNote(link.resource) };
  })}/>;
}

function Preparation({ ids, title }: { ids: readonly string[]; title: string }) {
  return ids.length > 0 && <details className={s.details}><summary>{title} ({ids.length})</summary>
    {ids.map(id => {
      const unit = getUnit(id)!;
      return <Link key={id} href={unitHref(unit)}>{unit.number} {unit.title}</Link>;
    })}
  </details>;
}

function LessonWork({ unit }: { unit: Unit }) {
  const pilot = pilots[unit.id];
  const { study, open, additional } = studyPlan(unit.resources);
  const outcomes = unit.outcomes.filter(text =>
    ![unit.description, unit.practice, unit.completion].some(copy => copy.toLowerCase().includes(text.toLowerCase())));
  const [studyTime, practiceTime] = unit.workload ?? [];
  const dls = unit.resources.some(item => item.resource === "dls-1" || item.resource === "dls-2");
  return <>
    <div className={s.title}><span className={s.badge}>{unit.number}</span><h1>{unit.title}</h1></div>
    <p className={s.objective}>{dls ? unit.outcomes[0] : unit.description} {unit.extended && <span className={s.extended}>Extended</span>}</p>
    <div className={s.times} aria-label="Estimated workload" role="group" title="Estimated time for this lesson">
      <div><BookOpen aria-hidden="true"/><span><strong>{duration(studyTime)}</strong>Study</span></div>
      <div><CodeXml aria-hidden="true"/><span><strong>{duration(practiceTime)}</strong>Practice</span></div>
      <small>Estimated time</small>
    </div>
    <Preparation ids={unit.required} title="Before you start"/>
    <Preparation ids={unit.recommended} title="Helpful preparation"/>
    {(pilot || open.length > 0 || study.length > 0 || outcomes.length > 0) && <section className={s.section}>
      <h2><BookOpen aria-hidden="true"/>Study</h2>
      {pilot && <PilotStudy pilot={pilot}/>}
      {dls && <p className={s.note}>Use these open resources or the original DLS course in Additional materials if enrolled.</p>}
      {outcomes.map(text => <p key={text}>{text}</p>)}
      {open.length > 0 && <>{study.length > 0 && <h3>Open study materials</h3>}<Materials links={open}/></>}
      {study.length > 0 && <>{open.length > 0 && <h3>Course materials and exercises</h3>}<Materials links={study}/></>}
    </section>}
    {pilot && <PilotLesson key={unit.id} pilot={pilot} id={unit.id}/>}
    <section className={s.section}>
      <h2><CodeXml aria-hidden="true"/>{pilot ? "Independent practice" : "Practice"}</h2>
      <div className={s.task}><Target aria-hidden="true"/><p>{unit.practice}</p></div>
      {supportsNotebook(unit) && <ColabLauncher/>}
      <div className={s.check}><ClipboardCheck size={21} aria-hidden="true"/><p><strong>Self-check</strong> · {unit.completion}</p></div>
    </section>
    <AdditionalMaterials count={additional.length}><Materials links={additional}/></AdditionalMaterials>
  </>;
}

function LessonSources({ unit }: { unit: Unit }) {
  return <div className={s.sources}>
    {unit.topics.length > 0 && <details className={s.details}><summary>Related Learning Tree topics</summary>
      {unit.topics.map(id => { const topic = getTopicBySlug(id)!; return <Link key={id} href={topicHref(topic)}>{topic.title}</Link>; })}
    </details>}
    {unit.resources.length > 0 && <details className={s.details}><summary>Sources and access</summary>
      {[...new Set(unit.resources.map(item => item.resource))].map(id => {
        const item = resources[id];
        return <p key={id}><strong>{item.title}</strong> · {item.language}. {item.access}. {item.coverage} {item.exercises} Reviewed {item.reviewed}.</p>;
      })}
    </details>}
    <SourceAttribution unit={unit}/>
  </div>;
}

async function UnitCompletion({ unit, progress, view }: { unit: Unit; progress: RoadmapProgress; view: RoadmapView }) {
  const { state, progress: { done, count, total } } = await progress;
  if (state.error) return <ProgressUnavailable message={state.error}/>;
  if (!state.user) return <Link className={s.primary} href={`/auth/login?next=${encodeURIComponent(sequenceHref(unit, view))}`}>Sign in to save progress</Link>;
  const lesson = keyFor(unit.id);
  return <>
    <CompletionControl key={lesson} panel roadmap={unit.storageRoadmap} lesson={lesson} number={unit.number} completed={done.has(lesson)}/>
    {count === total && <p className={s.note}>Roadmap complete · {total} lessons</p>}
  </>;
}

function Neighbor({ unit, view, previous }: { unit: Unit; view: RoadmapView; previous?: boolean }) {
  const Icon = previous ? ArrowLeft : ArrowRight;
  return <Link href={sequenceHref(unit,view)} className={s.neighbor}>
    <small>{previous ? "Previous" : "Next"} lesson<Icon size={20} aria-hidden="true"/></small>
    <span><span className={s.badge}>{unit.number}</span><span>{unit.title} {unit.extended && <span className={s.extended}>Extended</span>}</span></span>
  </Link>;
}

export function CurriculumLesson({ unit, fullAdvanced }: { unit: Unit; fullAdvanced: boolean }) {
  const { view, modules, current, previous, next } = sequence(unit, fullAdvanced);
  const path = getRoadmap(view)!;
  const progress = readRoadmapProgress(view);
  const meter = <Suspense fallback={null}><ModuleMeter module={current} progress={progress}/></Suspense>;
  return <article className={s.layout}>
    <nav className={s.sidebar} aria-label="Curriculum">
      <Link href={roadmapHref(view)} className={s.back}><ChevronLeft size={18} aria-hidden="true"/>{path.title} roadmap</Link>
      <LessonMenu key={unit.id}/>
      <div id="lesson-menu">
        <div className={s.moduleInfo}>
          <strong>{current.title}</strong>
          <div><span>Module {current.number}{view !== unit.storageRoadmap ? " · Advanced" : ` of ${modules.length}`}</span>{meter}</div>
          <Suspense fallback={null}><ModuleMeter module={current} progress={progress} bar/></Suspense>
        </div>
        <LessonGroups progress={progress} view={view} active={unit}/>
      </div>
    </nav>
    <div className={s.content}>
      <nav className={s.breadcrumbs} aria-label="Breadcrumb">
        <Link href={roadmapHref(view)}>{path.title}</Link><ChevronRight size={14} aria-hidden="true"/>
        {current.title}<ChevronRight size={14} aria-hidden="true"/><span aria-current="page">{unit.number}</span>
      </nav>
      <LessonWork unit={unit}/>
    </div>
    <aside className={s.rail}>
      <section className={s.panel} aria-label="Lesson completion">
        <h2>Your progress</h2>
        <Suspense fallback={<ProgressPending/>}><UnitCompletion unit={unit} progress={progress} view={view}/></Suspense>
        <ProductIllustration motif="learning"/>
      </section>
      <nav aria-label="Lesson sequence">
        {next ? <Neighbor unit={next} view={view}/> :
          <Link className={s.neighbor} href={roadmapHref(view)}>Review {path.title} roadmap <ArrowRight size={18} aria-hidden="true"/></Link>}
        {previous && <Neighbor unit={previous} view={view} previous/>}
      </nav>
    </aside>
    <LessonSources unit={unit}/>
  </article>;
}
