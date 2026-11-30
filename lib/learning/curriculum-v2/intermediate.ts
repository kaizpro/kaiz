import { resource as r, type ModuleDraft, type SourceRef } from "./model";

import { openStudy, pytorchBasics } from "./open-study";

const microgradSteps = [
  ["micrograd-graphs", "Build a scalar computation graph", "Implement a scalar value object that remembers operands for addition and multiplication. Draw the graph of a three-operation expression.", "Evaluate the expression and compare the graph against a hand-written trace.", ["calculus-intuition"], ["derivatives", "forward-propagation"]],
  ["micrograd-backprop", "Propagate gradients backward", "Implement reverse traversal. Use a shared operand twice and check that gradient contributions add.", "Match a finite-difference estimate for a graph with a reused value.", ["micrograd-graphs"], ["chain-rule", "backpropagation"]],
  ["micrograd-network", "Train a tiny network from scratch", "Build a neuron, a layer and a tiny multi-layer network. Track the loss before and after your first update.", "Train a small network and explain how parameters are reset and updated each step.", ["micrograd-backprop"], ["neural-networks", "gradient-descent"]],
] as const;

const weeks = [
  ["July Week 2", "1, 2.4, 3–5", "G6", "G7", "Matrix operations and a neuron", [[1, "Matrix-Vector Dot Product"], [24, "Single Neuron"]], "Check matrix and vector dimensions by hand, then implement the dot product and a neuron’s forward pass."],
  ["July Week 3", "6–10", "H5", "H6", "Regression and gradient updates", [[15, "Linear Regression Using Gradient Descent"], [25, "Single Neuron with Backpropagation"]], "Compare the first gradient step to a hand-computed update and inspect whether loss falls over several steps."],
  ["July Week 4", "11–15", "I5", "I6", "Backpropagation with arrays", [[883, "Implement a Linear Layer Forward Pass with Matrix Multiplication"], [898, "Backprop a Linear Layer by Hand"]], "Write down the shape of each intermediate result and compare your analytic gradients with a numerical gradient."],
  ["August Week 1", "16–19", "J5", "J6", "Train and check a model step", [[1219, "One Training Step"], [1076, "Backpropagation Gradients for a Dense Layer"]], "Run one training step on a fixed mini-batch. Record the initial loss, the gradient shape and a test that catches an incorrect reduction."],
] as const;

const olympiadTheory = [
  [openStudy("dls-public-1", "Review matrix multiplication in the DLS NumPy and linear algebra module", "https://github.com/DLSchool/deep-learning-school/tree/fall_2021_part1/02_Linear_Algebra_Numpy_and_Matplotlib"), pytorchBasics("buildmodel", "Trace a linear layer and activation")],
  [openStudy("google-mlcc", "Study regression loss and a gradient update", "https://developers.google.com/machine-learning/crash-course/linear-regression"), openStudy("kaiz-gradients", "Work through an example gradient update")],
  [pytorchBasics("autogradqs", "Read how autograd propagates gradients"), pytorchBasics("buildmodel", "Review linear layers and feature dimensions")],
  [pytorchBasics("optimization", "Trace loss, gradient reset and parameter updates"), pytorchBasics("autogradqs", "Check a gradient on a small tensor")],
];

