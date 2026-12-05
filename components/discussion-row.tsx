import Link from "@/components/navigation-link";
import { ArrowRight } from "lucide-react";
import { DISCUSSION_CATEGORY_LABELS } from "@/lib/constants";
import type { DiscussionPost } from "@/lib/data/discussions";
import { formatDateTime } from "@/lib/utils";

export function DiscussionRow({ post }: { post: DiscussionPost }) {
  const category = DISCUSSION_CATEGORY_LABELS[post.category as keyof typeof DISCUSSION_CATEGORY_LABELS] ?? post.category;
  return <article className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 border-b px-4 py-3 last:border-0 lg:grid-cols-[minmax(0,1fr)_15rem_6rem_1rem] lg:items-center">
    <div className="min-w-0">
      <h2 className="text-base leading-snug font-bold"><Link prefetch={false} href={`/discussions/${post.id}`} className="inline-block py-1 hover:text-primary hover:underline">{post.title}</Link></h2>
      <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span>{category}</span>
        {post.competition && <Link prefetch={false} href={`/competitions/${post.competition.slug}`} className="text-primary hover:underline">{post.competition.title}</Link>}
      </div>
    </div>
    <div className="col-span-2 row-start-2 flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground lg:col-span-1 lg:row-auto lg:grid">
      <span>{post.author?.username ? <Link prefetch={false} href={`/u/${post.author.username}`} className="font-medium text-foreground hover:text-primary">@{post.author.username}</Link> : "Deleted user"}</span>
      <time className="tabular" dateTime={post.created_at}>{formatDateTime(post.created_at)}</time>
    </div>
    <div className="col-start-2 row-start-1 grid gap-1 self-center text-right text-xs text-muted-foreground tabular lg:col-auto lg:row-auto">
      <span>{post.reply_count} {post.reply_count === 1 ? "reply" : "replies"}</span><span>{post.score} {post.score === 1 ? "vote" : "votes"}</span>
    </div>
    <ArrowRight className="hidden size-4 text-primary lg:block" aria-hidden="true"/>
  </article>;
}
