import type { Metadata } from "next";
import Link from "@/components/learning/learning-link";
import { ChevronLeft, ChevronRight, MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DiscussionRow } from "@/components/discussion-row";
import { PageIntro, ProductEmptyState } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";
import { getCurrentUser } from "@/lib/auth";
import { DISCUSSION_CATEGORIES, DISCUSSION_CATEGORY_LABELS } from "@/lib/constants";
import { DISCUSSIONS_PER_PAGE, listDiscussionPosts } from "@/lib/data/discussions";

export const metadata: Metadata = { title: "Discussions", description: "AI olympiad and machine learning discussions from the KAIZ community." };

function href(category: string, sort: string, page = 1) {
  const params = new URLSearchParams();
  if (category !== "all") params.set("category", category);
  if (sort !== "latest") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/discussions${query ? `?${query}` : ""}`;
}

export default async function DiscussionsPage({ searchParams }: { searchParams: Promise<{ category?: string | string[]; sort?: string | string[]; page?: string | string[] }> }) {
  const query = await searchParams;
  const category = typeof query.category === "string" && DISCUSSION_CATEGORIES.includes(query.category as (typeof DISCUSSION_CATEGORIES)[number]) ? query.category : "all";
  const sort = query.sort === "top" ? "top" : "latest";
  const rawPage = typeof query.page === "string" ? Number.parseInt(query.page, 10) : 1;
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const [{ posts, count }, user] = await Promise.all([listDiscussionPosts({ category, sort, page }), getCurrentUser()]);
  const pages = Math.max(1, Math.ceil(count / DISCUSSIONS_PER_PAGE));
  return <div className={product.page}>
    <PageIntro title="Discussions" description="Questions, resources and competition discussions from the KAIZ community.">
      {user
        ? <Link className={`${product.action} ${product.primary}`} href="/discussions/new"><MessageSquarePlus size={17} aria-hidden="true"/>Start discussion</Link>
        : <Link className={product.action} href="/auth/login?next=/discussions/new">Sign in to post</Link>}
    </PageIntro>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <nav className={product.filterTabs} aria-label="Discussion categories">
        <Link href={href("all", sort)} aria-current={category === "all" ? "page" : undefined}>All</Link>
        {DISCUSSION_CATEGORIES.map(item => <Link key={item} href={href(item, sort)} aria-current={category === item ? "page" : undefined}>{DISCUSSION_CATEGORY_LABELS[item]}</Link>)}
      </nav>
      <nav className={product.filterTabs} aria-label="Discussion sorting">
        <Link href={href(category, "latest")} aria-current={sort === "latest" ? "page" : undefined}>Latest</Link>
        <Link href={href(category, "top")} aria-current={sort === "top" ? "page" : undefined}>Top</Link>
      </nav>
    </div>
    {posts.length ? <div className="rounded-md border bg-card">{posts.map(post => <DiscussionRow key={post.id} post={post}/>)}</div>
      : <ProductEmptyState title="No discussions in this category"><p>{user ? "Start a discussion to get the conversation going." : "Sign in to start a discussion."}</p></ProductEmptyState>}
    {pages > 1 && <nav className="mt-5 flex items-center justify-between" aria-label="Discussion pages"><Button asChild variant="outline" size="sm" className={page <= 1 ? "pointer-events-none opacity-40" : ""}><Link href={href(category, sort, page - 1)} aria-disabled={page <= 1}><ChevronLeft className="size-4"/>Previous</Link></Button><span className="tabular font-mono text-xs text-muted-foreground">Page {Math.min(page, pages)} / {pages}</span><Button asChild variant="outline" size="sm" className={page >= pages ? "pointer-events-none opacity-40" : ""}><Link href={href(category, sort, page + 1)} aria-disabled={page >= pages}>Next<ChevronRight className="size-4"/></Link></Button></nav>}
  </div>;
}
