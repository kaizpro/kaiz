import Link from "next/link";
import { ArrowRight, Sprout, Layers3, Orbit } from "lucide-react";
import { journeys } from "@/lib/learning/journeys";
import { courseFor, courseProgress, type LessonProgress } from "@/lib/learning/course";
import { ProgressUnavailable } from "./progress-unavailable";
import product from "@/components/product/product.module.css";
import styles from "./course.module.css";

export function RoadmapProgressList({ records, signedIn, error }: { records: readonly LessonProgress[]; signedIn: boolean; error: string | null }) {
  const ready = signedIn && !error;
  return <>
    {error && <ProgressUnavailable message={error}/>}
    {!signedIn && !error && <p className={styles.guestNote}>Sign in to save progress across devices.</p>}
    <div className={styles.roadmapList}>{journeys.map(path => {
      const progress = courseProgress(path, records);
      const href = `/roadmaps/${path.level}`;
      const Icon = path.level === "beginner" ? Sprout : path.level === "intermediate" ? Layers3 : Orbit;
      const action = ready ? progress.action : error ? "Explore" : "Start";
      return <section key={path.level} aria-label={`${path.title} roadmap progress`} className={styles.roadmap}
        data-in-progress={ready && progress.count > 0 && progress.count < progress.total}>
          <div className={styles.roadmapIntro}>
            <span className={styles.roadmapIcon}><Icon size={21} aria-hidden="true"/></span>
            <div><h3 className={styles.roadmapTitle}>{path.title}</h3>
              <p className={styles.roadmapAudience}>{path.audience}</p>
              <p className={styles.curriculumCount}>{progress.total} curriculum lessons · {courseFor(path).length} modules</p>
            </div>
          </div>
          {ready ? <div id={`roadmap-${path.level}-progress`}>
            <p className={styles.progressLabel}><span>{progress.count} / {progress.total} lessons completed</span><strong>{progress.percent}%</strong></p>
            <progress className={styles.bar} max={progress.total} value={progress.count} aria-label={`${path.title} completion`}/>
            <p className={styles.status}>{progress.status} · {progress.xp} Learning XP</p>
          </div> : <span className={styles.status}>{error ? "Progress unavailable" : path.summary}</span>}
          <Link className={`${product.action} ${styles.rowDirection}`} href={href}
            aria-label={`${action} ${path.title} roadmap`} aria-describedby={ready ? `roadmap-${path.level}-progress` : undefined}>
            {action}<ArrowRight size={17} aria-hidden="true"/>
          </Link>
      </section>;
    })}</div>
  </>;
}
