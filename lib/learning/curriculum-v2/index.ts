import { advanced } from "./advanced";
import { beginner } from "./beginner";
import { foundation } from "./foundation";
import { intermediate } from "./intermediate";
import { mathematics } from "./mathematics";
import { curriculumVersion, type Module, type ModuleDraft, type Resource, type RoadmapView, type Stage, type Unit } from "./model";
import { courseFor, lessonHref, type LessonProgress } from "../course";
import { journeys } from "../journeys";
import reviewed from "../../../content/learning/curriculum-v2/resources.json";

export const resources = Object.fromEntries((reviewed as Resource[]).map(item => [item.id, item]));
const drafts: readonly ModuleDraft[] = [...foundation, ...beginner, ...intermediate, ...advanced, ...mathematics];
// Display positions follow the canonical roadmap, including Advanced across both tracks.
const moduleCounts = new Map<string, number>();
export const modules: Module[] = drafts.map(module => {
  const track = module.track ?? "core";
  const storageRoadmap = track === "mathematics" ? track : module.stage;
  const number = (moduleCounts.get(storageRoadmap) ?? 0) + 1;
  moduleCounts.set(storageRoadmap, number);
  return {
    number, id: module.id, title: module.title, stage: module.stage, track,
    units: module.units.map((unit, index) => ({
      ...unit, version: curriculumVersion, stage: module.stage, track, module: module.id,
      storageRoadmap, number: `${number}.${index + 1}`,
      difficulty: unit.difficulty ?? module.stage, source: unit.source ?? [], required: unit.required ?? [], recommended: unit.recommended ?? [],
      topics: unit.topics ?? [], legacyEquivalents: [],
    })),
  };
});
export const units = modules.flatMap(module => module.units);
const byId = new Map(units.map(unit => [unit.id, unit]));

export const stages = [
  { id: "foundation", title: "Foundation", focus: "Programming & Mathematics", description: "Write Python independently and build the mathematical intuition you’ll use in your first models.", outcome: "Translate a formula into code and test it before starting machine learning." },
  { id: "beginner", title: "Beginner", focus: "Classical Machine Learning", description: "Work with real datasets, train a baseline and measure how well it generalizes.", outcome: "Deliver a reproducible baseline notebook with a defensible validation split." },
  { id: "intermediate", title: "Intermediate", focus: "AI Olympiad Core", description: "Start with the Summer Plan’s July Week 2, build Micrograd and move into PyTorch and recurring implementation practice.", outcome: "Implement learning algorithms, train models and compare experiments reliably." },
  { id: "advanced", title: "Advanced", focus: "Deep Learning & Specializations", description: "Follow Deep Learning School into Computer Vision and NLP. Choose a specialization or study both.", outcome: "Complete a vision or NLP project with a baseline, held-out evaluation and error analysis." },
] as const;
export const supporting = [
  { id: "mathematics", title: "Mathematics for AI", focus: "Parallel track", description: "Start with limits, derivatives and probability. Continue with Khan Academy and MIT alongside machine learning.", outcome: "Use vectors, derivatives and statistics to reason about models and evaluation." },
  { id: "computer-vision", title: "Computer Vision", focus: "Advanced specialization", description: "Follow DLS Semester 1 from neural-network foundations to classification, segmentation, detection and a project.", outcome: "Train and evaluate an image model and explain where it fails." },
  { id: "nlp", title: "NLP", focus: "Advanced specialization", description: "Follow DLS Semester 2 from text representations through Transformers, retrieval, evaluation and a project.", outcome: "Build a text-modeling project and measure what it does well and where it fails." },
] as const;
export const roadmaps = [...stages, ...supporting];
export const roadmapHref = (view: RoadmapView) => `/roadmaps/${view}`;
export const keyFor = (id: string) => `v2:${id}`;
export const unitHref = (unit: Unit) => lessonHref(unit.storageRoadmap, keyFor(unit.id));
export function getUnit(id: string) { return byId.get(id); }
export function getRoadmap(id: string) { return roadmaps.find(path => path.id === id); }
export function getUnitForRoute(view: string, segment: string) {
  try {
    const key = decodeURIComponent(segment);
    const unit = key.startsWith("v2:") ? byId.get(key.slice(3)) : undefined;
    return unit && (unit.storageRoadmap === view || ((view === "computer-vision" || view === "nlp") && unit.track === view)) ? unit : undefined;
  } catch { return undefined; }
}
export function modulesFor(view: RoadmapView) {
  if (view === "mathematics" || view === "computer-vision" || view === "nlp") return modules.filter(module => module.track === view);
  return modules.filter(module => module.stage === view && module.track !== "mathematics");
}
export function currentProgress(records: readonly LessonProgress[], view?: RoadmapView) {
  const done = new Set(records.filter(record => record.completed_at && getUnitForRoute(record.roadmap_id, record.lesson_id)?.storageRoadmap === record.roadmap_id).map(record => record.lesson_id));
  return progressForKeys(done, view);
}

export function progressForKeys(done: Set<string>, view?: RoadmapView) {
  const list = view ? modulesFor(view).flatMap(module => module.units) : units;
  const completed = list.filter(unit => done.has(keyFor(unit.id)));
  const count = completed.length;
  const coreCount = completed.filter(unit => !unit.extended).length;
  const coreTotal = list.filter(unit => !unit.extended).length;
  const nextCore = list.find(unit => !unit.extended && !done.has(keyFor(unit.id)));
  const nextExtended = list.find(unit => unit.extended && !done.has(keyFor(unit.id)));
  const next = nextCore ?? nextExtended;
  return { count, total: list.length, coreCount, coreTotal, nextCore, nextExtended, extendedCount: count - coreCount, extendedTotal: list.length - coreTotal, percent: Math.floor(100 * count / list.length), done, next };
}
export const legacyLessons = journeys.flatMap(path => courseFor(path).flatMap(module => module.lessons.map(lesson => ({
  ...lesson, roadmap: path.level, path: path.title, href: lessonHref(path.level, lesson.id),
}))));
export function historicalProgress(records: readonly LessonProgress[]) {
  return legacyLessons.filter(lesson => records.some(row => row.roadmap_id === lesson.roadmap && row.lesson_id === lesson.id && row.completed_at));
}
export function recommendedStageUnit(stage: Stage, records: readonly LessonProgress[]) {
  return currentProgress(records, stage).next;
}

export function roadmapsForTopic(topic: string) {
  const views = new Set(units.filter(unit => unit.topics.includes(topic))
    .map(unit => unit.track === "core" ? unit.storageRoadmap : unit.track));
  return roadmaps.filter(path => views.has(path.id));
}
