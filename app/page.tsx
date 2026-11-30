import type { Metadata } from "next";
import { Suspense } from "react";
import { AtlasEntry } from "@/components/atlas-entry";
import { HomeCompetitions, HomeDiscussions, HomePractice } from "@/components/home-discovery";
import { getOwnLearningState } from "@/lib/data/learning-progress";
import { recommendedStageUnit, stages, unitHref } from "@/lib/learning/curriculum-v2";

export const metadata: Metadata = {
  title: { absolute: "KAIZ · Train for AI olympiads" },
  description: "AI olympiad lessons, practice and competitions for students in Kazakhstan.",
};

export default async function HomePage() {
  const { user, records, error } = await getOwnLearningState();
  const paths = stages.map(({ id: level, title }) => {
    const lesson = recommendedStageUnit(level, user && !error ? records : []);
    return {
      level, title,
      lesson: lesson?.title ?? null,
      href: lesson ? unitHref(lesson) : `/roadmaps/${level}`,
      mapHref: level === "foundation" ? "/learn?track=coding-ai" : `/roadmaps/${level}?view=map`,
    };
  });
  return <div className="atlas-page"><div className="atlas-frame">
    <AtlasEntry paths={paths} progressError={error}/>
    <div className="atlas-shelf">
      <HomePractice/>
      <Suspense fallback={<p role="status">Loading olympiads…</p>}><HomeCompetitions/></Suspense>
    </div>
    <HomeDiscussions/>
  </div></div>;
}
