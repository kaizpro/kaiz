import { openStudy, sklearn } from "./open-study";
import { resource as r, type ModuleDraft, type SourceRef, type UnitDraft } from "./model";

function kaggle(
  id: string, title: string, course: string, articles: readonly [string, string][], source: SourceRef[],
  prerequisite: string, topics: string[], task: string, outcome: string, workload: [number, number], extended = false,
): UnitDraft {
  const open = {
    "kaggle-first-model": [sklearn("modules/tree", "Study decision trees and try the regression example"), openStudy("kaiz-bike", "Use the public bike-demand data and baseline instructions")],
    "kaggle-model-comparison": [sklearn("modules/ensemble", "Study random forests and compare a forest with a tree"), openStudy("kaiz-bike", "Reuse the bike-demand validation data")],
    "kaggle-ml-pipelines": [sklearn("auto_examples/compose/plot_column_transformer_mixed_types", "Walk through imputation, encoding and a mixed-type pipeline")],
    "kaggle-ml-validation": [sklearn("modules/cross_validation", "Study cross-validation and the score examples"), sklearn("common_pitfalls", "Check data leakage and test a pipeline safely")],
  }[id] ?? [];
  return {
    id, title, description: extended ? "Study the listed Kaggle tutorials and complete the matching exercise notebooks." : "Follow the Kaggle tutorials or use the open examples and complete the practice check.",
    outcomes: [outcome], practice: task, completion: extended
      ? "Finish the listed course exercises and rerun the notebook from a fresh session."
      : "Complete the practice check and rerun the notebook from a fresh session.",
    evidence: "publisher exercises", workload, extended, required: [prerequisite], topics, source,
    resources: [
      r(course, "full course", "Original assignment · complete the full course", { extended: true }),
      ...open,
      ...articles.map(([slug, title]) => r(course, "course section", title, { url: `https://www.kaggle.com/learn/${course.replace("kaggle-", "")}/${slug}` })),
    ],
  };
}

const mlCrashCourse = (page: string, scope: string) => openStudy("google-mlcc", scope, `https://developers.google.com/machine-learning/crash-course/${page}`);
const pandasGuide = openStudy("pandas-guide", "Open pandas lessons on reading, summarizing and joining tables");

