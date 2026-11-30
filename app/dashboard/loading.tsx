import product from "@/components/product/product.module.css";

export default function Loading() {
  return <div data-route-loading="" className={product.page}>
    <p className={product.loading} role="status">Loading your saved learning…</p>
    <div className="mt-4 grid gap-2" aria-hidden="true">
      {[0, 1, 2].map(row => <div key={row} className="h-14 rounded-md border bg-muted motion-safe:animate-pulse"/>)}
    </div>
  </div>;
}
