import { resource as r, type ModuleDraft, type UnitDraft } from "./model";
import { openStudy } from "./open-study";
import programming from "../../../content/learning/curriculum-v2/programming.json";
import python from "../../../content/learning/curriculum-v2/python-sections.json";

const pythonIntro = openStudy("python-tutorial", "Read Python expressions, variables and string examples", "https://docs.python.org/3/tutorial/introduction.html");
const pythonControl = openStudy("python-tutorial", "Study branches, loops and function definitions", "https://docs.python.org/3/tutorial/controlflow.html");
const pythonCollections = openStudy("python-tutorial", "Study lists, dictionaries and looping techniques", "https://docs.python.org/3/tutorial/datastructures.html");

function pythonUnit(id: string, title: string, from: number, through: number, practice: string, completion: string, topics: string[], required: string[], theory: number, handsOn: number): UnitDraft {
  return {
    id, title, description: from === 1 ? "Learn input, expressions and conditions in Python." : "Use the assigned Stepik chapters or the Python documentation, then solve the practical check.",
    outcomes: [completion], practice, completion, evidence: "code", workload: [theory, handsOn], topics, required,
    source: [`A:B12`, from < 9 ? "B:B5" : "B:C5"],
    resources: [
      ...python.filter(section => section.position >= from && section.position <= through)
        .map(section => r("stepik-python", "course section", `${section.position}. ${section.title}`, { url: section.url })),
      ...(from <= 5 ? [pythonIntro, pythonControl] : [pythonCollections, pythonControl]),
    ],
  };
}

