"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Braces, ChevronRight, MonitorPlay } from "lucide-react";
import type { Pilot } from "./pilots";
import s from "./practice.module.css";

const Editor = dynamic(() => import("./editor"), {
  ssr: false,
  loading: () => <p role="status">Opening editor…</p>,
});

export function PilotStudy({ pilot }: { pilot: Pilot }) {
  const [video, setVideo] = useState(false);
  return (
    <div className={s.study}>
      <p>{pilot.theory}</p>
      <div className={s.example}>
        <strong>Worked example</strong>
        <pre>{pilot.example}</pre>
      </div>
      <p>{pilot.explain}</p>
      {pilot.numpy && (
        <>
          {video ? (
            <iframe
              className="aspect-video w-full rounded-lg"
              title="Python NumPy Tutorial for Beginners by Keith Galli"
              src="https://www.youtube-nocookie.com/embed/QUT1VHiLmmI"
              allowFullScreen
            />
          ) : (
            <button className={s.video} onClick={() => setVideo(true)}>
              <MonitorPlay size={18} />
              Load Keith Galli’s NumPy tutorial · YouTube
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function PilotLesson({ pilot, id }: { pilot: Pilot; id: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("kaiz:signout", close);
    return () => window.removeEventListener("kaiz:signout", close);
  }, [open]);
  return (
    <section className={s.lesson} aria-label="Interactive practice">
      <h2 className={s.label}><Braces size={22} aria-hidden="true"/> Interactive practice</h2>
      <h3>{pilot.title}</h3>
      <p>{pilot.task}</p>
      {process.env.NEXT_PUBLIC_KAIZ_PLAYGROUND_LOCAL_TEST !== "1" ? (
        <p>Python execution is unavailable here. Use Create notebook below to try the exercise.</p>
      ) : !open ? (
        <button className={s.primary} onClick={() => setOpen(true)}>
          Open Python playground <ChevronRight size={17} />
        </button>
      ) : (
        <Editor pilot={pilot} id={id} />
      )}
      <small>
        Self-assessment only · No XP. Complete the independent practice below.
      </small>
    </section>
  );
}
