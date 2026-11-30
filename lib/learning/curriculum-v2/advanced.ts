import { resource as r, type AssignedResource, type ModuleDraft, type UnitDraft } from "./model";
import { dlsArchive, openStudy, pytorchBasics } from "./open-study";
import syllabuses from "../../../content/learning/curriculum-v2/dls-sections.json";

type Semester = keyof typeof syllabuses;
type Theme = {
  id: string;
  title: string;
  sections: readonly number[];
  practice: string;
  check: string;
  topics: readonly string[];
  open: readonly AssignedResource[];
  required?: readonly string[];
  recommended?: readonly string[];
  extended?: boolean;
  project?: boolean;
};
function dls(semester: Semester, themes: readonly Theme[]): UnitDraft[] {
  const first = semester === "semester1", key = first ? "dls-1" : "dls-2";
  return themes.map(theme => {
    const sections = syllabuses[semester].filter(section => theme.sections.includes(section.position));
    return {
      id: theme.id, title: theme.title, description: `Deep Learning School · Semester ${first ? 1 : 2}, Spring 2026. Follow the open study links or use the original lectures, seminars and homework if you have access.`,
      outcomes: [theme.check], practice: theme.practice,
      completion: theme.project ? theme.check : `Use one study route, complete the practice, and demonstrate that you can ${theme.check.charAt(0).toLowerCase() + theme.check.slice(1)}`,
      evidence: "notebook", workload: [sections.length > 1 ? 150 : 100, theme.project ? 300 : 180], extended: theme.extended,
      required: theme.required, recommended: theme.recommended,
      source: first ? ["B:O8", "B:P8", "B:Q8", "B:L5", "B:N5"] : ["B:T8", "B:U8", "B:V8", "B:N5"], topics: theme.topics,
      resources: [
        ...sections.flatMap(section => {
          const sectionKind = section.title.includes("Домашнее задание") ? "assignment" : section.title.includes("проект") ? "project" : "course section";
          return [
            r(key, sectionKind, `${section.position} · ${section.title.trim()}`, { url: section.url }),
            ...section.lessons.map(lesson => r(
              key, lesson.title.includes("Семинар") ? "exercise" :
                lesson.title.includes("Домашнее задание") ? "assignment" :
                sectionKind === "project" ? "project" : lesson.title.includes("Лекция") ? "video" : sectionKind,
              lesson.title.trim(), { url: lesson.url, extended: /дополнител|опционал/i.test(lesson.title) || undefined },
            )),
          ];
        }),
        ...theme.open,
      ],
    };
  });
}

