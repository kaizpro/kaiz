import { getUnit, unitHref } from "./index";

const profiles = [
  { id: "beginner", title: "Complete Beginner", advice: "Start with Python and basic implementation. Study algebra alongside it, then use NumPy and Pandas before training your first model.", units: ["python-basics", "school-algebra"] },
  { id: "programmer", title: "Competitive Programmer", advice: "Check your Python and notebook fluency first. Then review vectors, derivatives and probability while moving into NumPy, Pandas and classical ML.", units: ["kaggle-python", "linear-algebra-intuition", "numpy-arrays"] },
  { id: "math", title: "Mathematics Olympiad Student", advice: "Start with Python, implementation and debugging. Check calculus and linear algebra as you go, then use NumPy and Pandas on a small dataset.", units: ["python-basics", "practice-loops", "numpy-arrays"] },
  { id: "ai", title: "Existing AI Student", advice: "Try the baseline notebook and inspect your validation choices. Start Micrograd if you need backpropagation practice, or move into PyTorch and a specialization if you can already train and validate a model.", units: ["classical-readiness", "micrograd-graphs", "pytorch-training"] },
] as const;
export const entryProfiles = profiles.map(profile => ({
  id: profile.id, title: profile.title, advice: profile.advice,
  starts: profile.units.map(id => {
    const unit = getUnit(id)!;
    return { title: `${unit.number} ${unit.title}`, href: unitHref(unit) };
  }),
}));
