import { resource as r, type ModuleDraft, type SourceRef, type UnitDraft } from "./model";
import { openStudy } from "./open-study";
import mit from "../../../content/learning/curriculum-v2/mit-sections.json";

const khan = [
  ["limits", "Limits and continuity", "A:B7", "Compare a numerical table and a graph near a discontinuity."],
  ["derivatives-1", "Differentiation fundamentals", "A:B7", "Estimate a slope numerically before applying a differentiation rule."],
  ["derivatives-2", "Differentiation rules", "A:C7", "Differentiate a composition and verify its derivative numerically."],
  ["derivatives-context", "Contextual applications of differentiation", "A:C8", "Explain the units in a derivative and solve a related-rate question."],
  ["derivatives-analysis", "Analytical applications of differentiation", "A:D7", "Find stationary points and classify them from a derivative sign change."],
  ["multi-functions", "Multivariable functions", "A:D8", "Sketch level sets of a loss surface and label its axes."],
  ["multi-derivatives", "Multivariable derivatives", "A:E7", "Compute two partial derivatives and estimate each by finite differences."],
  ["multi-applications", "Applications of multivariable derivatives", "A:F7", "Compare two gradient steps from the same point and explain the difference."],
] as const;

const openSingleVariable = (id: string, scope: string) =>
  openStudy("mit-single", scope, mit.single.find(section => section.id === id)!.url);
const openDifferentiation = [
  openSingleVariable("1A", "MIT · limits and continuity readings and problems"),
  openSingleVariable("1A", "MIT · definition of the derivative and basic rules"),
  openSingleVariable("1B", "MIT · chain rule, implicit differentiation and inverse functions"),
];

const khanUnits: UnitDraft[] = khan.map(([id, title, source, practice], index) => ({
  id: `khan-${id}`, title, description: "Use the Khan Academy unit or the open MIT material where listed. Check the idea on a new example.",
  outcomes: [practice], practice: `Try a selection of the linked exercises. ${practice}`,
  completion: "Show your reasoning for the practice check and solve one new exercise independently.",
  evidence: "publisher exercises", workload: [80, 115], extended: index > 2,
  recommended: index ? [`khan-${khan[index - 1][0]}`] : ["school-algebra"], topics: [index === 0 ? "limits" : index > 4 ? "multivariable-calculus" : "derivatives"],
  source: index === 7 ? [source, "A:G7"] : [source],
  resources: [r(`khan-${id}`, "course section", `Unit ${index > 4 ? index - 4 : index + 1} · ${title}`), ...openDifferentiation.slice(index, index + 1)],
}));

const mitWeeks = [
  ["June Week 3", "Limits and 1.A", "D3", ["1A"], "Use the Khan Academy Limits unit before starting MIT 1.A."],
  ["June Week 4", "Differentiation and Exam 1", "E3", ["1A", "1B", "E1"], "Finish 1.A and 1.B, then sit Exam 1 without the solution key."],
  ["July Week 1", "Approximation and optimization", "F3", ["2A", "2B"], "Use a local approximation, then solve and check a one-variable optimization problem."],
  ["July Week 2", "Mean value theorem and Exam 2", "G3", ["2C", "E2"], "Complete 2.C and grade Exam 2. Redo one question whose reasoning was incomplete."],
  ["July Week 3", "Definite integrals and applications", "H3", ["3A", "3B"], "Relate an accumulated quantity to a definite integral and explain its units."],
  ["July Week 4", "Numerical integration and Exam 3", "I3", ["3C", "E3"], "Compare a numerical approximation with an exact answer, then sit Exam 3."],
  ["August Week 1", "Integration techniques", "J3", ["4A", "4B"], "Choose a method before integrating and check it by differentiating your result."],
  ["August Week 2", "Polar coordinates and Exam 4", "K3", ["4C", "E4"], "Sketch the curve before calculating and sit Exam 4."],
  ["August Week 3", "Improper integrals and Taylor series", "L3", ["5A", "5B"], "Compare a Taylor approximation against the original function near and away from its center."],
  ["August Week 4", "Single Variable Calculus final", "M3", ["EF"], "Take the final exam independently, grade it and revisit two missed concepts."],
] as const;

