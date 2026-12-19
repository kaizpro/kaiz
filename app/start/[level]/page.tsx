import type { Metadata } from "next";
import Link from "@/components/navigation-link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, ChevronDown, ChevronRight, Layers3, MessageCircle, Target, Trophy } from "lucide-react";
import { getJourney, journeys, type Journey } from "@/lib/learning/journeys";
import { readArea } from "@/lib/learning/ioai-navigation";
import { classicNext } from "@/lib/learning/classic-roadmap";
import { getOwnLearningState, type LearningState } from "@/lib/data/learning-progress";
import { CourseProgress } from "@/components/learning/course-progress";
import { CourseModules } from "@/components/learning/course-modules";
import { IoaiOverview } from "@/components/learning/ioai-overview";
import { JourneyCompetitions } from "@/components/learning/journey-competitions";
import { PracticeSources } from "@/components/learning/practice-sources";
import { CurriculumRoadmap } from "@/components/learning/curriculum-v2";
import { getRoadmap, roadmaps } from "@/lib/learning/curriculum-v2";
import { ProgressPending } from "@/components/learning/progress-pending";
import { ProgressUnavailable } from "@/components/learning/progress-unavailable";
import { ProductIllustration } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";
import styles from "@/components/learning/course.module.css";

type Props = { params: Promise<{ level: string }>; searchParams?: Promise<{ area?: string | string[]; view?: string | string[] }> };
export function generateStaticParams() { return roadmaps.map(path => ({ level: path.id })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = getRoadmap((await params).level);
  return path ? { title: `${path.title} · AI Olympiad Roadmaps`, description: path.description, alternates: { canonical: `https://kaizpro.com/roadmaps/${path.id}` } } : { title: "Roadmap not found" };
}

export default async function JourneyPage({ params, searchParams }: Props) {
  const { level } = await params;
  const current = getRoadmap(level);
  if (!current) notFound();
  const query = await searchParams;
  const area = readArea(query?.area), map = query?.view === "map";
  const path = getJourney(level);
  if (!path || !(map || area || query?.view === "legacy")) return <CurriculumRoadmap view={current.id}/>;
  const progress = getOwnLearningState();
  const practiceHref = path.practiceQuery ? `/problems?${new URLSearchParams({ q: path.practiceQuery })}` : "/problems";
  const header = <header className={styles.heading}>
    <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
      <Link href="/roadmaps">Roadmaps</Link><ChevronRight size={14} aria-hidden="true"/><span aria-current="page">{path.title}</span>
    </nav>
    <h1>{map ? `${path.title} Skill Atlas` : `Previous ${path.title} roadmap`}</h1>
    <p>{map ? path.audience : "Review the previous curriculum and its saved lesson progress."}</p>
    <nav className={styles.levels} aria-label="Roadmap levels">
      {journeys.map(profile => <Link key={profile.level} className={product.action} href={`/roadmaps/${profile.level}?view=${map ? "map" : "legacy"}`}
        aria-current={profile.level === path.level ? "page" : undefined}>{profile.title}</Link>)}
      <Link className={product.action} href={`/roadmaps/${path.level}${map ? "" : "?view=map"}`}>
        <Layers3 size={16} aria-hidden="true"/>{map ? "Current roadmap" : "Explore Skill Atlas"}
      </Link>
    </nav>
    {!map && <Link className={product.action} href={`/roadmaps/${path.level}`}>Open the current roadmap</Link>}
    {map && <nav className={product.actions} aria-label="Roadmap shortcuts"><Link href="/learn/topics" className={product.action}>AI Topics</Link><Link href={practiceHref} className={product.action}>Practice</Link></nav>}
  </header>;

  return <div className={product.page}>
    {map ? <>{header}<Suspense fallback={<ProgressPending/>}>
      <LegacyRoadmapContent path={path} progress={progress} area={area} map/>
    </Suspense></> :
      <div className={styles.layout}>
        {header}
        <div className={styles.content}>
          <Suspense fallback={<ProgressPending/>}>
            <LegacyRoadmapContent path={path} progress={progress} area={area}/>
          </Suspense>
        </div>
        <aside className={styles.sidebar} aria-label="Roadmap resources">
          <ProductIllustration motif="orbit"/>
          <section className={styles.sideSection}>
            <h2><Target size={18} aria-hidden="true"/>Roadmap outcome</h2><p>{path.outcome}</p>
          </section>
          <section className={styles.sideSection}>
            <h2><Trophy size={18} aria-hidden="true"/>Olympiad editions</h2>
            <Suspense fallback={<p role="status">Loading editions…</p>}><JourneyCompetitions slugs={path.competitionSlugs}/></Suspense>
            <Link href="/competitions" className="inline-flex min-h-11 items-center text-sm text-primary hover:underline">All competitions</Link>
          </section>
          <details className={styles.sideSection}>
            <summary><Layers3 size={18} aria-hidden="true"/>Practice sources<ChevronDown size={16} aria-hidden="true"/></summary>
            <PracticeSources level={path.level}/>
          </details>
          <Link href="/discussions?category=help" className={product.action}><MessageCircle size={16} aria-hidden="true"/>Ask a question</Link>
          <nav className={styles.sideLinks} aria-label="Roadmap shortcuts">
            <Link href="/learn/topics" className={product.action}>AI Topics</Link><Link href={practiceHref} className={product.action}>Practice</Link>
          </nav>
        </aside>
      </div>}
  </div>;
}

async function LegacyRoadmapContent({ path, progress, area, map }: {
  path: Journey; progress: Promise<LearningState>; area?: number; map?: boolean;
}) {
  const state = await progress;
  const ready = Boolean(state.user) && !state.error;
  if (map) return <>
    {state.error && <ProgressUnavailable message={state.error}/>}
    <IoaiOverview profile={path.level} area={area} records={state.records} canSave={ready}/>
  </>;

  const recommendation = classicNext(path, state.records, ready);
  const action = recommendation.next ? <Link prefetch={false} className={`${product.action} ${product.primary}`} data-classic-next href={recommendation.next.href}>
    {recommendation.continuing ? "Continue learning" : "Start learning"} · {recommendation.next.title}
    <ArrowRight size={16} aria-hidden="true"/>
  </Link> : <p>{path.level === "beginner" ? "Core sequence complete. Review lessons or explore optional study below." : "All lessons complete. Review or undo any completion below."}</p>;
  return <>
    <CourseProgress path={path} records={state.records} signedIn={Boolean(state.user)} error={state.error} action={action}/>
    {area && <details className={product.details}><summary>Linked course contents</summary><IoaiOverview profile={path.level} area={area} course records={state.records} canSave={ready}/></details>}
    <h2 className="sr-only">Curriculum modules</h2>
    <CourseModules path={path} records={state.error ? [] : state.records} canSave={ready}/>
  </>;
}
