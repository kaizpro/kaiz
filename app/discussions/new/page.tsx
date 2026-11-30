import { PageIntro } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";
import type { Metadata } from "next";
import { createDiscussionPost } from "@/app/discussions/actions";
import { DiscussionPostForm } from "@/components/discussion-post-form";
import { requireUser } from "@/lib/auth";
import { listDiscussionCompetitions } from "@/lib/data/discussions";

export const metadata: Metadata = { title: "Start a discussion" };

export default async function NewDiscussionPage({ searchParams }: { searchParams: Promise<{ competition?: string }> }) {
  await requireUser("/discussions/new");
  const [competitions, query] = await Promise.all([listDiscussionCompetitions(), searchParams]);
  const selected = competitions.some((competition) => competition.id === query.competition) ? query.competition : null;
  return <div className={`${product.page} max-w-3xl`}><PageIntro title="Start a discussion"/><div className="py-6"><DiscussionPostForm action={createDiscussionPost} competitions={competitions} values={{ competitionId: selected }} submitLabel="Publish discussion"/></div></div>;
}
