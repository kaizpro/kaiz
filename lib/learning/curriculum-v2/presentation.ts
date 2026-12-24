import { modulesFor, resources, unitHref } from "./index";
import type { AssignedResource, RoadmapView, Unit } from "./model";

export function duration(minutes?: number | null) {
  if (minutes == null || !Number.isFinite(minutes) || minutes < 0) return "Not estimated";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours}h`, (rest || !hours) && `${rest}m`].filter(Boolean).join(" ");
}

// A direct specialization URL still resolves to the existing Advanced identity.
// Only an explicit visit from the full Advanced sequence includes both tracks.
export function sequenceHref(unit: Unit, view: RoadmapView) {
  return unitHref(unit) + (view === "advanced" ? "?view=advanced" : "");
}

export function sequence(unit: Unit, fullAdvanced = false) {
  const view = unit.track === "core" || fullAdvanced ? unit.storageRoadmap : unit.track;
  const modules = modulesFor(view);
  const list = modules.flatMap(item => item.units);
  const index = list.indexOf(unit);
  return { view, modules, current: modules.find(item => item.id === unit.module)!,
    previous: list[index - 1], next: list[index + 1] };
}

const restricted = new Set(["paid", "login-required", "historical-assignment-unresolved", "inaccessible"]);
export function studyPlan(links: readonly AssignedResource[]) {
  const primary = links.filter(item => item.role === "primary" && !item.extended);
  const needsOpenRoute = !primary.length || primary.some(({ resource }) => {
    const { status, access } = resources[resource];
    return restricted.has(status) || status === "partially-accessible" || /account for running exercises/i.test(access);
  });
  const open = needsOpenRoute ? links.filter(item => item.role === "alternative" && !item.extended) : [];
  // Keep usable readings and exercises in order even in mixed assignments.
  const study = primary.filter(item => !open.length || !restricted.has(resources[item.resource].status));
  const additional = links.filter(item => !study.includes(item) && !open.includes(item));
  return { study, open, additional };
}

export function accessNote(resource: string) {
  const { access, status } = resources[resource];
  if (status === "login-required") return "Enrollment required for lessons";
  if (status === "paid") return "Paid course";
  if (status === "inaccessible") return "Access unconfirmed";
  if (restricted.has(status) || /account for|unconfirmed|enrolled access|access varies/i.test(access)) {
    return access.replace(/^Free; /, "").replace(/^./, c => c.toUpperCase());
  }
}

// Evidence describes what learners show. Some publisher tasks also offer
// standalone computations, while others require work on the publisher's site.
const notebookOverrides = new Map<string, boolean>([
  ["python-review", false], ["pandas-hard", false],
  ["kaggle-python", true], ["pandas-course", true], ["ml-theory-40", true],
  ["kaggle-first-model", true], ["kaggle-model-comparison", true],
  ["kaggle-ml-pipelines", true], ["kaggle-ml-validation", true],
  ["khan-limits", true], ["khan-derivatives-1", true], ["khan-derivatives-2", true],
  ["khan-multi-derivatives", true], ["khan-multi-applications", true],
  ["mit-single-l3", true], ["mit-multi-n3", true], ["mit-multi-p3", true],
]);

export function supportsNotebook(unit: Pick<Unit, "id" | "evidence">) {
  return notebookOverrides.get(unit.id) ?? (unit.evidence === "notebook" || unit.evidence === "code");
}
