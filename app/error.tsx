"use client";

import { useEffect } from "react";
import { PageIntro } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <div className={product.page}>
    <PageIntro title="We couldn’t load this page" description="Try again in a moment.">
      <button className={`${product.action} ${product.primary}`} onClick={reset}>Try again</button>
    </PageIntro>
  </div>;
}
