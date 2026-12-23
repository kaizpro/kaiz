"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCourseLesson, lessonHref } from "@/lib/learning/course";
import { getUnitForRoute, keyFor } from "@/lib/learning/curriculum-v2";
import { writeOwnCompletion } from "@/lib/data/learning-progress";
export type CompletionState = { error?: string; success?: string; needsRefresh?: boolean };
const input = z.object({ roadmap: z.enum(["foundation", "beginner", "intermediate", "advanced", "mathematics"]), lesson: z.string().min(1).max(160), completed: z.enum(["true", "false"]) });
export async function setLessonCompletion(roadmap: string, lesson: string, _: CompletionState, form: FormData): Promise<CompletionState> {
  const parsed = input.safeParse({ roadmap, lesson, completed: form.get("completed") });
  const unit = getUnitForRoute(roadmap, lesson);
  const isCurrentUnit = unit?.storageRoadmap === roadmap && keyFor(unit.id) === lesson;
  if (!parsed.success || !(isCurrentUnit || getCourseLesson(roadmap, lesson))) return { error: "This lesson is not part of this roadmap." };
  const result = await writeOwnCompletion(roadmap, lesson, parsed.data.completed === "true");
  if (result.success) {
    revalidatePath("/roadmaps"); revalidatePath("/start");
    revalidatePath(`/roadmaps/${roadmap}`); revalidatePath(`/start/${roadmap}`);
    if (unit?.track === "computer-vision" || unit?.track === "nlp") {
      revalidatePath(`/roadmaps/${unit.track}`); revalidatePath(`/start/${unit.track}`);
    }
    revalidatePath(lessonHref(roadmap, lesson)); revalidatePath("/dashboard");
    revalidatePath("/");
  }
  return result;
}
