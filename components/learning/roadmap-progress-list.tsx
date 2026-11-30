import Link from "next/link";
import { ArrowRight, Sprout, Layers3, Orbit, Code2, Sigma } from "lucide-react";
import type { LessonProgress } from "@/lib/learning/course";
import { currentProgress, modulesFor, roadmapHref, stages, supporting } from "@/lib/learning/curriculum-v2";
import { ProgressUnavailable } from "./progress-unavailable";
import product from "@/components/product/product.module.css";
import styles from "./course.module.css";

const icons = { foundation: Code2, beginner: Sprout, intermediate: Layers3, advanced: Orbit, mathematics: Sigma } as const;
export function RoadmapProgressList({ records, signedIn, error, includeMathematics = false }: { records: readonly LessonProgress[]; signedIn: boolean; error: string | null; includeMathematics?: boolean }) {
  const ready = signedIn && !error;
  const paths = includeMathematics ? [...stages, supporting[0]] : stages;
  return <>
    {error && <ProgressUnavailable message={error}/>}
    {!signedIn && !error && <p className={styles.guestNote}>Sign in to save progress across devices.</p>}
    <div className={styles.roadmapList}>{paths.map(path => {
      const progress = currentProgress(records, path.id);
      const href = roadmapHref(path.id);
      const Icon = icons[path.id];
      const action = error ? "Explore" : !ready || !progress.count ? "Start" : progress.next ? "Continue" : "Review";
      return <section key={path.id} aria-label={`${path.title} roadmap progress`} className={styles.roadmap}
        data-in-progress={ready && progress.count > 0 && progress.count < progress.total}>
          <div className={styles.roadmapIntro}>
            <span className={styles.roadmapIcon}><Icon size={21} aria-hidden="true"/></span>
            <div><h3 className={styles.roadmapTitle}>{path.title}</h3>
              <p className={styles.roadmapAudience}>{path.focus}</p>
              <p className={styles.curriculumCount}>{progress.total} units · {modulesFor(path.id).length} modules</p>
            </div>
          </div>
          {ready ? <div id={`roadmap-${path.id}-progress`}>
            <p className={styles.progressLabel}><span>{progress.count} / {progress.total} units completed</span><strong>{progress.percent}%</strong></p>
            <progress className={styles.bar} max={progress.total} value={progress.count} aria-label={`${path.title} completion`}/>
            <p className={styles.status}>{progress.coreCount} / {progress.coreTotal} core · {progress.extendedCount} / {progress.extendedTotal} extended · {progress.count * 10} Learning XP</p>
          </div> : <span className={styles.status}>{error ? "Progress unavailable" : path.description}</span>}
          <Link className={`${product.action} ${styles.rowDirection}`} href={href} prefetch={false}
            aria-label={`${action} ${path.title} roadmap`} aria-describedby={ready ? `roadmap-${path.id}-progress` : undefined}>
            {action}<ArrowRight size={17} aria-hidden="true"/>
          </Link>
      </section>;
    })}</div>
  </>;
}