const intro = "kaggle-intro-to-machine-learning", intermediate = "kaggle-intermediate-machine-learning", viz = "kaggle-data-visualization", feature = "kaggle-feature-engineering", time = "kaggle-time-series";
const introSource = ["A:D3", "B:F6"] as const, intermediateSource = ["A:E3", "B:F7"] as const;
export const beginner = [
  {
    id: "data-tools", title: "NumPy and Pandas", stage: "beginner", units: [
      {
        id: "numpy-arrays", title: "Think in NumPy arrays", description: "Learn shapes, axes, slicing, broadcasting and vectorized operations. Use either original explanation or the NumPy documentation.",
        outcomes: ["Predict array shapes and replace a Python loop with an array expression."],
        practice: "Work through exercises 1–30 in NumPy 100. Write and test an expression to center each feature column independently.",
        completion: "Explain how the mean changes with the axis argument and check the shape of each intermediate array.",
        evidence: "notebook", workload: [110, 150], recommended: ["kaggle-python", "linear-algebra-intuition"], topics: ["numpy", "matrices"], source: ["A:D12", "B:D5", "B:D6", "B:D7"],
        resources: [r("numpy-keith", "video", "Arrays, indexing, dimensions and operations"), r("numpy-ru", "playlist segment", "Russian-language explanation from the Summer Plan", { role: "supplementary" }), r("numpy-100", "problem set", "Exercises 1–30"), openStudy("numpy-guide", "Read array shapes, indexing and broadcasting")],
      },
      {
        id: "numpy-practice", title: "Work through NumPy 100", description: "Complete the original exercise set in batches. The publisher labels difficulty per exercise.",
        outcomes: ["Use broadcasting, indexing and aggregation correctly on unfamiliar arrays."],
        practice: "Work in batches of 10–15. Try each exercise before opening hints. Flag any answer whose shape you could not predict.",
        completion: "Work through the remaining numbered exercises and revisit three mistakes without the answer key.",
        evidence: "notebook", workload: [45, 360], required: ["numpy-arrays"], source: ["B:D6", "B:D7"], topics: ["numpy"], extended: true,
        resources: [r("numpy-100", "problem set", "Exercises 31–100 · remaining original assignment")],
      },
      {
        id: "pandas-course", title: "Inspect and reshape a DataFrame", description: "Use Kaggle Pandas as the main practice sequence. Use the pandas tutorials if Kaggle is unavailable.",
        outcomes: ["Select, group, aggregate and join data while checking missing values, types and row counts."],
        practice: "Complete the Kaggle notebooks or use the pandas tutorial data. Read a CSV, filter rows, summarize by group and join two tables. Predict the row count for the join, then check it.",
        completion: "Produce a grouped summary and explain any unexpected rows after the join. The original assignment is all six Kaggle exercises.",
        evidence: "publisher exercises", workload: [150, 240], recommended: ["numpy-arrays", "kaggle-python"], source: ["A:D12", "A:D13", "B:E5", "B:E6"], topics: ["pandas", "data-processing"],
        resources: [r("kaggle-pandas", "full course", "Creating, Reading and Writing · Indexing, Selecting & Assigning · Summary Functions and Maps · Grouping and Sorting · Data Types and Missing Values · Renaming and Combining"), r("pandas-keith", "video", "English explanation", { role: "supplementary" }), r("pandas-ru", "playlist segment", "Russian-language explanation from the Summer Plan", { role: "supplementary" }), pandasGuide],
      },
      {
        id: "pandas-easy-medium", title: "Solve Easy and Medium Pandas problems", description: "Apply Pandas to short tasks with hidden tests.",
        outcomes: ["Translate a statement into a filter, merge or groupby operation with the specified output schema."],
        practice: "Begin with one problem for each of filtering, grouping and merging. Continue through the Easy and Medium sections for the original assignment.",
        completion: "Solve one Easy and one Medium task independently, or test local filter and aggregation-plus-join solutions against hand-written tables with empty groups and duplicates.",
        evidence: "code", workload: [25, 160], required: ["pandas-course"], source: ["A:E12"], topics: ["pandas"],
        resources: [r("leetcode-pandas", "problem set", "Easy and Medium · full original assignment", { extended: true }), r("leetcode-pandas", "problem set", "Readiness · one Easy and one Medium task"), pandasGuide],
      },
      {
        id: "pandas-hard", title: "Solve Hard Pandas problems", description: "Extend your DataFrame skills with multi-step problems that combine joins and aggregations.",
        outcomes: ["Check the result of a multi-step transformation against a hand-worked table."],
        practice: "Solve the Hard problems in the original set. Write small fixtures for repeated keys and tied rankings before submitting.",
        completion: "Work through the Hard set and document what caused at least one incorrect first submission.",
        evidence: "code", workload: [30, 240], required: ["pandas-easy-medium"], source: ["A:F12"], topics: ["pandas"], extended: true,
        resources: [r("leetcode-pandas", "problem set", "Hard · full original assignment")],
      },
    ],
  },
  {
    id: "supervised-ml", title: "Supervised learning and first models", stage: "beginner", units: [
      ...[
        ["ml-theory-first", "Supervised learning theory · videos 1–20", "Videos 1–20", "Derive a squared-error loss for a tiny table and trace one parameter update.", "Explain the relationship between prediction, loss and gradient descent.", []],
        ["ml-theory-40", "Supervised learning theory · through video 40", "Videos 21–40", "Fit a small logistic model and explain how the decision threshold changes errors.", "Explain classification thresholds and overfitting using an example. The Summer Plan assigns the first 40 videos.", ["ml-theory-first"]],
        ["ml-theory-full", "Finish the original Andrew Ng playlist", "After video 40, continue to the end", "Summarize the remaining material and connect it to an error in your starter notebook.", "Finish the exact original playlist for Prep for IOAI Gold.", ["ml-theory-40"]],
      ].map(([id, title, scope, practice, completion, required]) => ({
        id: id as string, title: title as string, description: id === "ml-theory-full" ? "Finish the assigned DeepLearning.AI playlist to complete the original study plan." : "Study the assigned DeepLearning.AI span or the open modules covering this unit’s outcomes.",
        outcomes: [completion as string], practice: practice as string, completion: completion as string, evidence: "explanation" as const,
        workload: [110, 75] as const, required: required as string[], recommended: ["numpy-arrays"], topics: ["supervised-learning", "regression", "classification"],
        source: id === "ml-theory-full" ? ["A:C3"] as const : ["A:C3", "B:F5"] as const,
        resources: [r("andrew-ng", "playlist segment", scope as string),
          ...(id === "ml-theory-first" ? [mlCrashCourse("linear-regression", "Study the linear regression model, loss and gradient descent")] :
            id === "ml-theory-40" ? [mlCrashCourse("logistic-regression", "Study logistic regression"), mlCrashCourse("classification", "Practice choosing thresholds and interpreting metrics"), mlCrashCourse("overfitting", "Read about generalization and overfitting")] : []),
        ], extended: id === "ml-theory-full",
      })),
      kaggle("kaggle-first-model", "Train and check a first model", intro, [
        ["how-models-work", "How Models Work"], ["basic-data-exploration", "Basic Data Exploration"], ["your-first-machine-learning-model", "Your First Machine Learning Model"], ["model-validation", "Model Validation"],
      ], [...introSource], "pandas-course", ["building-baselines", "model-evaluation"], "Fit a decision tree and report validation MAE alongside a constant baseline.", "Explain why training error cannot estimate performance on new rows.", [90, 150]),
      kaggle("kaggle-model-comparison", "Compare models on one split", intro, [
        ["underfitting-and-overfitting", "Underfitting and Overfitting"], ["random-forests", "Random Forests"], ["machine-learning-competitions", "Machine Learning Competitions"],
      ], [...introSource], "kaggle-first-model", ["model-evaluation", "ensemble-methods"], "Compare a shallow tree with a random forest using the same split and metric. Use the competition notebook or the public bike-demand data.", "Compare models without changing the evaluation split.", [80, 150]),
    ],
  },
  {
    id: "competition-data", title: "Data preparation and stronger baselines", stage: "beginner", units: [
      kaggle("kaggle-ml-pipelines", "Prepare data with pipelines", intermediate, [
        ["introduction", "Introduction"], ["missing-values", "Missing Values"], ["categorical-variables", "Categorical Variables"], ["pipelines", "Pipelines"],
      ], [...intermediateSource], "kaggle-model-comparison", ["data-cleaning", "data-processing", "data-leakage"], "Use a pipeline to impute missing values and encode categories. Fit it on training data, then handle an unseen category in validation.", "Keep transformations inside the training pipeline.", [120, 160]),
      kaggle("kaggle-ml-validation", "Cross-validate and check leakage", intermediate, [
        ["cross-validation", "Cross-Validation"], ["xgboost", "XGBoost"], ["data-leakage", "Data Leakage"],
      ], [...intermediateSource], "kaggle-ml-pipelines", ["cross-validation", "data-leakage", "ensemble-methods"], "Compare fold scores and identify a feature that could expose the answer. Repeat after removing it.", "Explain why preprocessing and leakage checks belong inside evaluation.", [100, 180]),
      {
        id: "kaggle-visualize", title: "Explore data with charts", description: "Use Kaggle Data Visualization or seaborn’s public tutorials to answer a specific data question.",
        outcomes: ["Choose a plot for distribution, comparison, trends or relationships and describe what it reveals."],
        practice: "Use a distribution plot, a grouped comparison and a scatterplot to identify skew, a subgroup and a possible outlier in the same dataset.",
        completion: "Annotate three charts with an evidence-backed observation. The original assignment is the full Kaggle course.",
        evidence: "notebook", workload: [120, 170], recommended: ["pandas-course"], source: ["A:F3"], topics: ["data-visualization", "exploratory-analysis"],
        resources: [r(viz, "full course", "All tutorials, exercises and final project"), openStudy("seaborn-guide", "Study distribution, categorical and relational plots")],
      },
      {
        id: "kaggle-features", title: "Design and test features", description: "Use Kaggle Feature Engineering or the open transformation tutorials and judge each feature on held-out data.",
        outcomes: ["Build features and measure whether they help using comparable validation runs."],
        practice: "Add day of week to the bike-demand data or derive one feature in your own dataset. Compare it with an unchanged baseline on the same folds, then repeat with another feature.",
        completion: "Record two feature comparisons and the scores that support each conclusion. The original assignment is the full Kaggle course.",
        evidence: "notebook", workload: [135, 200], recommended: ["kaggle-ml-pipelines"], source: ["A:F4"], topics: ["feature-engineering"],
        resources: [r(feature, "full course", "All tutorials and exercises · mutual information, feature creation, clustering, PCA and target encoding"), pandasGuide, sklearn("modules/compose", "Read about keeping feature transformations inside evaluation"), openStudy("kaiz-bike", "Use the public bike-demand dataset")],
      },
    ],
  },
  {
    id: "applied-ml", title: "Readiness and forecasting", stage: "beginner", units: [
      {
        id: "classical-readiness", title: "Deliver a reproducible baseline notebook", description: "Use KAIZ’s bike-demand task to make independent decisions about splitting, metrics and modeling.",
        outcomes: ["Build, validate and compare models on one dataset, then explain errors and reproduce the results."],
        practice: "Inspect the data. Use a chronological split and justify a metric. Compare a simple baseline with a tree model and inspect where it fails.",
        completion: "Rerun from a clean session and include the metric, split boundary, model scores and one error analysis in your notebook.",
        evidence: "notebook", workload: [25, 180], required: ["kaggle-model-comparison"], recommended: ["kaggle-ml-validation", "kaggle-visualize"], topics: ["building-baselines", "validation-strategies", "model-evaluation"],
        resources: [r("kaiz-bike", "project", "Bike-demand baseline task")],
      },
      kaggle("forecast-regression", "Model trends and seasonality", time, [
        ["linear-regression-with-time-series", "Linear Regression With Time Series"], ["trend", "Trend"], ["seasonality", "Seasonality"],
      ], ["A:G3"], "kaggle-first-model", ["time-series", "regression"], "Build a trend-and-seasonality baseline, using future rows only for evaluation.", "Explain when calendar features improve a forecast.", [110, 180], true),
      kaggle("forecast-completion", "Forecast with lags and hybrid models", time, [
        ["time-series-as-features", "Time Series as Features"], ["hybrid-models", "Hybrid Models"], ["forecasting-with-machine-learning", "Forecasting With Machine Learning"],
      ], ["A:G3"], "forecast-regression", ["time-series", "data-leakage"], "Check how lag features are available at prediction time and finish the remaining publisher exercises.", "Finish the original full Time Series course with a valid future holdout.", [130, 190], true),
      {
        id: "ysda-classical-review", title: "Explore YSDA after classical ML", description: "The historical plan names YSDA at this point without a link or lesson range. Use this KAIZ selection to deepen model comparison.",
        outcomes: ["Compare clustering and supervised prediction and explain what labels each exercise requires."],
        practice: "Use the original KAIZ explanation and try a clustering example before progressing to specialization.",
        completion: "Compare two groupings qualitatively and state when a supervised metric cannot evaluate them.",
        evidence: "notebook", workload: [45, 90], recommended: ["kaggle-ml-validation"], source: ["A:H3"], topics: ["unsupervised-learning"], extended: true,
        resources: [r("kaiz-unsupervised", "reading", "KAIZ supplement · unsupervised learning")],
      },
    ],
  },
] satisfies readonly ModuleDraft[];
