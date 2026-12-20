export const curriculumVersion = 2;
export type Stage = "foundation" | "beginner" | "intermediate" | "advanced";
export type StorageRoadmap = Stage | "mathematics";
export type RoadmapView = StorageRoadmap | "computer-vision" | "nlp";
export type Track = "core" | "mathematics" | "computer-vision" | "nlp";
export type WorkKind = "video" | "playlist segment" | "course section" | "full course" | "reading" | "exercise" | "problem set" | "assignment" | "exam" | "project";
export type Evidence = "code" | "notebook" | "explanation" | "publisher exercises" | "self-graded exam";
export type ResourceRole = "primary" | "alternative" | "supplementary";
export type ReviewStatus = "content-inspected" | "description-verified" | "partially-accessible" | "login-required" | "paid" | "inaccessible" | "historical-assignment-unresolved";
export type Resource = {
  id: string;
  title: string;
  url: string;
  publisher: string;
  language: string;
  status: ReviewStatus;
  access: string;
  coverage: string;
  exercises: string;
  evidenceUrl?: string;
  reviewed: string;
};
export type AssignedResource = {
  resource: string;
  kind: WorkKind;
  scope: string;
  role: ResourceRole;
  url?: string;
  extended?: boolean;
};
export type SourceRef = `A:${string}` | `B:${string}`;
export type UnitDraft = {
  id: string;
  title: string;
  description: string;
  outcomes: readonly string[];
  practice: string;
  completion: string;
  evidence: Evidence;
  workload: readonly [theoryMinutes: number, practiceMinutes: number];
  resources: readonly AssignedResource[];
  source?: readonly SourceRef[];
  required?: readonly string[];
  recommended?: readonly string[];
  topics?: readonly string[];
  difficulty?: Stage;
  extended?: boolean;
};
export type ModuleDraft = {
  id: string;
  title: string;
  stage: Stage;
  track?: Track;
  units: readonly UnitDraft[];
};
export type Unit = Omit<UnitDraft, "source" | "required" | "recommended" | "topics" | "difficulty"> & {
  number: string;
  version: typeof curriculumVersion;
  stage: Stage;
  storageRoadmap: StorageRoadmap;
  track: Track;
  module: string;
  source: readonly SourceRef[];
  required: readonly string[];
  recommended: readonly string[];
  topics: readonly string[];
  difficulty: Stage;
  legacyEquivalents: readonly { roadmap: string; lesson: string }[];
};
export type Module = Omit<ModuleDraft, "units" | "track"> & { number: number; track: Track; units: Unit[] };
export function resource(resource: string, kind: WorkKind, scope: string, options: Omit<Partial<AssignedResource>, "resource" | "kind" | "scope"> = {}): AssignedResource {
  return { resource, kind, scope, role: "primary", ...options };
}
