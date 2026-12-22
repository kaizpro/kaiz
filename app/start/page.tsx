import type { Metadata } from "next";
import Link from "@/components/learning/learning-link";
import { Suspense } from "react";
import { RoadmapProgressList } from "@/components/learning/roadmap-progress-list";
import { getOwnLearningState, type LearningState } from "@/lib/data/learning-progress";
import { CurriculumEntry } from "@/components/learning/curriculum-entry";
import { entryProfiles } from "@/lib/learning/curriculum-v2/entry-paths";
import { historicalProgress } from "@/lib/learning/curriculum-v2";
import { PageHero } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";

export const metadata: Metadata = { title: "AI Olympiad Roadmaps", description: "Four AI Olympiad roadmaps based on two preparation plans, with a parallel mathematics track and saved progress.", alternates: { canonical: "https://kaizpro.com/roadmaps" } };

async function PreviousCurriculumNote({ progress }: { progress: Promise<LearningState> }) {
  const state = await progress;
  return historicalProgress(state.records).length > 0 && <p className="my-4 text-sm text-muted-foreground">Your previous curriculum completions and Learning XP are saved in <Link prefetch={false} href="/dashboard#previous-curriculum" className="text-primary underline">My Learning</Link>.</p>;
}

export default function StartPage() {
  const progress = getOwnLearningState();
  return <div className={product.page}>
    <PageHero title="AI Olympiad Roadmaps" description="Build from Python and mathematics to classical ML, Olympiad practice, Computer Vision and NLP." motif="learning"/>
    <CurriculumEntry profiles={entryProfiles}/>
    <h2 className="sr-only">Roadmap stages</h2>
    <RoadmapProgressList progress={progress}/>
    <Suspense fallback={null}><PreviousCurriculumNote progress={progress}/></Suspense>
    <nav className={`${product.actions} mt-4`} aria-label="Explore learning"><Link href="/roadmaps/mathematics" className={product.action}>Mathematics for AI</Link><Link href="/learn/topics" className={product.action}>AI Topics</Link><Link href="/learn" className={product.action}>Learning Tree</Link><Link href="/strategist" className={product.action}>Personal AI Strategist</Link></nav>
  </div>;
}
