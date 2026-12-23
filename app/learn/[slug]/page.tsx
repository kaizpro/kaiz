import type { Metadata } from "next";
import Link from "@/components/learning/learning-link";
import { learningMetadata } from "@/lib/learning/seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight } from "lucide-react";
import { getChildren, getNode, getPath, getTopics, getTopicBySlug, topicHref } from "@/lib/learning/curriculum";
import { roadmapForNode } from "@/lib/learning/navigation";
import { getRoadmap, roadmapHref, roadmapsForTopic, units, unitHref } from "@/lib/learning/curriculum-v2";
import { TopicRoadmapLink } from "@/components/learning/topic-roadmap-link";
import styles from "@/components/learning/learning.module.css";
import { AdditionalMaterials, StudyList } from "@/components/learning/study-list";
import s from "@/components/learning/study.module.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "error";
export const dynamicParams = false;
export function generateStaticParams() { return getTopics().map((node) => ({ slug: node.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const node = getTopicBySlug((await params).slug);
  return node?.kind === "topic" ? { title: `${node.title} — Learn`, description: node.description, ...learningMetadata(topicHref(node)) } : { title: "Topic not found" };
}

export default async function TopicPage({ params }: Props) {
  const topic = getTopicBySlug((await params).slug);
  if (!topic || topic.kind !== "topic") notFound();
  const path = getPath(topic.id);
  const siblings = getChildren(topic.parentId!).filter((node) => node.kind === "topic");
  const index = siblings.findIndex((node) => node.id === topic.id);
  const previous = siblings[index - 1];
  const next = siblings[index + 1];
  const recommendedIds = [...new Set(path.flatMap((node) => node.prerequisites))];
  const recommendations = recommendedIds.map((id) => getNode(id)!).filter((node) => node.id !== topic.id);
  const roadmaps = roadmapsForTopic(topic.id);

  const related = units.filter(unit => unit.topics.includes(topic.id));
  const materials = topic.resources.flatMap(resource => {
    const url = URL.parse(resource.href);
    if (!url || url.protocol !== "https:" || url.username || url.password) return [];
    const disabled = resource.availability === "unavailable" || resource.availability === "challenge";
    const access = disabled ? "Access unverified" : resource.account;
    return [{ title: resource.title, href: url.href, disabled, access,
      publisher: resource.provider ?? url.hostname.replace(/^www\./, "") }];
  });
  const first = materials.find(item => !item.disabled && !/required for|registration/i.test(item.access ?? ""))
    ?? materials.find(item => !item.disabled) ?? materials[0];
  const more = materials.filter(item => item !== first);

  return <article className={s.topic}>
    <div className={s.content}>
      <nav className={s.breadcrumbs} aria-label="Breadcrumb">
        {path.map((node, position) => <span key={node.id} className={styles.crumb}>
          {position > 0 && <ChevronRight size={13} aria-hidden="true"/>}
          {node.id === topic.id ? <span aria-current="page">{node.title}</span> : <Link href={roadmapForNode(node.id)}>{node.title}</Link>}
        </span>)}
      </nav>
      <h1>{topic.title}</h1>
      <p className={s.objective}>{topic.description}</p>
      {first && <>
        <section className={s.section} aria-label="Learning materials">
          <h2><BookOpen aria-hidden="true"/>Study</h2>
          <StudyList items={[first]}/>
        </section>
        <AdditionalMaterials count={more.length}><StudyList items={more}/></AdditionalMaterials>
        <details className={s.details}><summary>Sources and access</summary>
          {topic.resources.map(item => <p key={item.id}><strong>{item.title}</strong> · {item.description} {item.account} {item.provenance}</p>)}
        </details>
      </>}
      {!first && <section className={s.section}>
        <h2><BookOpen aria-hidden="true"/>{related.length ? "Roadmap lessons" : "Explore this branch"}</h2>
        {related.length ? <StudyList items={related.map(unit => ({
          title: `${unit.number} ${unit.title}`, href: unitHref(unit), publisher: getRoadmap(unit.storageRoadmap)!.title,
        }))}/> : <>
          <p>{path.at(-2)?.description}</p>
          <Link className={styles.returnLink} href={roadmapForNode(topic.parentId!)}>Explore {path.at(-2)?.title}</Link>
        </>}
      </section>}
      <nav className={styles.siblingNav} aria-label="Adjacent topics">
        {previous && <Link data-direction="previous" href={topicHref(previous)}><ArrowLeft size={16} aria-hidden="true"/><span><small>Previous topic</small>{previous.title}</span></Link>}
        {next && <Link href={topicHref(next)}><span><small>Next topic</small>{next.title}</span><ArrowRight size={16} aria-hidden="true"/></Link>}
      </nav>
      <div className="mt-5"><Suspense fallback={<Link href={roadmapForNode(topic.id)}>Back to the learning tree</Link>}>
        <TopicRoadmapLink topicId={topic.id}/>
      </Suspense></div>
    </div>
    <aside className={s.rail}>
      {recommendations.length > 0 && <section className={s.panel}>
        <h2>Helpful foundations</h2>
        {recommendations.map(node => <Link key={node.id} href={node.kind === "topic" ? topicHref(node) : roadmapForNode(node.id)}>{node.title}</Link>)}
      </section>}
      {first && related.length > 0 && <section className={s.panel}>
        <h2>Roadmap lessons</h2>
        {related.map(unit => <Link key={unit.id} href={unitHref(unit)}>{unit.number} {unit.title}</Link>)}
      </section>}
      <nav className={s.panel} aria-label="Roadmaps and community">
        <h2>Keep exploring</h2>
        {roadmaps.length ? roadmaps.map(path => <Link key={path.id} href={roadmapHref(path.id)}>{path.title} roadmap</Link>) : <Link href="/roadmaps">Choose a roadmap</Link>}
        <Link href="/learn/topics">AI Topics</Link>
        <Link href="/problems">Practice problems</Link>
        <Link href="/discussions?category=help">Ask a question</Link>
      </nav>
    </aside>
  </article>;
}