const first = dls("semester1", [
  { id: "dls-ml-review", title: "Machine learning and linear models", sections: [1, 2, 3, 4, 5, 6], practice: "Finish the introductory ML and linear-model homework. If you use the public alternative, compare a linear model with a constant baseline on the same split.", check: "Explain which optimization and regularization choices affect a linear model.", topics: ["regression", "ml-fundamentals"], open: [dlsArchive(1, "05_ML_basics", "ML lecture and introductory seminar"), dlsArchive(1, "06_Linear_models", "Linear-model lecture and regularization notebook")], extended: true },
  { id: "dls-model-selection", title: "Ensembles and competition model selection", sections: [7, 8], practice: "Use the publisher competition homework when accessible. Otherwise use the KAIZ task, compare two models and record where the validation score changes.", check: "Justify a model choice from the same validation data and metric.", topics: ["ensemble-methods", "model-evaluation"], recommended: ["kaggle-ml-validation"], open: [dlsArchive(1, "07_Ensemble_methods_model_selection", "Trees, ensembles and model selection · lecture and notebook"), openStudy("kaiz-bike", "Apply model selection to bike demand", undefined, "project")], extended: true },
  { id: "dls-neural-networks", title: "Neural networks with PyTorch", sections: [9], practice: "Run a small classifier in PyTorch, then inspect the gradient of a chosen parameter and explain a training mistake you fixed.", check: "Trace a feedforward network through loss, backpropagation and one weight update.", topics: ["neural-networks", "pytorch"], required: ["pytorch-training"], open: [pytorchBasics("buildmodel", "Read the neural network model walkthrough"), pytorchBasics("autogradqs", "Trace gradients in the autograd tutorial")] },
  { id: "dls-cnn", title: "Convolutional and fully connected networks", sections: [10, 11], practice: "Compare a small CNN with a fully connected baseline. Print layer shapes and compare errors under identical training conditions.", check: "Explain how stride, padding and kernel size change a feature map.", topics: ["convolutional-networks", "image-classification"], required: ["dls-neural-networks"], open: [openStudy("stanford-cv", "Read CS231n notes on convolution, stride, padding and pooling", "https://cs231n.github.io/convolutional-networks/"), dlsArchive(1, "08_homework_Fully_Connected_and_Convolutional_Neural_Networks", "DLS dense and convolutional network notebook", "assignment")] },
  { id: "dls-training", title: "Train networks reliably", sections: [12], practice: "Compare a run with and without one regularization change. Keep the same split and inspect both loss curves.", check: "Diagnose underfitting or overfitting from comparable runs.", topics: ["training-regularization", "experiment-tracking"], required: ["dls-neural-networks"], open: [openStudy("stanford-cv", "Read CS231n notes on learning curves, model evaluation and regularization", "https://cs231n.github.io/neural-networks-3/"), pytorchBasics("optimization", "Use the PyTorch optimization loop for the comparison")] },
  { id: "dls-cnn-finetuning", title: "CNN architectures and fine-tuning", sections: [13, 14], practice: "Run the classification homework or the open transfer-learning tutorial. Compare a frozen backbone with a fine-tuned model.", check: "Explain what you froze and identify one class whose errors changed.", topics: ["image-classification", "convolutional-networks"], required: ["dls-cnn"], recommended: ["dls-training"], open: [openStudy("torch-vision", "Run the transfer-learning tutorial and compare feature extraction and fine-tuning")] },
  { id: "dls-segmentation", title: "Semantic segmentation", sections: [15, 16], practice: "Overlay predicted masks on three validation images and compare a per-image overlap score with your visual inspection.", check: "Explain why pixel accuracy can mislead on images with small foreground objects.", topics: ["image-segmentation"], required: ["dls-cnn"], open: [dlsArchive(1, "10_Semantic_segmentation", "DLS lecture on semantic segmentation and evaluation"), dlsArchive(1, "10_homework_basic_Semantic_segmentation", "DLS basic segmentation notebook", "assignment")] },
  { id: "dls-explainability", title: "Explainable AI for vision models", sections: [17], practice: "Compare one model explanation with a deliberately altered image and check which regions change.", check: "Identify a case where a visualization fails to establish what the model uses.", topics: ["image-classification", "model-evaluation"], required: ["dls-cnn"], open: [openStudy("stanford-cv", "Try the network visualization section of CS231n Assignment 2", "https://cs231n.stanford.edu/assignments.html", "assignment")], extended: true },
  { id: "dls-detection", title: "Object detection", sections: [18, 19], practice: "Draw predicted and target boxes; inspect one false positive and one false negative using an overlap threshold.", check: "Explain how a confidence threshold changes precision and recall.", topics: ["object-detection", "model-evaluation"], required: ["dls-cnn"], open: [openStudy("torch-detection", "Study the detection dataset, model and evaluation walkthrough")] },
  { id: "dls-autoencoders", title: "Generative models and autoencoders", sections: [20, 21], practice: "Train an autoencoder and compare reconstruction errors for two bottleneck sizes. Include examples of fine details that fail to reconstruct.", check: "Explain how compression changes a reconstruction and show evidence from held-out data.", topics: ["neural-networks", "convolutional-networks"], required: ["dls-neural-networks"], open: [dlsArchive(1, "12_Autoencoders", "DLS autoencoder explanation and seminar"), dlsArchive(1, "12_homework_Autoencoders", "DLS reconstruction notebook", "assignment")], extended: true },
  { id: "dls-gans", title: "Generative adversarial networks", sections: [22, 23], practice: "Inspect generated examples through training. Keep a fixed noise batch and look for repetition or collapsed outputs.", check: "Describe the two objectives and explain one sign that the training is unstable.", topics: ["neural-networks", "training-regularization"], required: ["dls-cnn"], open: [openStudy("torch-dcgan", "Read the GAN objectives and run the PyTorch DCGAN example")], extended: true },
  { id: "dls-image-project", title: "Semester 1 final project", sections: [24, 25], practice: "Follow the publisher project instructions if available. For the open route, pick one vision task and report a baseline, a held-out score and several annotated failures.", check: "Deliver a reproducible vision notebook with a documented dataset split and readable error analysis.", topics: ["experiment-tracking", "image-classification"], required: ["dls-cnn-finetuning"], recommended: ["dls-training", "dls-segmentation", "dls-detection"], open: [openStudy("stanford-cv", "Read the CS231n project guide for experimental design and reporting", "https://cs231n.stanford.edu/project.html"), openStudy("kaiz-experiments", "Use KAIZ’s experiment log and comparison guidance")], project: true },
]);

