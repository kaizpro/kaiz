import Link from "@/components/learning/learning-link";
import { archiveAvailability, type ArchiveItem } from "@/lib/learning/unified-archive";
import { ArrowRight } from "lucide-react";
import { ProductEmptyState } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";
import styles from "@/components/product/practice.module.css";
import type { PersonalProblem } from "@/lib/data/problem-progress";
import personalStyles from "./personal-practice.module.css";

const difficultyTone: Record<string, string> = {
  beginner: "intro",
  easy: "easy",
  middle: "middle",
  intermediate: "middle",
  hard: "hard",
  advanced: "hard",
};

export function ArchiveList({ items, personal }: { items: readonly ArchiveItem[]; personal?: readonly PersonalProblem[] }) {
  const states = new Map(personal?.map(item => [`problem:${item.problem_id}`, item]));
  if (!items.length) return <ProductEmptyState title="No matching practice">
    <p>Clear the filters or try a broader search.</p>
    <Link className={product.action} href="/problems">Clear filters</Link>
  </ProductEmptyState>;
  return <section id="practice-sources" className={styles.archive} aria-label="Practice archive">
    <div className={styles.columnLabels} aria-hidden="true"><span>Problem or source</span><span>Publisher &amp; type</span><span>Topics</span><span>Difficulty &amp; access</span><span/></div>
    {items.map(item => {
      const record = !item.external && personal ? states.get(item.id) : undefined;
      const status = !item.external && personal ? record?.status ?? "unattempted" : undefined;
      return <article key={item.id} className={styles.entry} data-status={status} data-archive-kind={item.external ? "external" : "internal"}>
        <div className={styles.archiveRow}>
          <div>
            <h3 className={styles.entryTitle}><Link href={item.href!} aria-label={`View details: ${item.title}`}>{item.title}</Link></h3>
            {status && <p className={personalStyles.status} data-status={status}>{status === "solved" ? "✓ Solved — Self-reported" : status === "attempted" ? "Attempted" : "Unattempted"}</p>}
            {record?.latest_score != null && <p className={styles.entryMeta}>Latest: {record.latest_score} {record.metric_name} · Self-reported</p>}
          </div>
          <div className={styles.entryMeta}><strong>{item.source}</strong><span>{item.type}</span></div>
          <p className={styles.entryTopics}>{item.tags.join(", ")}</p>
          <div className={styles.entryMeta}>
            <span className={styles.difficulty} data-tone={difficultyTone[item.difficulty.split(" (")[0].toLowerCase()]}>{item.difficultyLabel ?? item.difficulty}</span>
            <span>{archiveAvailability[item.availability]}</span>
          </div>
          <span className={styles.view} aria-hidden="true">View details <ArrowRight size={16}/></span>
        </div>
        <details className={styles.sourceDetails}>
          <summary>Source information<span className="sr-only"> for {item.title}</span></summary>
          <div><p>{item.competition}</p><p>{item.details}</p><p>{item.account}</p><p>{item.provenance}</p>
            <p>{item.external ? "External collection or contest. Its publisher handles access and judging." : "Published KAIZ task with private, self-reported practice."}</p>
          </div>
        </details>
      </article>;
    })}
  </section>;
}
