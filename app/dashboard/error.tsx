"use client";

import { PageIntro } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";

export default function DashboardError({ reset }: { reset: () => void }) {
  return <div className={product.page}>
    <PageIntro title="My learning is unavailable" description="Try again to load your saved progress.">
      <button className={`${product.action} ${product.primary}`} onClick={reset}>Try again</button>
    </PageIntro>
  </div>;
}
