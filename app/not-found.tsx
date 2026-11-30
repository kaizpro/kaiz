import Link from "next/link";
import { PageIntro } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";

export default function NotFound() {
  return <div className={product.page}>
    <PageIntro title="Page not found" description="The page may have moved or the record may no longer be public.">
      <Link className={`${product.action} ${product.primary}`} href="/">Back home</Link>
    </PageIntro>
  </div>;
}
