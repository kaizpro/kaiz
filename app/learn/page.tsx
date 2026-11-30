import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "@/components/learning/learning-link";
import { learningMetadata } from "@/lib/learning/seo";
import { LearningRoadmap } from "@/components/learning/learning-roadmap";
import styles from "@/components/learning/learning.module.css";
import product from "@/components/product/product.module.css";
import { getTopics } from "@/lib/learning/curriculum";

// Fail the build if cookie-based personalization is reintroduced here.
export const dynamic = "error";

export const metadata: Metadata = {
  title: "Learning Tree",
  description: "Explore the coding, AI and mathematics foundations for your next idea. An open curriculum roadmap from KAIZ.",
  ...learningMetadata("/learn"),
};

export default function Page() {
  return (
    <section className={styles.page} aria-labelledby="learning-title">
      <a className={styles.skip} href="#roadmap">Skip to learning tree</a>
      <header className={styles.intro}>
        <div>
          <h1 id="learning-title">Learning Tree</h1>
          <p>{getTopics().length} connected topics in coding, AI and mathematics.</p>
        </div>
        <nav className={product.actions} aria-label="Learning discovery"><Link href="/roadmaps" className={product.action}>Roadmaps</Link><Link href="/learn/topics" className={product.action}>AI Topics</Link><Link href="/problems" className={`${product.action} ${product.primary}`}>Practice</Link></nav>
      </header>
      <Suspense fallback={<div className={styles.loading} role="status">Opening the learning tree…</div>}>
        <LearningRoadmap />
      </Suspense>
    </section>
  );
}
