"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import product from "@/components/product/product.module.css";
import styles from "./stats-prep.module.css";

// 8, 2, 2, 4, 14 → total 30; sorted: 2, 2, 4, 8, 14.
const skills = [
  {
    name: "Mean",
    expected: 6,
    hint: "Add every value, including repeats, then divide by how many values there are. For 3, 6 and 12, the mean is 21 ÷ 3 = 7.",
  },
  {
    name: "Median",
    expected: 4,
    hint: "Sort the values, then take the middle one. Sort 11, 5 and 9 to get 5, 9 and 11. The median is 9.",
  },
  {
    name: "Mode",
    expected: 2,
    hint: "Count how often each value appears. In 5, 9 and 5, the mode is 5 because it appears twice.",
  },
] as const;

export default function StatsWarmup({ source }: { source: string }) {
  const [results, setResults] = useState<boolean[] | null>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const firstGap = results ? skills.find((_, index) => !results[index]) : undefined;
  const complete = results !== null && firstGap === undefined;

  useLayoutEffect(() => {
    if (results) status.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [results]);

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const entries = new FormData(event.currentTarget);
    setResults(skills.map(skill => Number(entries.get(skill.name)) === skill.expected));
  }

  return (
    <section className={product.card} aria-labelledby="warmup-title">
      <h2 id="warmup-title" className={product.cardTitle}>KAIZ warm-up</h2>
      <p>Five teams timed how long their robots took to finish a maze. Find the mean, median and mode of their times in minutes.</p>
      <p className={styles.data}>8, 2, 2, 4, 14</p>
      <form onSubmit={check}>
        <div className={styles.fields}>
          {skills.map(skill => (
            <label key={skill.name}>
              {skill.name}
              <input className={product.control} name={skill.name} type="number" step="any" inputMode="decimal" required />
            </label>
          ))}
        </div>
        <button className={`${product.action} ${product.primary}`} type="submit">Check answers</button>
      </form>
      <div className={styles.next}>
        <p className={styles.status} ref={status} role="status" aria-atomic="true">
          {firstGap && <><strong>Review the {firstGap.name.toLowerCase()} first.</strong>{" "}Use its example below, then check your answers again.</>}
          {complete && <strong>Next step: try the original FAIO problem.</strong>}
        </p>
        {results && !complete && (
          <ul className={styles.feedback}>
            {skills.map((skill, index) => (
              <li key={skill.name}>
                <strong>{skill.name} · {results[index] ? "Correct" : "Try again"}</strong>
                {!results[index] && <p>{skill.hint}</p>}
              </li>
            ))}
          </ul>
        )}
        <a className={`${product.action} ${complete ? product.primary : ""}`} href={source}>
          Open the original FAIO problem <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}
