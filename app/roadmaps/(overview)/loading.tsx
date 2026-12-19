import product from "@/components/product/product.module.css";

export default function Loading() {
  return <div className={product.page} data-route-loading>
    <p className="text-sm text-muted-foreground" role="status">Opening roadmaps…</p>
    <div aria-hidden="true" className="mt-5 space-y-4">
      <div className="h-9 w-2/5 rounded-lg bg-muted"/>
      <div className="h-4 w-3/5 rounded bg-muted"/>
      <div className="h-28 rounded-2xl border bg-muted/50"/>
      <div className="h-24 rounded-2xl border bg-muted/50"/>
    </div>
  </div>;
}