export const foundation = [
  {
    id: "python-programming", title: "Python programming", stage: "foundation", units: [
      pythonUnit("python-basics", "Write and trace short programs", 1, 4, "Build a unit converter and test it with zero, a negative input and a decimal.", "Read input, branch on a condition and explain the value and type of each intermediate expression.", ["python-fundamentals", "python-control-flow"], [], 100, 180),
      pythonUnit("python-loops", "Loops and string processing", 5, 8, "Read a string and count its digits without using a regular expression. Test empty input and a mix of letters and digits. If using Stepik, take the chapter exam.", "Trace a loop, spot an off-by-one error and explain all three results.", ["python-control-flow"], ["python-basics"], 120, 240),
      pythonUnit("python-collections", "Lists, strings and functions", 9, 13, "Read one line of integers, write a function that returns the even values, and test it with repeated and negative integers.", "Show that your function handles repeated and negative values, then explain each test. Prep for IOAI Gold assigns Stepik through chapter 13.", ["python-collections", "python-functions"], ["python-loops"], 150, 300),
      {
        ...pythonUnit("python-review", "Finish the Summer Plan Python assignment", 14, 16, "Rework two missed exercises without opening your old solutions and finish the mini-project chapters.", "Complete chapters 14–16 to finish the Summer Plan’s 9–16 block.", ["python-functions"], ["python-collections"], 60, 180),
        source: ["B:C5"], extended: true,
      },
      {
        id: "kaggle-python", title: "Use Python in a notebook", description: "Move from console programs to the notebook workflow used throughout the ML roadmaps.",
        outcomes: ["Run a notebook top to bottom and use functions, collections and imports to solve small data exercises."],
        practice: "Use the Kaggle notebooks or create three cells in JupyterLite: define a function that returns a mean, test it on two lists, then compare it with statistics.mean. Restart the kernel and run every cell.",
        completion: "Show that the notebook runs cleanly from the first cell. The source assignment is the complete Kaggle Python course.",
        evidence: "publisher exercises", workload: [120, 210], required: ["python-basics"], recommended: ["python-collections"], topics: ["python-functions", "python-collections"], source: ["A:C12", "B:C6"],
        resources: [r("kaggle-python", "full course", "All seven lessons and exercises"), openStudy("jupyterlite", "Open a public Python notebook for the practice check"), pythonControl, ...[
          ["Hello, Python", "hello-python"], ["Functions and Getting Help", "functions-and-getting-help"],
          ["Booleans and Conditionals", "booleans-and-conditionals"], ["Lists", "lists"], ["Loops and List Comprehensions", "loops-and-list-comprehensions"],
          ["Strings and Dictionaries", "strings-and-dictionaries"], ["Working with External Libraries", "working-with-external-libraries"],
        ].map(([label, slug]) => r("kaggle-python", "course section", label, { url: `https://www.kaggle.com/code/colinmorris/${slug}` }))],
      },
    ],
  },
  {
    id: "implementation-practice", title: "Programming practice", stage: "foundation",
    units: programming.map((set, index) => ({
      id: set.id, title: set.title, description: set.description, outcomes: [set.outcome],
      practice: set.practice, completion: `${set.completion} A local solution with hand-checked test cases also counts.`, evidence: "code" as const, workload: [35, 120] as const,
      extended: index >= 4,
      required: [index < 2 ? "python-basics" : "python-collections"], recommended: index ? [programming[index - 1].id] : [],
      topics: set.topics, resources: set.problems.map(problem => r("codeforces", "problem set", `${problem.id} · ${problem.name} · ${problem.rating ?? "unrated"}`, { url: problem.url, extended: (problem.rating ?? 0) > 1300 })),
    })),
  },
  {
    id: "school-math", title: "Mathematical foundations", stage: "foundation", units: [
      {
        id: "school-algebra", title: "Algebra, equations and graphs", description: "The Summer Plan revisits school algebra in June Weeks 1 and 2. Focus on the parts used to read ML formulas.",
        outcomes: ["Solve equations and inequalities and connect a function’s formula to its graph."],
        practice: "Graph a linear and a quadratic function. Mark their zeros, domains and intersections, then check your solutions by substitution.",
        completion: "Solve an equation and an inequality and explain how one change to a coefficient affects the graph.",
        evidence: "explanation", workload: [150, 150], source: ["B:B3", "B:C3"], topics: ["algebra", "math-functions"],
        resources: [r("teach-in", "course section", "June Weeks 1–2 · algebra and functions"), r("teach-in", "video", "Lecture 3 · equations and inequalities with absolute values", { url: "https://teach-in.ru/lecture/2021-09-08-Kanunnikov-2" }), r("teach-in", "video", "Lecture 11 · logarithms", { url: "https://teach-in.ru/lecture/2021-10-04-Kanunnikov-1" }), r("teach-in", "video", "Lecture 14 · quadratic factorization", { url: "https://teach-in.ru/lecture/2021-11-12-Kanunnikov" }), r("teach-in", "video", "Lecture 15 · roots of a quadratic", { url: "https://teach-in.ru/lecture/2021-11-19-Kanunnikov" })],
      },
      {
        id: "calculus-intuition", title: "Calculus intuition", description: "Connect a derivative to a local change before applying it to a loss function.",
        outcomes: ["Interpret a derivative, explain the chain rule visually and estimate a slope numerically."],
        practice: "Plot a quadratic around its minimum and compare finite differences at three points with the analytic derivative.",
        completion: "Explain why the sign of the derivative tells you which way to move to decrease the quadratic.",
        evidence: "notebook", workload: [110, 60], recommended: ["school-algebra"], topics: ["derivatives", "gradients"], source: ["A:B8"],
        resources: [r("calculus-3b1b", "playlist segment", "Start with Chapters 1–5 (derivatives and chain rule)"), r("calculus-3b1b", "playlist segment", "Continue through the end of Essence of Calculus", { extended: true }), r("calculus-3b1b", "video", "Chapter 1 · The Essence of Calculus", { url: "https://www.3blue1brown.com/lessons/essence-of-calculus/" }), r("calculus-3b1b", "video", "Chapter 2 · The paradox of the derivative", { url: "https://www.3blue1brown.com/lessons/derivatives/" }), r("calculus-3b1b", "video", "Chapter 5 · Visualizing the chain rule and product rule", { url: "https://www.3blue1brown.com/lessons/chain-rule-and-product-rule/" })],
      },
      {
        id: "linear-algebra-intuition", title: "Linear algebra intuition", description: "See matrices as transformations and build the intuition needed for array-based modeling.",
        outcomes: ["Describe a vector, a dot product and a matrix multiplication using a concrete example."],
        practice: "Transform three two-dimensional points with a 2×2 matrix. Compare the result with a sketch and check the array shapes.",
        completion: "Explain how the columns of a matrix determine the image of the basis vectors.",
        evidence: "notebook", workload: [125, 75], recommended: ["school-algebra"], topics: ["vectors", "matrices", "matrix-operations"], source: ["A:B9"],
        resources: [r("linear-3b1b", "playlist segment", "Start with vectors, linear combinations, transformations and matrix multiplication"), r("linear-3b1b", "playlist segment", "Continue through the end of Essence of Linear Algebra", { extended: true }), r("linear-3b1b", "video", "Chapter 1 · Vectors", { url: "https://www.3blue1brown.com/lessons/vectors/" }), r("linear-3b1b", "video", "Chapter 3 · Linear transformations and matrices", { url: "https://www.3blue1brown.com/lessons/linear-transformations/" }), r("linear-3b1b", "video", "Chapter 4 · Matrix multiplication as composition", { url: "https://www.3blue1brown.com/lessons/matrix-multiplication/" })],
      },
    ],
  },
  {
    id: "foundation-check", title: "Foundation readiness", stage: "foundation", units: [{
      id: "foundation-readiness", title: "Turn a formula into a Python program", description: "Use a small independent task to check your readiness to start Classical ML.",
      outcomes: ["Turn a mathematical specification into code and verify it against small hand-worked examples."],
      practice: "Read pairs of features and weights, compute a weighted sum, then evaluate a quadratic loss. Try moving one weight a little in each direction and explain which move improved the loss.",
      completion: "Write the solution independently, pass three hand-computed tests and explain the shapes and the sign of the derivative.",
      evidence: "code", workload: [15, 75], recommended: ["python-collections", "school-algebra", "calculus-intuition", "linear-algebra-intuition"], topics: ["python-functions", "vectors", "derivatives"], resources: [],
    }],
  },
] satisfies readonly ModuleDraft[];
