"use client";
import { useActionState } from "react";
import { Check, Circle, CircleCheck, Star } from "lucide-react";
import { setLessonCompletion, type CompletionState } from "@/app/roadmaps/actions";
import styles from "./course.module.css";
import s from "./study.module.css";

type Props = { roadmap: string; lesson: string; number: string; completed: boolean; panel?: boolean };

export function CompletionControl({ roadmap, lesson, number, completed, panel }: Props) {
  const [state, action, pending] = useActionState<CompletionState, FormData>(async (previous, form) => {
    try {
      return await setLessonCompletion(roadmap, lesson, previous, form);
    } catch {
      // The browser may lose the entire Server Action response, including its refreshed RSC tree.
      return { error: "Couldn’t confirm the save.", needsRefresh: true };
    }
  }, {});
  if (state.needsRefresh) return <div role="alert" className={s.failure}>
    <p>{state.error}</p><button className={styles.smallAction} onClick={() => window.location.reload()}>Check saved progress</button>
  </div>;
  const Icon = completed ? CircleCheck : Circle;
  return <form action={action} aria-busy={pending} className={panel ? s.control : styles.completion}>
    <input type="hidden" name="completed" value={completed ? "false" : "true"}/>
    {panel && <p className={s.status}><Icon size={21} aria-hidden="true"/>{completed ? "Completed" : "Not completed"}</p>}
    <button disabled={pending} className={panel ? completed ? s.undo : s.primary : styles.smallAction}
      aria-label={pending ? "Saving…" : `${completed ? "Undo completion of" : panel ? "Mark as completed for" : "Mark completed:"} lesson ${number}`}>
      {!panel && <Icon size={14} aria-hidden="true"/>}
      {panel && !completed && !pending && <Check size={18} aria-hidden="true"/>}
      {pending ? "Saving…" : completed ? panel ? "Undo completion" : "Completed · Undo" : panel ? "Mark as completed" : "Mark as Completed"}
    </button>
    {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
    {state.success && <p role="status" className="sr-only">{state.success}</p>}
    {panel && <p className={s.xp}><Star size={19} aria-hidden="true"/>{completed ? "10 Learning XP earned" : "+10 Learning XP"}</p>}
  </form>;
}
