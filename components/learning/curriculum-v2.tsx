import Link from "@/components/navigation-link";
import { Suspense } from "react";
import { ArrowRight, Check, ChevronDown, ChevronRight, ExternalLink, Target } from "lucide-react";
import { getTopicBySlug, topicHref } from "@/lib/learning/curriculum";
import { currentProgress, getRoadmap, getUnit, keyFor, modulesFor, resources, roadmapHref, stages, unitHref } from "@/lib/learning/curriculum-v2";
import type { AssignedResource, RoadmapView, Unit } from "@/lib/learning/curriculum-v2/model";
import { getOwnLearningState, type LearningState } from "@/lib/data/learning-progress";
import { ProductIllustration } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";
import { CompletionControl } from "./completion-control";
import { ProgressUnavailable } from "./progress-unavailable";
import course from "./course.module.css";
import lesson from "./lesson.module.css";
import styles from "./curriculum-v2.module.css";

import { ProgressPending } from "./progress-pending";
import { RecommendedUnit } from "./recommended-unit";

type RoadmapProgress = Promise<{ state: LearningState; progress: ReturnType<typeof currentProgress> }>;

async function readRoadmapProgress(view: RoadmapView, roadmapId: string) {
  const state = await getOwnLearningState({ roadmapId });
  return { state, progress: currentProgress(state.records, view) };
}

function SourceAttribution({ unit }: { unit?: Unit }) {
  const plans = unit ? new Set(unit.source.map(ref => ref[0])) : new Set(["A", "B"]);
  return <details className={styles.notices}>
    <summary>About this study plan</summary>
    {plans.size ? <p className={styles.secondary}>Based on {plans.has("A") && <em>Prep for IOAI Gold</em>}{plans.size === 2 && " and "}{plans.has("B") && <em>Summer Plan</em>}, preparation plans shared with KAIZ’s founders by Alem Amenov. KAIZ adapted the sequence and wrote the practice checks.</p> :
      <p className={styles.secondary}>KAIZ added this unit to fill a preparation gap.</p>}
    {!unit && <p className={styles.secondary}>Weeks describe the original study plan. Study at your own pace. Completed units are self-reported.</p>}
    {unit && <p className={styles.secondary}>Time estimates are KAIZ guidance. External assignments follow publisher access rules.</p>}
    {unit?.source.length ? <p className={styles.meta}>Source cells · {unit.source.join(", ")}</p> : null}
  </details>;
}

function LinksToPrerequisites({ ids }: { ids: readonly string[] }) {
  return <ul className={styles.compactList}>{ids.map(id => {
    const unit = getUnit(id)!;
    return <li key={id}><Link prefetch={false} href={unitHref(unit)}>{unit.title}</Link></li>;
  })}</ul>;
}

function WorkLinks({ links }: { links: readonly AssignedResource[] }) {
  const firstOccurrence = new Set<string>();
  return <ul className={styles.resourceList}>{links.map((link, index) => {
    const item = resources[link.resource];
    const href = link.url ?? item.url;
    const external = href.startsWith("https://");
    const label = link.url ? link.scope : item.title;
    const showAccess = !firstOccurrence.has(item.id) && ["paid", "login-required", "historical-assignment-unresolved", "inaccessible"].includes(item.status);
    firstOccurrence.add(item.id);
    return <li key={`${link.resource}:${index}`}>
      {external ? <a href={href} className={styles.resourceLink} target="_blank" rel="noreferrer">{label}<ExternalLink size={13} aria-hidden="true"/></a> :
        <Link prefetch={false} href={href} className={styles.resourceLink}>{label}</Link>}
      <span className={styles.meta}>{link.kind} · {item.publisher}{link.role !== "primary" ? ` · ${link.role}` : ""}</span>
      {!link.url && link.scope !== item.title && <span>{link.scope}</span>}
      {showAccess &&
        <span className={styles.meta}>{item.access}</span>}
    </li>;
  })}</ul>;
}

