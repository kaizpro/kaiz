import Link from "@/components/navigation-link";
import { Suspense } from "react";
import { ArrowRight, Sprout, Layers3, Orbit, Code2, Sigma } from "lucide-react";
import type { LearningState } from "@/lib/data/learning-progress";
import type { LessonProgress } from "@/lib/learning/course";
import { currentProgress, modulesFor, roadmapHref, stages, supporting } from "@/lib/learning/curriculum-v2";
import { ProgressPending } from "./progress-pending";
import { ProgressUnavailable } from "./progress-unavailable";
import product from "@/components/product/product.module.css";
import styles from "./course.module.css";

const icons = { foundation: Code2, beginner: Sprout, intermediate: Layers3, advanced: Orbit, mathematics: Sigma } as const;
type State = { records: readonly LessonProgress[]; signedIn: boolean; error: string | null };
type Path = typeof stages[number] | typeof supporting[0];

export function RoadmapProgressList(props: (State | { progress: Promise<LearningState> }) & { includeMathematics?: boolean }) {
  const paths = props.includeMathematics ? [...stages, supporting[0]] : stages;
  const state = "progress" in props ? null : props;
  const progress = "progress" in props ? props.progress : null;
  return <>
    {progress ? <Suspense fallback={<ProgressPending/>}><ProgressNotice progress={progress}/></Suspense> : state && <Notice {...state}/>}
    <div className={styles.roadmapList}>{paths.map(path => {
      const Icon = icons[path.id];
      const modules = modulesFor(path.id);
      const total = modules.reduce((count, module) => count + module.units.length, 0);
      return <section key={path.id} aria-label={`${path.title} roadmap progress`} className={styles.roadmap}>
        <div className={styles.roadmapIntro}>
          <span className={styles.roadmapIcon}><Icon size={21} aria-hidden="true"/></span>
          <div><h3 className={styles.roadmapTitle}>{path.title}</h3>
            <p className={styles.roadmapAudience}>{path.focus}</p>
            <p className={styles.curriculumCount}>{total} units · {modules.length} modules</p>
          </div>
        </div>
        {progress ? <Suspense fallback={<RoadmapRow path={path} pending/>}>
          <SavedRoadmapRow path={path} progress={progress}/>
        </Suspense> : <RoadmapRow path={path} state={state!}/>}
      </section>;
    })}</div>
  </>;
}

function Notice({ signedIn, error }: State) {
  if (error) return <ProgressUnavailable message={error}/>;
  return !signedIn && <p className={styles.guestNote}>Sign in to save progress across devices.</p>;
}

async function ProgressNotice({ progress }: { progress: Promise<LearningState> }) {
  const state = await progress;
  return <Notice {...state} signedIn={Boolean(state.user)}/>;
}

async function SavedRoadmapRow({ path, progress }: { path: Path; progress: Promise<LearningState> }) {
  const state = await progress;
  return <RoadmapRow path={path} state={{ ...state, signedIn: Boolean(state.user) }}/>;
}

function RoadmapRow({ path, state, pending }: { path: Path; state?: State; pending?: boolean }) {
  const ready = Boolean(state?.signedIn && !state.error);
  const progress = currentProgress(state?.records ?? [], path.id);
  const href = roadmapHref(path.id);
  const action = pending || state?.error ? "Explore" : !ready || !progress.count ? "Start" : progress.next ? "Continue" : "Review";
  return <>
    {ready ? <div id={`roadmap-${path.id}-progress`} data-in-progress={progress.count > 0 && progress.count < progress.total}>
      <p className={styles.progressLabel}><span>{progress.count} / {progress.total} units completed</span><strong>{progress.percent}%</strong></p>
      <progress className={styles.bar} max={progress.total} value={progress.count} aria-label={`${path.title} completion`}/>
      <p className={styles.status}>{progress.coreCount} / {progress.coreTotal} core · {progress.extendedCount} / {progress.extendedTotal} extended · {progress.count * 10} Learning XP</p>
    </div> : <span className={styles.status}>{state?.error ? "Progress unavailable" : path.description}</span>}
    <Link className={`${product.action} ${styles.rowDirection}`} href={href} prefetch={false}
      aria-label={`${action} ${path.title} roadmap`} aria-describedby={ready ? `roadmap-${path.id}-progress` : undefined}>
      {action}<ArrowRight size={17} aria-hidden="true"/>
    </Link>
  </>;
}
