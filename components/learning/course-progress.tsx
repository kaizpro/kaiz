import Link from "@/components/navigation-link";
import type { ReactNode } from "react";
import { courseProgress, lessonHref, type LessonProgress } from "@/lib/learning/course";
import type { Journey } from "@/lib/learning/journeys";
import styles from "./course.module.css";
import { ProgressUnavailable } from "./progress-unavailable";

export function CourseProgress({ path, records, signedIn, error, action }: { path: Journey; records: readonly LessonProgress[]; signedIn: boolean; error: string | null; action?: ReactNode }) {
  if (error) return <div className={styles.summary}><ProgressUnavailable message={error}/></div>;
  const progress = courseProgress(path, records);
  if (!signedIn) return <section className={`${styles.summary} ${styles.guestSummary}`} aria-label="Roadmap progress">
    <div><h2>Track your progress</h2><p><Link className="text-primary underline underline-offset-4" href={`/auth/login?next=${encodeURIComponent(`/roadmaps/${path.level}`)}`}>Sign in to save progress</Link> across devices.</p></div>
    {action}
  </section>;
  return <section className={`${styles.summary} ${styles.savedSummary}`} aria-label={`${path.title} saved progress`}>
    <strong className={styles.percent}>{progress.percent}%</strong>
    <div className={styles.progressTrack}>
      <p><strong>{progress.count} / {progress.total} lessons completed</strong> · {progress.xp} Learning XP</p>
      <progress className={styles.bar} max={progress.total} value={progress.count} aria-label={`${path.title} completion`}/>
      <details className={styles.xpDetails}><summary>How Learning XP works</summary><p>Each completed lesson earns 10 Learning XP. Competitive ratings and verified results are separate.</p></details>
    </div>
    {action !== undefined ? action : progress.next ? <Link className={styles.smallAction} href={lessonHref(path.level, progress.next.id)}>{progress.count ? "Continue with next lesson" : "Start first lesson"} · {progress.next.number} {progress.next.topic.title}</Link> : <p className="font-semibold">All {progress.total} lessons completed. You can revisit or undo any completion.</p>}
  </section>;
}