function UnitWork({ unit }: { unit: Unit }) {
  const alternatives = unit.resources.filter(item => !item.extended && item.role === "alternative");
  const originalOrExtended = (item: AssignedResource) => item.extended || item.role === "supplementary" ||
    (item.role === "primary" && alternatives.length > 0 && ["partially-accessible", "login-required", "paid", "historical-assignment-unresolved", "inaccessible"].includes(resources[item.resource].status));
  const core = unit.resources.filter(item => item.role === "primary" && !originalOrExtended(item));
  const extended = unit.resources.filter(originalOrExtended);
  return <>
    <section className={lesson.section}><h2>What you’ll learn</h2><ul className={styles.compactList}>{unit.outcomes.map(outcome => <li key={outcome}>{outcome}</li>)}</ul></section>
    {(unit.required.length > 0 || unit.recommended.length > 0) && <section className={lesson.section}><h2>Before you start</h2>
      {unit.required.length > 0 && <><p>Skills this unit assumes</p><LinksToPrerequisites ids={unit.required}/></>}
      {unit.recommended.length > 0 && <><p>Helpful preparation</p><LinksToPrerequisites ids={unit.recommended}/></>}
    </section>}
    {unit.resources.length > 0 && <section className={lesson.section}><h2>Study and exercises</h2>
      {alternatives.length > 0 && <><h3 className={styles.sectionTitle}>Open alternatives</h3><WorkLinks links={alternatives}/></>}
      {core.length > 0 && <WorkLinks links={core}/>}
      {extended.length > 0 && <details className={styles.notices}><summary>Extended study and original assignments</summary><WorkLinks links={extended}/></details>}
      <details className={styles.notices}><summary>Publisher access and verification</summary>
        <ul className={styles.compactList}>{[...new Set(unit.resources.map(item => item.resource))].map(id => {
          const item = resources[id];
          return <li key={id}><strong>{item.title}</strong> · {item.language}. {item.access}. {item.coverage} {item.exercises} Reviewed {item.reviewed}.</li>;
        })}</ul>
      </details>
    </section>}
    <section className={lesson.section}><h2>Put it into practice</h2><p>{unit.practice}</p><p className="mt-3"><strong>Self-check</strong> · {unit.completion}</p></section>
  </>;
}

