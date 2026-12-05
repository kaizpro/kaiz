import "server-only";
import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { getCurrentUser, getVerifiedAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import type { LessonProgress } from "@/lib/learning/course";

const unavailable = "Learning progress is temporarily unavailable. Saved completions and XP are not shown; no empty state is assumed.";
// Never log provider messages, request URLs, session details or account identifiers.
function reportFailure(operation: "read" | "complete", error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "transport";
  console.error("[learning-progress]", { operation, code: ["PGRST205", "PGRST202", "42P01", "42501", "57014"].includes(code) ? code : "unknown" });
}

export type LearningState = { user: { id: string } | null; records: LessonProgress[]; error: string | null };
type ProgressScope = { roadmapId: string; lessonId?: string };

export async function getOwnLearningState(scope?: ProgressScope): Promise<LearningState> {
  if (!hasSupabaseEnv()) return { user: null, records: [], error: null };
  const { user, error: authError } = await getVerifiedAuth();
  if (authError && !isAuthSessionMissingError(authError)) {
    reportFailure("read", authError);
    return { user: null, records: [], error: unavailable };
  }
  if (!user) return { user: null, records: [], error: null };
  const owner = { id: user.id };
  const client = await createClient();
  try {
    const query = client.from("learning_progress")
      .select("roadmap_id,lesson_id,completed_at,updated_at").eq("user_id", owner.id)
      .retry(false);
    if (scope) query.eq("roadmap_id", scope.roadmapId);
    if (scope?.lessonId) query.eq("lesson_id", scope.lessonId);
    const { data, error } = await query;
    if (error) throw error;
    return { user: owner, records: data ?? [], error: null };
  } catch (error) {
    reportFailure("read", error);
    return { user: owner, records: [], error: unavailable };
  }
}

export async function writeOwnCompletion(roadmapId: string, lessonId: string, completed: boolean) {
  const user = hasSupabaseEnv() ? await getCurrentUser() : null;
  if (!user) return { error: "Sign in to save your progress across devices." };
  try {
    const client = await createClient();
    // SQL derives the owner and timestamps; no client-supplied XP/counters.
    const { error } = await client.rpc("set_learning_completion", { p_roadmap_id: roadmapId, p_lesson_id: lessonId, p_completed: completed });
    if (error) throw error;
    return { success: completed ? "Lesson completed. Learning XP updated." : "Completion removed. Learning XP updated." };
  } catch (error) {
    reportFailure("complete", error);
    return { error: "Progress could not be confirmed. Reload to check your saved state before trying again." };
  }
}
