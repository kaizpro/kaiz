import type { Metadata } from "next";
import Link from "@/components/learning/learning-link";
import { ArrowRight, Search, Trophy } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { listProblems } from "@/lib/data/problems";
import { buildPracticeArchive, filterPracticeArchive, archiveAvailability, type ArchiveFilters } from "@/lib/learning/unified-archive";
import { ColabLauncher } from "@/components/learning/colab-launcher";
import { ArchiveList } from "@/components/learning/archive-list";
import { getOwnProblemProgress } from "@/lib/data/problem-progress";
import { PageHero } from "@/components/product/page-hero";
import product from "@/components/product/product.module.css";
import practice from "@/components/product/practice.module.css";

export const metadata: Metadata = { title: "Problems", description: "One searchable archive of published KAIZ tasks and original olympiad practice, contests and collections." };
const one = (value: string | string[] | undefined) => typeof value === "string" ? value.slice(0, 100) : "";
export default async function ProblemsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  // Fetch published tasks once; use the same view filters as external items.
  // No private attempts, fallback database rows or external imports are involved.
  // Start account verification alongside the archive. The private read
  // below shares the same request-scoped verification.
  const [problems] = await Promise.all([listProblems(), hasSupabaseEnv() ? getCurrentUser() : null]);
  const items = buildPracticeArchive(problems);
  const filters: ArchiveFilters = {
    q: one(query.q) || one(query.practice), difficulty: one(query.difficulty) || one(query.level),
    source: one(query.source), type: one(query.type), tag: one(query.tag) || one(query.topic),
    availability: one(query.availability), competition: one(query.competition), direction: one(query.direction),
  };
  const personal = await getOwnProblemProgress(items.filter(item=>!item.external).map(item=>item.id.slice(8)));
  const myStatus = ["unattempted","attempted","solved"].includes(one(query.status)) ? one(query.status) : "";
  const byId = new Map(personal.items.map(item=>["problem:"+item.problem_id,item.status]));
  const filtered = filterPracticeArchive(items, filters);
  const visible = myStatus && personal.signedIn && !personal.error ? filtered.filter(item=>!item.external && (byId.get(item.id)??"unattempted")===myStatus) : filtered;
  const fields = [
    ["source", "Source", [...new Set(items.map(item => item.source))]],
    ["type", "Type", [...new Set(items.map(item => item.type))]],
    ["difficulty", "Difficulty", [...new Set(items.map(item => item.difficulty))]],
    ["tag", "Topic / tag", [...new Set(items.flatMap(item => item.tags))]],
    ["competition", "Competition", [...new Set(items.map(item => item.competition))]],
  ] as const;
  const hasFilters = Object.values(filters).some(Boolean) || Boolean(myStatus);
  const published = items.filter(item => !item.external).length;
  return <div className={product.page}>
    <PageHero title="Problems" description="Find AI olympiad problems, original contests and curated practice sets." motif="practice" compact>
      <Link className={`${product.action} ${product.primary}`} href="/roadmaps">Explore Roadmaps <ArrowRight size={16} aria-hidden="true"/></Link>
      <Link className={product.action} href="/competitions"><Trophy size={16} aria-hidden="true"/> Contests</Link>
      <ColabLauncher compact/>
    </PageHero>
    <form method="get" className={`${product.filters} ${practice.filters}`} aria-label="Archive filters">
      <label className={practice.search}>Search<span><Search size={16} aria-hidden="true"/><input name="q" aria-label="Search archive" defaultValue={filters.q} maxLength={100} placeholder="Title, source or topic" className={product.control}/></span></label>
      {fields.slice(0,2).map(([name, label, options]) => <label key={name}>{label}<select name={name} aria-label={label} defaultValue={filters[name]} className={product.control}><option value="">All</option>{[...options].sort().map(value => <option key={value}>{value}</option>)}</select></label>)}
      <label>Availability<select name="availability" aria-label="Availability" defaultValue={filters.availability} className={product.control}><option value="">All</option>{Object.entries(archiveAvailability).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      {filters.direction && <input type="hidden" name="direction" value={filters.direction}/>}
      {personal.signedIn && !personal.error && <label>My status<select name="status" aria-label="My status" defaultValue={myStatus} className={product.control}><option value="">All items</option><option value="unattempted">Unattempted tasks</option><option value="attempted">Attempted, not solved</option><option value="solved">Solved — Self-reported</option></select></label>}
      <button className={`${product.action} ${product.primary}`}>Apply filters</button>
      <details className={practice.advancedFilters} open={fields.slice(2).some(([name])=>Boolean(filters[name]))}><summary>More filters</summary><div>{fields.slice(2).map(([name,label,options])=><label key={name}>{label}<select name={name} aria-label={label} defaultValue={filters[name]} className={product.control}><option value="">All</option>{[...options].sort().map(value=><option key={value}>{value}</option>)}</select></label>)}</div></details>
    </form>
    <div className={practice.archiveBar}>
      <h2>{visible.length} {visible.length === 1 ? "result" : "results"}</h2>
      {hasFilters && <Link href="/problems" className={practice.inlineLink}>Clear filters</Link>}
      {personal.error && <div className={practice.progressError}>
        <span role="status">Progress unavailable</span>
        <a href={`/problems?${new URLSearchParams(Object.entries({ ...filters, status: myStatus }).filter(([,value]) => value))}`} className={practice.inlineLink}>Retry</a>
        <details><summary>Details</summary><p>{personal.error} Personal filters are not applied until your saved status is available.</p></details>
      </div>}
      <Link className={`${practice.prepLink} ${practice.inlineLink}`} href="/learn/challenges/faio-stats-101">
        FAIO Stats 101 warm-up <ArrowRight size={16} aria-hidden="true"/>
      </Link>
    </div>
    {personal.signedIn && !personal.error && <p className={practice.personalTotals} aria-label="Personal task totals">
      {personal.attempted} attempted · {personal.solved} solved (self-reported) · <Link className={practice.inlineLink} href="/dashboard">My learning</Link>
    </p>}
    <ArchiveList items={visible} personal={personal.signedIn && !personal.error ? personal.items : undefined}/>
    <details className={product.details}><summary>Sources &amp; private tracking</summary><p>{published} published KAIZ {published === 1 ? "task" : "tasks"} in this archive.</p><p>External collections are not single solved problems or KAIZ submissions. Source difficulty labels are retained; Unrated is not an estimate. Details include provenance and access requirements. Private task status and scores remain self-reported.</p></details>
  </div>;
}