export function CurriculumRoadmap({ view }: { view: RoadmapView }) {
  const path = getRoadmap(view)!;
  const moduleList = modulesFor(view);
  const progress = readRoadmapProgress(view, moduleList[0].units[0].storageRoadmap);
  const title = view === "mathematics" || view === "computer-vision" || view === "nlp" ? path.title : `${path.title} AI Olympiad Roadmap`;
  return <div className={product.page}><div className={course.layout}>
    <header className={course.heading}>
      <nav className={course.breadcrumbs} aria-label="Breadcrumb"><Link href="/roadmaps">Roadmaps</Link><ChevronRight size={14} aria-hidden="true"/><span aria-current="page">{path.title}</span></nav>
      <h1>{title}</h1><p>{path.description}</p>
      <nav className={course.levels} aria-label="Roadmap stages">
        {stages.map(stage => <Link prefetch={false} key={stage.id} className={product.action} href={roadmapHref(stage.id)} aria-current={stage.id === view ? "page" : undefined}>{stage.title}</Link>)}
        <Link prefetch={false} className={product.action} href={roadmapHref("mathematics")} aria-current={view === "mathematics" ? "page" : undefined}>Mathematics for AI</Link>
      </nav>
    </header>
    <div className={course.content}>
      <section className={course.summary} aria-label="Roadmap progress">
        <h2>{path.focus}</h2>
        <Suspense fallback={<ProgressPending/>}>
          <RoadmapSummary view={view} progress={progress}/>
        </Suspense>
      </section>
      {(view === "advanced" || view === "computer-vision" || view === "nlp") &&
        <nav className={`${product.actions} ${styles.specializations}`} aria-label="Advanced specializations">
          {(["computer-vision", "nlp"] as const).map(track => <Link key={track} prefetch={false} className={product.action} href={roadmapHref(track)} aria-current={view === track ? "page" : undefined}>{getRoadmap(track)!.title}</Link>)}
        </nav>}
      <h2 className={styles.sectionTitle}>Study modules</h2>
      <div>
      {moduleList.map((module, index) => <details key={module.id} className={course.module} open={index === 0} data-curriculum-module>
        <summary>
          <span className={course.moduleTitle}><span className={course.moduleNumber}>{index + 1}</span>{module.title}</span>
          <span className={course.moduleMeter}>
            <Suspense fallback={null}><ModuleCompletions units={module.units} progress={progress}/></Suspense>
            {module.units.length} {module.units.length === 1 ? "unit" : "units"}
          </span>
          <ChevronDown size={17} className={course.moduleChevron} aria-hidden="true"/>
        </summary>
        <ol className={styles.moduleUnits}>{module.units.map(unit => <li key={unit.id}>
          <details className={styles.unit}>
            <summary><ChevronRight size={16} aria-hidden="true"/><span className={styles.unitTitle}>{unit.title}</span>
              <Suspense fallback={<UnitClassification extended={unit.extended}/>}>
                <UnitStatus unit={unit} progress={progress}/>
              </Suspense>
            </summary>
            <div className={styles.unitContent}>
              <p>{unit.description}</p><p><strong>Practice</strong> · {unit.practice}</p>
              <Link prefetch={false} className={product.action} href={unitHref(unit)}>Open unit<ArrowRight size={15} aria-hidden="true"/></Link>
            </div>
          </details>
        </li>)}</ol>
      </details>)}
      </div>
      <SourceAttribution/>
    </div>
    <aside className={course.sidebar} aria-label="Roadmap resources">
      <ProductIllustration motif="orbit"/>
      <section className={course.sideSection}><h2><Target size={18} aria-hidden="true"/>Roadmap outcome</h2><p>{path.outcome}</p></section>
      <nav className={course.sideLinks} aria-label="Roadmap shortcuts">
        <Link prefetch={false} href="/learn" className={product.action}>Learning Tree</Link>
        {(view === "beginner" || view === "intermediate" || view === "advanced") && <Link prefetch={false} className={product.action} href={`${roadmapHref(view)}?view=map`}>Skill Atlas</Link>}
        <Link prefetch={false} href="/problems" className={product.action}>Practice</Link>
      </nav>
    </aside>
  </div></div>;
}

async function RoadmapSummary({ view, progress }: { view: RoadmapView; progress: RoadmapProgress }) {
  const { state, progress: { next, count, total, coreCount, coreTotal, nextCore, extendedCount, extendedTotal, percent } } = await progress;
  const path = getRoadmap(view)!;
  const signedIn = Boolean(state.user) && !state.error;
  return <>
        {state.error ? <ProgressUnavailable message={state.error}/> : signedIn ?
          <><p>{count} / {total} units complete · {percent}% · {count * 10} Learning XP</p><progress className={course.bar} value={count} max={total} aria-label={`${path.title} completion`}/></> :
          <p>{total} units in {modulesFor(view).length} modules. <Link prefetch={false} className={styles.resourceLink} href={`/auth/login?next=${encodeURIComponent(roadmapHref(view))}`}>Sign in</Link> to save your progress.</p>}
        {!state.error && view !== "advanced" && <p>{signedIn ? `${coreCount} / ${coreTotal} core · ${extendedCount} / ${extendedTotal} extended` : `${coreTotal} core · ${extendedTotal} extended`}. Extended study is optional.</p>}
        {view === "advanced" && <p>Choose Computer Vision, NLP, or both. The Advanced total includes both specializations. Each specialization shows its own core readiness.</p>}
        {view === "mathematics" && <p>Study mathematics alongside the main roadmaps at your own pace.</p>}
        {view !== "advanced" && (next ? <div className={styles.progressActions}><Link prefetch={false} className={`${product.action} ${product.primary}`} href={unitHref(next)}>
          {state.error ? "Explore unit" : !nextCore ? "Explore extended study" : signedIn && count ? "Continue learning" : "Start learning"} · {next.title}<ArrowRight size={16} aria-hidden="true"/>
        </Link></div> : <p>Roadmap complete. Open any unit to review your work.</p>)}
  </>;
}

