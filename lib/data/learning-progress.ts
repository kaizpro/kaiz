import "server-only";
import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { getVerifiedAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import type { LessonProgress } from "@/lib/learning/course";

const unavailable = "Saved progress is temporarily unavailable.";
// Never log provider messages, request URLs, session details or account identifiers.
function reportFailure(operation: "auth" | "read" | "complete", error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "transport";
  console.error("[learning-progress]", { operation, code: ["22023", "23503", "PGRST301", "transport", "PGRST205", "PGRST202", "42P01", "42501", "57014"].includes(code) ? code : "unknown" });
}

export type LearningState = { user: { id: string } | null; records: LessonProgress[]; error: string | null };
type ProgressScope = { roadmapId: string; lessonId?: string };
type CompletedScope = { roadmapId: string; lessonIds: string[] };
type CompletedState = Omit<LearningState, "records"> & { records: Pick<LessonProgress, "lesson_id">[] };

export function getOwnLearningState(scope: CompletedScope): Promise<CompletedState>;
export function getOwnLearningState(scope?: ProgressScope): Promise<LearningState>;
export async function getOwnLearningState(scope?: ProgressScope | CompletedScope): Promise<CompletedState> {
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
    const table = client.from("learning_progress");
    if (scope && "lessonIds" in scope) {
      const { data, error } = await table.select("lesson_id").eq("user_id", owner.id)
        .eq("roadmap_id", scope.roadmapId).in("lesson_id", scope.lessonIds)
        .not("completed_at", "is", null).retry(false);
      if (error) throw error;
      return { user: owner, records: data ?? [], error: null };
    }
    const query = table.select("roadmap_id,lesson_id,completed_at,updated_at")
      .eq("user_id", owner.id).retry(false);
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
  const { user, error: authError } = hasSupabaseEnv() ? await getVerifiedAuth() : { user: null, error: null };
  if (authError && !isAuthSessionMissingError(authError)) {
    reportFailure("auth", authError);
    return { error: "Couldn’t verify your session. Try again." };
  }
  if (!user) return { error: "Sign in to save your progress across devices.", needsRefresh: true };
  const success = completed ? "Lesson completed. Learning XP updated." : "Completion removed. Learning XP updated.";
  try {
    const client = await createClient();
    // A successful response confirms the transaction. Never retry the write automatically.
    const { error } = await client.rpc("set_learning_completion", {
      p_roadmap_id: roadmapId, p_lesson_id: lessonId, p_completed: completed,
    }).abortSignal(AbortSignal.timeout(12_000));
    if (!error) return { success };
    reportFailure("complete", error);
    if (error.code === "22023" || error.code === "23503") {
      return { error: "Saving is unavailable for this lesson. Your progress hasn’t changed.", needsRefresh: true };
    }
    if (error.code === "42501" || error.code === "PGRST301") {
      return { error: "Check your sign-in before saving.", needsRefresh: true };
    }
  } catch (error) {
    reportFailure("complete", error);
  }

  // A response can be lost after COMMIT. Only the owner's exact row can resolve that ambiguity.
  const saved = await getOwnLearningState({ roadmapId, lessonId });
  if (saved.error || saved.user?.id !== user.id) {
    return { error: "Couldn’t confirm the save. Check your progress before trying again.", needsRefresh: true };
  }
  const matches = saved.records.some(row => Boolean(row.completed_at) === completed);
  return matches ? { success } : { error: "Change not saved. Please try again." };
}
