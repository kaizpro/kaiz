"use client";

import Image from "next/image";
import Link from "@/components/navigation-link";
import { Suspense, use, useRef, useState } from "react";
import { ArrowRight, MoveRight } from "lucide-react";
import type { Stage } from "@/lib/learning/curriculum-v2/model";

type Entry = { level: Stage; title: string; mapHref: string };
type Recommendation = { title: string; href: string };
type Recommendations = { byStage: Record<string, Recommendation | null>; error: string | null };
const segments = {
  foundation: { end: [223, 271], path: "M104 297 C156 287 168 271 223 271" },
  beginner: { end: [374, 210], path: "M223 271 C278 271 258 241 314 228 Q358 219 374 210" },
  intermediate: { end: [602, 129], path: "M374 210 C426 170 499 195 548 165 C570 151 576 136 602 129" },
  advanced: { end: [696, 38], path: "M602 129 C652 123 630 104 667 88 S679 57 696 38" },
} satisfies Record<Stage, { end: [number, number]; path: string }>;

export function AtlasEntry({ paths, recommendations }: { paths: Entry[]; recommendations: Promise<Recommendations> }) {
  const [selected, setSelected] = useState(0);
  const controls = useRef<HTMLFieldSetElement>(null);
  const current = paths[selected];
  const segment = segments[current.level];
  return <div className="atlas-entry">
    <section className="atlas-intro" aria-labelledby="home-title">
      <h1 id="home-title">Train for AI<br/>olympiads.</h1>
      <p>Lessons and practice for students in Kazakhstan.</p>
      <div className="atlas-actions">
        <a className="atlas-action primary" href="#skill-atlas" onClick={event => {
          const level = controls.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
          if (!level || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          if (window.location.hash !== "#skill-atlas") window.history.pushState(null, "", "#skill-atlas");
          document.getElementById("skill-atlas")?.scrollIntoView({ block: "start" });
          level.focus({ preventScroll: true });
        }}>Choose your level <MoveRight aria-hidden="true"/></a>
        <Link className="atlas-action" href="/learn/challenges/faio-stats-101">Solve a problem</Link>
      </div>
    </section>
    <h2 className="atlas-heading" id="skill-atlas">Skill Atlas</h2>
    <Link className="atlas-terrain" href={current.mapHref} prefetch={false} aria-label={`Explore the ${current.title} Skill Atlas map`}>
      <Image src="/atlas/terrain.webp" width={1254} height={627} sizes="(max-width: 680px) 88vw, 57vw" alt="" preload/>
      <svg viewBox="0 0 800 400" aria-hidden="true"><g key={current.level}>
        <path d={segment.path} pathLength="1" className="atlas-route"/>
        <ellipse cx={segment.end[0]} cy={segment.end[1]} rx="12" ry="8" className="atlas-marker"/>
      </g></svg>
    </Link>
    <fieldset className="atlas-levels" ref={controls}><legend className="sr-only">Choose your learning level</legend>
      {paths.map((path, index) => <button key={path.level} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{path.title}</button>)}
    </fieldset>
    <div className="atlas-next" aria-live="polite" aria-atomic="true">
      <Suspense fallback={<AtlasEntryLink current={current} pending/>}>
        <AtlasRecommendation current={current} recommendations={recommendations}/>
      </Suspense>
    </div>
  </div>;
}

function AtlasRecommendation({ current, recommendations }: { current: Entry; recommendations: Promise<Recommendations> }) {
  const { byStage, error } = use(recommendations);
  return <>
    <AtlasEntryLink current={current} recommendation={byStage[current.level]}/>
    {error && <p role="status">{error}</p>}
  </>;
}

function AtlasEntryLink({ current, recommendation, pending }: { current: Entry; recommendation?: Recommendation | null; pending?: boolean }) {
  return <Link href={recommendation?.href ?? `/roadmaps/${current.level}`} prefetch={false}>
    <span className="atlas-level-name">{current.title}</span><MoveRight aria-hidden="true" className="atlas-divider-arrow"/>
    <strong>{recommendation?.title ?? (pending ? "Explore your roadmap" : "Review your roadmap")}</strong>
    <span className="atlas-open">{recommendation ? "Open lesson" : "Open roadmap"}</span><ArrowRight aria-hidden="true"/>
  </Link>;
}