const second = dls("semester2", [
  { id: "dls-embeddings", title: "Text processing and word embeddings", sections: [1, 2, 3], practice: "Rank a small set of documents using embeddings and a simple lexical baseline. Inspect one query whose rankings differ.", check: "Produce a ranked list and explain what similarity measures in your embedding space.", topics: ["text-processing", "embeddings"], required: ["numpy-arrays"], open: [dlsArchive(2, "week_01_intro_to_nlp_embeddings", "DLS embeddings lecture, practice and homework")] },
  { id: "dls-rnn", title: "Recurrent models for text classification", sections: [4, 5], practice: "Compare an RNN classifier with a bag-of-words baseline. Test what happens when input word order changes.", check: "Explain why padding and sequence length affect the result.", topics: ["text-processing", "neural-networks"], required: ["dls-embeddings", "pytorch-training"], open: [dlsArchive(2, "week_02_RNN", "DLS recurrent models lecture and classification practice")] },
  { id: "dls-language-models", title: "Language modeling", sections: [6, 7], practice: "Prepare input and target sequences for next-token prediction. Compare a unigram baseline with a small learned model.", check: "Explain why a token-level loss and the quality of generated text can disagree.", topics: ["llm-fundamentals", "text-processing"], required: ["dls-embeddings", "pytorch-training"], recommended: ["dls-rnn"], open: [dlsArchive(2, "week_03_language_modeling", "DLS language-modeling lecture, practice and homework")] },
  { id: "dls-attention-translation", title: "Machine translation and attention", sections: [8], practice: "Trace a short source and target sequence, visualize attention and compare one failure on a longer example.", check: "Explain what queries and keys represent in encoder–decoder attention.", topics: ["attention", "text-processing"], required: ["dls-rnn"], open: [openStudy("voita-nlp", "Read Seq2seq and Attention and work through the examples", "https://lena-voita.github.io/nlp_course/seq2seq_and_attention.html"), dlsArchive(2, "week_04_translation_attention_mechanism", "DLS translation and attention practice", "exercise")] },
  { id: "dls-transformer", title: "The Transformer architecture", sections: [9], practice: "Implement scaled dot-product attention on a few tokens and test the output with and without a causal mask.", check: "Trace the shapes of queries, keys and values and explain why masks are needed.", topics: ["transformers", "attention"], required: ["dls-attention-translation"], open: [dlsArchive(2, "week_05_transformer", "DLS Transformer lecture and attention implementation practice")] },
  { id: "dls-nlp-finetuning", title: "Pretraining and fine-tuning language models", sections: [10, 11], practice: "Compare a pretrained model and a fine-tuned model on a fixed evaluation slice. Inspect one qualitative error and keep the model and tokenizer versions.", check: "Explain which weights are trained and what objective the adaptation optimizes.", topics: ["transformers", "llm-fundamentals"], required: ["dls-transformer"], open: [dlsArchive(2, "week_06_transfer_learning", "DLS transfer-learning lecture, practice and homework")] },
  { id: "dls-gpt-rag", title: "GPT, zero-shot learning and retrieval", sections: [12, 13, 14], practice: "Retrieve passages for a small set of labeled queries. Evaluate retrieval separately from the final answer and log an unsupported answer.", check: "Identify whether a retrieval or generation mistake caused a given failure.", topics: ["llm-fundamentals", "embeddings"], required: ["dls-transformer"], recommended: ["dls-language-models"], open: [dlsArchive(2, "week_07_gpt_models", "DLS lecture on GPT models"), dlsArchive(2, "week_08_chatgpt_instruction_tuning_RAG", "DLS instruction tuning, retrieval and practice")] },
  { id: "dls-nlp-evaluation", title: "Interpret transformers and evaluate text detectors", sections: [15, 16, 17], practice: "Inspect an attention pattern, then evaluate a text detector on a held-out domain and check its false positives.", check: "Explain one limitation of the interpretation and one dataset shift that affects evaluation.", topics: ["transformers", "model-evaluation"], required: ["dls-transformer"], recommended: ["dls-nlp-finetuning"], open: [dlsArchive(2, "week_09_interpretibiblity", "DLS interpretability lecture and practice"), dlsArchive(2, "week_10_generated_text_detection", "DLS text detection lecture, practice and homework")] },
  { id: "dls-nlp-extensions", title: "Cloud materials and language-model agents", sections: [18, 19], practice: "Pick one extra topic. Run a small local retrieval example or sketch the inputs and outputs of a text tool-call workflow.", check: "Explain the assumptions and resources behind the chosen technique.", topics: ["llm-fundamentals"], required: ["dls-transformer"], open: [dlsArchive(2, "week_08_chatgpt_instruction_tuning_RAG", "DLS retrieval materials for the local exercise")], extended: true },
  { id: "dls-nlp-project", title: "Semester 2 final project", sections: [20, 21], practice: "Use the DLS project when accessible. For the open route, build a text model or retrieval system with a baseline, a held-out evaluation and qualitative error categories.", check: "Deliver a rerunnable NLP notebook with a data split, documented evaluation and example failures.", topics: ["experiment-tracking", "text-processing"], required: ["dls-nlp-finetuning"], recommended: ["dls-nlp-evaluation", "dls-gpt-rag"], open: [openStudy("stanford-nlp", "Read the CS224N project guide for baselines, metrics and reporting", "https://web.stanford.edu/class/cs224n/#project"), openStudy("kaiz-experiments", "Use KAIZ’s reproducibility and experiment-log guidance")], project: true },
]);

