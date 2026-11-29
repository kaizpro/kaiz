import type { Metadata } from "next";
import { Suspense } from "react";
import { AtlasEntry } from "@/components/atlas-entry";
import { HomeCompetitions, HomeDiscussions, HomePractice } from "@/components/home-discovery";
import { getOwnLearningState } from "@/lib/data/learning-progress";
import { journeys } from "@/lib/learning/journeys";
import { recommendedAtlasLesson } from "@/lib/learning/ioai-navigation";
import { getLearningStep } from "@/lib/learning/learning-steps";

export const metadata: Metadata = {
  title: { absolute: "KAIZ · Train for AI olympiads" },
  description: "AI olympiad lessons, practice and competitions for students in Kazakhstan.",
};

export default async function HomePage() {
  const { user, records, error } = await getOwnLearningState();
  const paths = journeys.map(({ level, title }) => {
    const lesson = recommendedAtlasLesson(level, records, Boolean(user && !error));
    return {
      level, title,
      lesson: lesson ? getLearningStep(lesson.topic.id)?.title ?? lesson.topic.title : null,
      href: lesson?.href ?? `/roadmaps/${level}`,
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
