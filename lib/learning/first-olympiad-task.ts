import { courseFor, lessonHref } from "./course";
import { getJourney } from "./journeys";

const evaluation = courseFor(getJourney("beginner")!).flatMap(unit => unit.lessons)
  .find(lesson => lesson.topic.id === "model-evaluation")!;

export const firstOlympiadTask = {
  title: "Try Your First Olympiad Task",
  href: "/learn/challenges/bike-demand",
  lessonHref: lessonHref("beginner", evaluation.id),
  notebookHref: "/learn/challenges/bike-demand/bike-demand-starter.ipynb",
  dataHref: "/learn/challenges/bike-demand/day.csv",
  sourceHref: "https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset",
} as const;