export const intermediate = [
  {
    id: "micrograd", title: "July Week 2 · Micrograd", stage: "intermediate",
    units: microgradSteps.map(([id, title, practice, completion, recommended, topics], index) => ({
      id, title, description: "Follow Andrej Karpathy’s Micrograd walkthrough. Return to the relevant portion of the single assigned video as needed.",
      outcomes: [completion], practice, completion, evidence: "code", workload: [50, 100], required: index ? recommended : [],
      recommended: index ? [] : recommended, topics, source: ["B:G5"],
      resources: [
        r("micrograd-video", "video", index === 0 ? "Computational graph and scalar operations" : index === 1 ? "Chain rule and backpropagation" : "Neurons, layers and training", { url: "https://www.youtube.com/watch?v=VMj-3S1tku0" }),
        r("micrograd-code", "reading", "Reference implementation and walkthrough links", { role: "supplementary" }),
      ],
    })),
  },
  {
    id: "olympiad-weeks", title: "Central University and Deep-ML · four weeks", stage: "intermediate",
    units: weeks.map(([week, scope, courseCell, practiceCell, title, problems, practice], index) => ({
      id: `olympiad-week-${index + 1}`, title, description: `${week} in the Summer Plan. The Central University lesson numbers are preserved. Use the KAIZ alternatives if you cannot access that version.`,
      outcomes: ["Implement the assigned methods and explain how you checked their behavior."],
      practice, completion: "Solve the two Deep-ML problems or implement the same tasks locally. Verify a boundary case and show your expected result before running the code.",
      evidence: "code", workload: [90, 160], recommended: [index ? `olympiad-week-${index}` : "micrograd-graphs"], source: [`B:${courseCell}`, `B:${practiceCell}`] as SourceRef[],
      topics: [index === 0 ? "matrix-operations" : index === 1 ? "regression" : "backpropagation"],
      resources: [
        r("central-university", "course section", `${week} · lessons ${scope} · historical numbering unresolved`),
        ...olympiadTheory[index],
        ...problems.map(([problem, name]) => r("deep-ml", "exercise", name, { url: `https://www.deep-ml.com/problems/${problem}` })),
      ],
    })),
  },
  {
    id: "pytorch", title: "PyTorch and reproducible training", stage: "intermediate",
    units: [
      {
        id: "pytorch-tensors", title: "Tensors, autograd and data loaders", description: "Port a small NumPy calculation to PyTorch and use autograd to check its derivatives.",
        outcomes: ["Track tensor shapes and dtypes, compute gradients and prepare reproducible mini-batches."],
        practice: "Check a two-feature regression gradient numerically. Wrap the examples in a Dataset and inspect a batch from DataLoader.",
        completion: "Explain why a gradient was missing, how to reset it and where batch dimensions come from.",
        evidence: "notebook", workload: [100, 140], recommended: ["numpy-arrays", "micrograd-backprop"], topics: ["pytorch", "backpropagation"], source: ["B:K5"],
        resources: [r("pytorch-official", "course section", "Tensors, Datasets & DataLoaders, and Autograd"), pytorchBasics("tensorqs", "Try tensor operations and inspect dtype and shape"), pytorchBasics("data", "Build a Dataset and DataLoader"), pytorchBasics("autogradqs", "Compare autograd and numerical derivatives"), r("pytorch-paid", "full course", "Original Summer Plan assignment · paid", { role: "supplementary", extended: true })],
      },
      {
        id: "pytorch-training", title: "Train, validate and reload a model", description: "Build a reproducible training loop with a distinct evaluation path.",
        outcomes: ["Define a model, choose a loss and optimizer and save and reload its weights."],
        practice: "Train a small classifier and save a checkpoint. Reload it, verify the same predictions and diagnose one shape or dtype error.",
        completion: "Log train and validation loss separately and explain when to use model.eval() and torch.no_grad().",
        evidence: "notebook", workload: [100, 180], required: ["pytorch-tensors"], topics: ["pytorch", "neural-networks", "model-evaluation"], source: ["B:K5"],
        resources: [r("pytorch-official", "course section", "Build Model, Optimization and Save & Load Model"), pytorchBasics("buildmodel", "Define a small model"), pytorchBasics("optimization", "Run training and evaluation loops"), pytorchBasics("saveloadrun", "Save and reload model weights"), r("pytorch-paid", "full course", "Original Stepik course · four sections", { role: "supplementary", extended: true })],
      },
    ],
  },
  {
    id: "olympiad-readiness", title: "Olympiad readiness", stage: "intermediate",
    units: [
      {
        id: "competition-experiments", title: "Run an experiment you can reproduce", description: "Use KAIZ’s competition material to practice the split and experiment decisions that the source courses leave to the learner.",
        outcomes: ["Detect leakage, justify a metric and split, and track a small hyperparameter comparison."],
        practice: "Pick a task from the archive. Freeze a split and seed, build a baseline, then run two changes independently. Keep a compact experiment log and record one error pattern.",
        completion: "Provide a rerunnable notebook and explain why the reported score is comparable across runs.",
        evidence: "notebook", workload: [60, 180], required: ["classical-readiness"], recommended: ["pytorch-training", "probability-statistics"], topics: ["kaggle-workflows", "data-leakage", "validation-strategies", "experiment-tracking", "hyperparameter-tuning"],
        resources: [r("kaiz-validation", "reading", "Validation strategies"), r("kaiz-experiments", "reading", "Experiment tracking"), r("kaiz-tuning", "reading", "Hyperparameter tuning"), r("kaiz-kaggle", "reading", "Kaggle workflows"), r("kaiz-archive", "project", "KAIZ problem archive")],
      },
      {
        id: "classical-breadth", title: "Select a clustering or compression method", description: "The IOAI 2027 syllabus includes unsupervised methods beyond the main Kaggle assignments.",
        outcomes: ["Explain what PCA preserves and distinguish feature compression from clustering."],
        practice: "Compare K-Means and DBSCAN on a toy dataset with irregular shapes. Plot a PCA projection and describe one limitation.",
        completion: "Choose a method for a new dataset and state how its assumptions might fail.",
        evidence: "notebook", workload: [85, 120], recommended: ["kaggle-features"], topics: ["unsupervised-learning", "svd"], extended: true,
        resources: [r("kaiz-sklearn", "reading", "Clustering", { url: "https://scikit-learn.org/stable/modules/clustering.html" }), r("kaiz-sklearn", "reading", "Decomposing signals in components", { url: "https://scikit-learn.org/stable/modules/decomposition.html" }), r("ioai-syllabus", "reading", "IOAI 2027 syllabus", { role: "supplementary" })],
      },
    ],
  },
] satisfies readonly ModuleDraft[];
