import Link from "@/components/navigation-link";
import { Suspense } from "react";
import type { Journey } from "@/lib/learning/journeys";
import type { LearningState } from "@/lib/data/learning-progress";
import { classicModules } from "@/lib/learning/classic-roadmap";
import styles from "./classic.module.css";

async function CompletionMark({ roadmap, id, progress }: { roadmap: string; id: string; progress: Promise<LearningState> }) {
  const { user, records, error } = await progress;
  return user && !error && records.some(row => row.roadmap_id === roadmap && row.lesson_id === id && row.completed_at)
    ? " · ✓ Completed" : null;
}

export function ClassicLessonContents({ path, lessonId, progress }: { path: Journey; lessonId: string; progress: Promise<LearningState> }) {
  return <details className={styles.contents}>
    <summary>Course contents</summary>
    <nav aria-label="Course contents">{classicModules(path).map(module => <section key={module.id}>
      <h2>{module.number}. {module.title}{module.optional ? " · Optional" : ""}</h2>
      <ol>{[...module.lessons, ...module.supporting].map(item => {
        const current = item.roadmap === path.level && item.id === lessonId;
        return <li key={`${item.roadmap}:${item.id}`}><Link prefetch={false} href={item.href} aria-current={current ? "page" : undefined}>
          {item.number} {item.title}{current ? " · Current lesson" : <Suspense fallback={null}><CompletionMark roadmap={item.roadmap} id={item.id} progress={progress}/></Suspense>}{item.roadmap !== path.level ? " · Shared Intermediate lesson" : ""}
        </Link></li>;
      })}</ol>
    </section>)}</nav>
  </details>;
}
