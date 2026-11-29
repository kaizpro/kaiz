import type { Metadata } from "next";
import Link from "next/link";
import product from "@/components/product/product.module.css";
import practice from "@/components/product/practice.module.css";
import { learningMetadata } from "@/lib/learning/seo";
import StatsWarmup from "./stats-warmup";
import styles from "./stats-prep.module.css";

const source = "https://github.com/BeksultanSagyndyk/faio-tasks/blob/main/faio-2025/qualification/task1_stats_101.md";

export const dynamic = "error";
export const metadata: Metadata = {
  title: "Prepare for FAIO: Stats 101",
  description: "Practise mean, median and mode before attempting Problem 1 from the FAIO 2025 online qualification.",
  ...learningMetadata("/learn/challenges/faio-stats-101"),
};

export default function FaioStatsPrep() {
  return (
    <div className={product.page}>
      <article className={styles.page}>
        <Link className={product.action} href="/problems">← Back to Practice Archive</Link>
        <header className={practice.detailHero}>
          <p className={product.meta}>FAIO 2025 · Online qualification · Problem 1</p>
          <h1>Prepare for FAIO: Stats 101</h1>
          <p className={styles.intro}>Try a KAIZ warm-up on mean, median and mode. Use the feedback to practise a skill, then apply it to the original competition problem.</p>
        </header>
        <StatsWarmup source={source} />
      </article>
    </div>
  );
}
