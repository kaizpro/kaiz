"use client";

import { useState } from "react";
import Link from "@/components/navigation-link";
import { ArrowRight } from "lucide-react";
import product from "@/components/product/product.module.css";
import styles from "./curriculum-v2.module.css";

type EntryProfile = { id: string; title: string; advice: string; starts: { title: string; href: string }[] };
export function CurriculumEntry({ profiles }: { profiles: EntryProfile[] }) {
  const [selection, select] = useState(profiles[0].id);
  const current = profiles.find(profile => profile.id === selection)!;
  return <fieldset className={styles.entry}>
    <legend>Where should I start?</legend>
    <div className={styles.choices}>
      {profiles.map(profile => <button key={profile.id} type="button" className={product.action} aria-pressed={profile.id === selection}
        aria-controls="roadmap-recommendation" onClick={() => select(profile.id)}>{profile.title}</button>)}
    </div>
    <div className={styles.recommendation} id="roadmap-recommendation" aria-live="polite">
      <p>{current.advice}</p>
      <div className={product.actions}>{current.starts.map(start => <Link href={start.href} key={start.href} className={product.action} prefetch={false}>
        {start.title}<ArrowRight size={15} aria-hidden="true"/>
      </Link>)}</div>
    </div>
  </fieldset>;
}
