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

async function recommendations() {
  const { user, records, error } = await getOwnLearningState();
  return {
    byStage: Object.fromEntries(stages.map(({ id }) => {
      const lesson = error ? null : recommendedStageUnit(id, user ? records : []);
      return [id, lesson ? { title: `${lesson.number} ${lesson.title}`, href: unitHref(lesson) } : null];
    })),
    error,
  };
}

export default function HomePage() {
  const paths = stages.map(({ id: level, title }) => ({
    level, title, mapHref: level === "foundation" ? "/learn?track=coding-ai" : `/roadmaps/${level}?view=map`,
  }));
  return <div className="atlas-page"><div className="atlas-frame">
    <AtlasEntry paths={paths} recommendations={recommendations()}/>
    <div className="atlas-shelf">
      <HomePractice/>
      <Suspense fallback={<p role="status">Loading olympiads…</p>}><HomeCompetitions/></Suspense>
    </div>
    <HomeDiscussions/>
  </div></div>;
}
