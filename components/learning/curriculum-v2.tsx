import Link from "@/components/learning/learning-link";
import { Suspense } from "react";
import { ArrowRight, ChevronRight, Target } from "lucide-react";
import { progressForKeys, getRoadmap, keyFor, modulesFor, roadmapHref, stages } from "@/lib/learning/curriculum-v2";
import { sequenceHref } from "@/lib/learning/curriculum-v2/presentation";
import type { RoadmapView, Unit } from "@/lib/learning/curriculum-v2/model";
import { getOwnLearningState, type LearningState } from "@/lib/data/learning-progress";
import { ProductIllustration } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";
import { ProgressUnavailable } from "./progress-unavailable";
import course from "./course.module.css";
import styles from "./curriculum-v2.module.css";
import { ProgressPending } from "./progress-pending";
import { LessonGroups } from "./lesson-groups";

export type RoadmapProgress = Promise<{ state: Pick<LearningState, "user" | "error">; progress: ReturnType<typeof progressForKeys> }>;

export async function readRoadmapProgress(view: RoadmapView) {
  const units = modulesFor(view).flatMap(module => module.units);
  const state = await getOwnLearningState({ roadmapId: units[0].storageRoadmap, lessonIds: units.map(unit => keyFor(unit.id)) });
  return { state, progress: progressForKeys(new Set(state.records.map(row => row.lesson_id)), view) };
}

export function SourceAttribution({ unit }: { unit?: Unit }) {
  const plans = unit ? new Set(unit.source.map(ref => ref[0])) : new Set(["A", "B"]);
  return <details className={styles.notices}>
    <summary>About this study plan</summary>
    {plans.size ? <p className={styles.secondary}>Based on {plans.has("A") && <em>Prep for IOAI Gold</em>}{plans.size === 2 && " and "}{plans.has("B") && <em>Summer Plan</em>}, preparation plans shared with KAIZ’s founders by Alem Amenov. KAIZ adapted the sequence and wrote the practice checks.</p> :
      <p className={styles.secondary}>KAIZ added this unit to fill a preparation gap.</p>}
    {!unit && <p className={styles.secondary}>Weeks describe the original study plan. Study at your own pace. Completed units are self-reported.</p>}
    {unit && <p className={styles.secondary}>KAIZ estimates the workload. You assess your own work. External assignments follow publisher access rules.</p>}
    {unit?.source.length ? <p className={styles.meta}>Source cells · {unit.source.join(", ")}</p> : null}
  </details>;
}

export function CurriculumRoadmap({ view }: { view: RoadmapView }) {
  const path = getRoadmap(view)!;
  const progress = readRoadmapProgress(view);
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
      <LessonGroups view={view} progress={progress}/>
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
        {view !== "advanced" && (next ? <div className={styles.progressActions}><Link prefetch={false} className={`${product.action} ${product.primary}`} href={sequenceHref(next, view)}>
          {state.error ? "Explore unit" : !nextCore ? "Explore extended study" : signedIn && count ? "Continue learning" : "Start learning"} · {next.number} {next.title}<ArrowRight size={16} aria-hidden="true"/>
        </Link></div> : <p>Roadmap complete. Open any unit to review your work.</p>)}
  </>;
}