async function ModuleCompletions({ units, progress }: { units: readonly Unit[]; progress: RoadmapProgress }) {
  const { state, progress: { done } } = await progress;
  return state.user && !state.error ? `${units.filter(unit => done.has(keyFor(unit.id))).length} / ` : null;
}

function UnitClassification({ extended }: { extended?: boolean }) {
  return extended ? <span className={styles.meta}>Extended</span> : null;
}

async function UnitStatus({ unit, progress }: { unit: Unit; progress: RoadmapProgress }) {
  const { state, progress: { done, next } } = await progress;
  return <>
    {!state.error && next?.id === unit.id && <RecommendedUnit/>}
    {state.user && !state.error && done.has(keyFor(unit.id)) ?
      <><Check size={15} aria-hidden="true"/><span className={styles.meta}>Completed</span></> :
      <UnitClassification extended={unit.extended}/>}
  </>;
}

async function UnitCompletion({ unit }: { unit: Unit }) {
  const lessonId = keyFor(unit.id);
  const state = await getOwnLearningState({ roadmapId: unit.storageRoadmap, lessonId });
  if (state.error) return <ProgressUnavailable message={state.error}/>;
  if (!state.user) return <Link prefetch={false} className={lesson.button} href={`/auth/login?next=${encodeURIComponent(unitHref(unit))}`}>Sign in to save progress</Link>;
  const completed = state.records.some(record => record.completed_at);
  return <>
    <CompletionControl roadmap={unit.storageRoadmap} lesson={lessonId} number={unit.title} completed={completed}/>
    <p className={`mt-2 ${styles.meta}`}>{completed ? "Completed · 10 Learning XP saved." : "Mark complete after the self-check · 10 Learning XP."}</p>
  </>;
}

export function CurriculumLesson({ unit }: { unit: Unit }) {
  const lessonModule = modulesFor(unit.storageRoadmap).find(item => item.id === unit.module)!;
  const view = unit.track === "core" ? unit.storageRoadmap : unit.track;
  const trackUnits = modulesFor(view).flatMap(item => item.units);
  const index = trackUnits.findIndex(item => item.id === unit.id);
  const next = trackUnits.slice(index + 1).find(candidate => unit.extended || !candidate.extended);
  const previous = trackUnits[index - 1];
  return <article className={lesson.page}>
    <nav className={lesson.actions} aria-label="Lesson context"><Link prefetch={false} href={roadmapHref(view)} className={lesson.button}>← {getRoadmap(view)!.title}</Link></nav>
    <header className={lesson.header}>
      <p className={lesson.eyebrow}>{lessonModule.title}</p>
      <h1>{unit.title}</h1><p className="mt-2 text-muted-foreground">{unit.description}</p>
      <p className={`mt-2 ${styles.meta}`}>KAIZ estimate · {unit.workload[0]} min study · {unit.workload[1]} min practice{unit.extended ? " · Extended study" : ""}</p>
    </header>
    <UnitWork unit={unit}/>
    <section className={lesson.completion} aria-label="Lesson completion">
      <h2>Your progress</h2>
      <Suspense fallback={<ProgressPending/>}><UnitCompletion unit={unit}/></Suspense>
    </section>
    {unit.topics.length > 0 && <details className={styles.notices}><summary>Related Learning Tree topics</summary><ul className={styles.compactList}>
      {unit.topics.map(id => { const topic = getTopicBySlug(id)!; return <li key={id}><Link prefetch={false} href={topicHref(topic)}>{topic.title}</Link></li>; })}
    </ul></details>}
    <SourceAttribution unit={unit}/>
    <nav className={lesson.actions} aria-label="Lesson sequence">
      {previous && <Link prefetch={false} className={lesson.button} href={unitHref(previous)}>← {previous.title}</Link>}
      {next && <Link prefetch={false} className={lesson.button} href={unitHref(next)}>{next.title} →</Link>}
    </nav>
  </article>;
}
