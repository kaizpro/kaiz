"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Braces, ChevronRight, MonitorPlay } from "lucide-react";
import type { Pilot } from "./pilots";
import s from "./practice.module.css";

const Editor = dynamic(() => import("./editor"), {
  ssr: false,
  loading: () => <p role="status">Opening editor…</p>,
});

export function PilotLesson({ pilot, id }: { pilot: Pilot; id: string }) {
  const [open, setOpen] = useState(false);
  const [video, setVideo] = useState(false);
  return (
    <section className={s.lesson} aria-label="Guided practice">
      <div className={s.label}>
        <Braces size={17} /> Guided practice <span>·</span>{" "}
        {pilot.numpy ? "NumPy" : "Python"}
      </div>
      <h2>{pilot.title}</h2>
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
      <h3>Try it yourself</h3>
      <p>{pilot.task}</p>
      {!open ? (
        <button className={s.primary} onClick={() => setOpen(true)}>
          Open Python playground <ChevronRight size={17} />
        </button>
      ) : (
        <Editor pilot={pilot} id={id} />
      )}
      <small>
        Optional self-assessment · No XP. Finish the full practice assignment
        below before marking this lesson complete.
      </small>
    </section>
  );
}
