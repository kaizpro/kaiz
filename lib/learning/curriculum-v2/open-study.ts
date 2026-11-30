import { resource as r, type WorkKind } from "./model";

export function openStudy(resource: string, scope: string, url?: string, kind: WorkKind = "reading") {
  return r(resource, kind, scope, { role: "alternative", url });
}

export function pytorchBasics(section: string, scope: string) {
  return openStudy("pytorch-official", scope, `https://docs.pytorch.org/tutorials/beginner/basics/${section}_tutorial.html`);
}

export function sklearn(section: string, scope: string) {
  return openStudy("kaiz-sklearn", scope, `https://scikit-learn.org/stable/${section}.html`);
}

export function dlsArchive(semester: 1 | 2, section: string, scope: string, kind: WorkKind = "reading") {
  const base = semester === 1 ? "DLSchool/deep-learning-school/tree/fall_2021_part1" : "DeepLearningSchool/part_2_nlp/tree/main";
  return openStudy(`dls-public-${semester}`, scope, `https://github.com/${base}/${section}`, kind);
}