export const advanced = [
  { id: "dls-one-foundations", title: "DLS Semester 1 · neural networks", stage: "advanced", track: "computer-vision", units: first.slice(0, 5) },
  { id: "dls-one-vision", title: "DLS Semester 1 · computer vision", stage: "advanced", track: "computer-vision", units: first.slice(5, 9) },
  { id: "dls-one-generative", title: "DLS Semester 1 · generative models and project", stage: "advanced", track: "computer-vision", units: first.slice(9) },
  {
    id: "vision-practice", title: "Computer Vision · supplementary study", stage: "advanced", track: "computer-vision", units: [{
      id: "cv-external-practice", title: "Practice with Stanford and YSDA", description: "Choose a second explanation or a practical assignment after the corresponding DLS topic.",
      outcomes: ["Apply an image-modeling concept to a different dataset and inspect the result."],
      practice: "Read the Stanford topic notes, then select one Stanford or YSDA assignment. Record the task, split and three failure examples. CV-GML remains part of the original source list.",
      completion: "Complete an open assignment and explain the model and error pattern in your own words.",
      evidence: "notebook", workload: [100, 270], recommended: ["dls-cnn"], source: ["B:O9", "B:P9", "B:Q9", "B:O10", "B:P10", "B:Q10", "B:O11", "B:P11", "B:Q11"], topics: ["image-classification", "object-detection"], extended: true,
      resources: [
        r("stanford-cv", "course section", "CS231n Spring 2026 · lectures and schedule", { url: "https://cs231n.stanford.edu/schedule.html", role: "supplementary" }),
        r("stanford-cv", "assignment", "CS231n · three published assignment handouts", { url: "https://cs231n.stanford.edu/assignments.html" }),
        r("cv-gml", "playlist segment", "CV-GML · original theory resource", { role: "supplementary" }),
        openStudy("stanford-cv", "Open theory on convolution and feature maps", "https://cs231n.github.io/convolutional-networks/"),
        r("ysda-cv", "assignment", "YSDA Computer Vision homework · practice only"),
      ],
    }],
  },
  { id: "dls-two-language", title: "DLS Semester 2 · embeddings and sequence models", stage: "advanced", track: "nlp", units: second.slice(0, 4) },
  { id: "dls-two-transformers", title: "DLS Semester 2 · Transformers and GPT", stage: "advanced", track: "nlp", units: second.slice(4, 7) },
  { id: "dls-two-evaluation", title: "DLS Semester 2 · evaluation and project", stage: "advanced", track: "nlp", units: second.slice(7) },
  {
    id: "language-practice", title: "NLP · supplementary study", stage: "advanced", track: "nlp", units: [{
      id: "nlp-external-practice", title: "Practice with YSDA, Stanford and Lena Voita", description: "Use a different lecture or assignment on a topic you have studied in DLS.",
      outcomes: ["Explain and implement an NLP method independently of the DLS examples."],
      practice: "Choose a YSDA or Stanford assignment, or a hands-on activity from Lena Voita’s course. Compare two examples and record where the result fails.",
      completion: "Complete one assignment and justify the metric on your own examples.",
      evidence: "notebook", workload: [110, 250], recommended: ["dls-transformer"], source: ["B:T9", "B:U9", "B:V9", "B:T10", "B:U10", "B:V10", "B:T11", "B:U11", "B:V11"], topics: ["embeddings", "attention", "transformers"], extended: true,
      resources: [r("ysda-nlp", "assignment", "YSDA NLP · theory and notebooks"), r("stanford-nlp", "assignment", "CS224n Winter 2026 · schedule and available handouts", { url: "https://web.stanford.edu/class/cs224n/#schedule" }), r("voita-nlp", "course section", "Lena Voita · theory, practice and interactive explanations", { role: "supplementary" })],
    }],
  },
] satisfies readonly ModuleDraft[];