const multivariableWeeks = [
  ["September Week 1", "Vectors, matrices and systems", "N3", ["1A", "1B"], "Solve a small system and check the result by multiplying the matrix and solution."],
  ["September Week 2", "Parametric curves and Exam 1", "O3", ["1C", "E1"], "Sketch a parametric curve before sitting Exam 1."],
  ["September Week 3", "Partial derivatives and gradients", "P3", ["2A", "2B"], "Compare an analytic gradient with a numerical estimate before trying the publisher exercises."],
  ["September Week 4", "Constrained optimization and Exam 2", "Q3", ["2C", "E2"], "Check an optimum against its constraint, then sit Exam 2."],
] as const;

function mitUnits(weeks: typeof mitWeeks | typeof multivariableWeeks, multi = false): UnitDraft[] {
  const sections = multi ? mit.multivariable : mit.single;
  const prefix = multi ? "mit-multi" : "mit-single";
  return weeks.map(([week, title, cell, keys, practice], i) => ({
    id: `${prefix}-${cell.toLowerCase()}`, title, description: `${week} in the Summer Plan. Follow the publisher’s sections, worked examples and exercises in order.`,
    outcomes: [practice], practice, completion: "Finish the linked work and use the published solutions to review errors.",
    evidence: keys.some(key => key.startsWith("E")) ? "self-graded exam" : "publisher exercises",
    workload: [keys.length === 1 ? 60 : 135, keys.length === 1 ? 130 : 180], extended: true,
    recommended: i ? [`${prefix}-${weeks[i - 1][2].toLowerCase()}`] : [multi ? "linear-algebra-intuition" : "calculus-intuition"],
    topics: multi ? [i < 2 ? "matrix-operations" : "partial-derivatives"] : [i < 4 ? "derivatives" : "integrals"],
    source: [`B:${cell}` as SourceRef],
    resources: [
      ...(cell === "D3" ? [r("khan-ap", "course section", "Limits · original AP Calculus BC link"), r("khan-limits", "course section", "Direct link · Limits and continuity")] : []),
      ...keys.map(key => {
        const section = sections.find(item => item.id === key)!;
        return r(multi ? (cell === "Q3" ? "mit-partial" : "mit-vectors") : "mit-single", key.startsWith("E") ? "exam" : "course section", section.title, { url: section.url });
      }),
    ],
  }));
}

export const mathematics = [
  { id: "calculus-practice", title: "Khan Academy · AP Calculus BC", stage: "foundation", track: "mathematics", units: khanUnits.slice(0, 5) },
  { id: "single-variable", title: "MIT · Single Variable Calculus", stage: "beginner", track: "mathematics", units: mitUnits(mitWeeks) },
  { id: "multivariable", title: "Khan Academy · Multivariable Calculus", stage: "intermediate", track: "mathematics", units: khanUnits.slice(5) },
  { id: "mit-multivariable", title: "MIT · Multivariable Calculus", stage: "intermediate", track: "mathematics", units: mitUnits(multivariableWeeks, true) },
  {
    id: "applied-math", title: "Probability and statistics for evaluation", stage: "beginner", track: "mathematics", units: [{
      id: "probability-statistics", title: "Reason about uncertainty in a validation score", description: "Use KAIZ’s probability and statistics material to fill the gap between calculus and model evaluation.",
      outcomes: ["Distinguish sample variability from a change in model quality and interpret an imbalanced result."],
      practice: "Resample a small validation table, compute a score distribution and compare it with the score from an always-majority classifier.",
      completion: "Explain the difference between class prevalence and an observed score, and report how the score moves between samples.",
      evidence: "notebook", workload: [110, 120], recommended: ["school-algebra", "numpy-arrays"], topics: ["basic-probability", "sampling", "descriptive-statistics"],
      resources: [r("kaiz-probability", "reading", "Basic probability"), r("kaiz-statistics", "reading", "Descriptive statistics"), r("kaiz-faio", "assignment", "FAIO statistics practice")],
    }],
  },
] satisfies readonly ModuleDraft[];
