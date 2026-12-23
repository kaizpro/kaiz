import type { Metadata } from "next";
import Link from "@/components/learning/learning-link";
import { redirect } from "next/navigation";
import { getOwnLearningState } from "@/lib/data/learning-progress";
import { currentProgress, getUnitForRoute, historicalProgress, roadmapHref, stages, supporting, unitHref } from "@/lib/learning/curriculum-v2";
import curriculumStyles from "@/components/learning/curriculum-v2.module.css";
import { RoadmapProgressList } from "@/components/learning/roadmap-progress-list";
import courseStyles from "@/components/learning/course.module.css";
import { Suspense } from "react";
import { DashboardPractice } from "@/components/learning/dashboard-practice";
import { PageIntro } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";
import styles from "@/components/training/catalog.module.css";
export const metadata:Metadata={title:"My learning",robots:{index:false,follow:false}};
export default async function DashboardPage() {
  const state=await getOwnLearningState(); if(!state.user && !state.error)redirect("/auth/login?next=%2Fdashboard");
  const records=state.error?[]:state.records;
  const summary=currentProgress(records);
  const historical=historicalProgress(records);
  const recent=[...records].sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).find(record=>summary.done.has(record.lesson_id));
  const recentUnit=recent && getUnitForRoute(recent.roadmap_id,recent.lesson_id);
  const recentView=recentUnit?.track === "computer-vision" || recentUnit?.track === "nlp" ? recentUnit.track : recentUnit?.storageRoadmap;
  const {next,nextCore}=currentProgress(records,recentView);
  const xp=(summary.count+historical.length)*10;
  const active=[...stages,supporting[0]].filter(path=>{ const value=currentProgress(records,path.id); return value.count>0 && value.count<value.total; }).length;
  return <div className={product.page}>
    <PageIntro title="My learning" description="Your saved lessons and private practice."><Link className={product.action} href="/roadmaps">Browse roadmaps</Link></PageIntro>
    {!state.error && <section className={courseStyles.summary} aria-label="Overall learning progress"><dl className={courseStyles.totals}><div><dt>Core units logged</dt><dd>{summary.coreCount} / {summary.coreTotal}</dd></div><div><dt>Extended units logged</dt><dd>{summary.extendedCount} / {summary.extendedTotal}</dd></div><div><dt>Learning XP</dt><dd>{xp} Learning XP</dd></div><div><dt>Active roadmaps</dt><dd>{active}</dd></div></dl><progress className={courseStyles.bar} max={summary.total} value={summary.count} aria-label="Units logged across all tracks"/><p>Totals cover every track, including both Advanced specializations. Check readiness on the roadmap you’re following. Extended study is optional.</p><details className={courseStyles.xpDetails}><summary>How Learning XP works</summary><p>Each completed unit earns 10 Learning XP once, including units shared across Advanced and a specialization. Total XP includes {historical.length * 10} Learning XP from the previous curriculum.</p></details><p>{next && <Link className={product.action} prefetch={false} href={unitHref(next)}>{!nextCore ? "Explore extended study" : summary.count ? "Continue learning" : "Start learning"} · {next.number} {next.title}</Link>}</p></section>}
    <h2 className={styles.sectionTitle}>Your roadmaps</h2><RoadmapProgressList records={state.records} signedIn error={state.error} includeMathematics/>
    <details id="previous-curriculum" className={curriculumStyles.notices}>
      <summary>Previous curriculum{!state.error ? ` · ${historical.length} completed · ${historical.length * 10} Learning XP` : ""}</summary>
      <p className={curriculumStyles.secondary}>Previous lessons and saved XP remain available. The current roadmaps have their own progress.</p>
      {historical.length > 0 && <ul className={curriculumStyles.compactList}>{historical.map(item => <li key={item.roadmap + item.id}><Link prefetch={false} href={item.href}>{item.path} · {item.topic.title}</Link></li>)}</ul>}
      <nav className={product.actions} aria-label="Previous roadmaps">{stages.slice(1).map(path=><Link prefetch={false} key={path.id} className={product.action} href={`${roadmapHref(path.id)}?view=legacy`}>{path.title}</Link>)}</nav>
    </details>
    {state.user && <Suspense fallback={<p role="status">Loading private practice…</p>}><DashboardPractice/></Suspense>}
    <nav className={styles.actions} aria-label="My next steps"><Link href="/competitions" className={styles.action}>Explore competitions</Link><Link href="/learn" className={styles.action}>Learning Tree</Link></nav>
  </div>;
}
