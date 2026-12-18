import Link from "@/components/navigation-link";
import Image from "next/image";
import { MoveRight, MessageCircle } from "lucide-react";
import { listCompetitions } from "@/lib/data/competitions";
import { formatDate, formatCompetitionFormat } from "@/lib/utils";

export function HomePractice() {
  return <section className="atlas-feature"><Link href="/learn/challenges/faio-stats-101">
    <div><h2>Practice</h2><h3>FAIO: Stats 101</h3><p>Beginner · Mean, median and mode</p><span className="atlas-deep-link">Try the warm-up <MoveRight aria-hidden="true"/></span></div>
    <span className="atlas-feature-art">
      <Image src="/atlas/sample.webp" width={400} height={344} alt="" sizes="(max-width: 680px) 58px, 156px"/>
    </span>
  </Link></section>;
}

export async function HomeCompetitions() {
  let competitions;
  try { competitions = await listCompetitions(); }
  catch { return <DirectoryNotice title="Olympiads" href="/competitions" message="Competition directory temporarily unavailable"/>; }
  const edition = [...competitions].sort((a, b) => Number(b.country === "Kazakhstan") - Number(a.country === "Kazakhstan") || b.start_date.localeCompare(a.start_date))[0];
  if (!edition) return <DirectoryNotice title="Olympiads" href="/competitions" message="No competition editions listed yet"/>;
  const archived = edition.status === "completed" || edition.end_date.slice(0,10) < new Date().toISOString().slice(0,10);
  return <section className="atlas-feature"><Link prefetch={false} href={`/competitions/${edition.slug}`}>
    <div><h2>Olympiads</h2><h3>{edition.title}</h3><p>{formatDate(edition.start_date)} · {formatCompetitionFormat(edition.format)} · {archived ? "Archive" : edition.status}</p>
    <span className="atlas-deep-link">View olympiad <MoveRight aria-hidden="true"/></span></div>
    <span className="atlas-feature-art atlas-feature-globe">
      <Image src="/atlas/world.webp" width={400} height={401} alt="" sizes="(max-width: 680px) 58px, 156px"/>
    </span>
  </Link></section>;
}

function DirectoryNotice({ title, href, message }: { title: string; href: string; message: string }) {
  return <section className="atlas-notice"><h2>{title}</h2><p>{message}.</p><Link prefetch={false} className="atlas-deep-link" href={href}>Browse {title.toLowerCase()} <MoveRight aria-hidden="true"/></Link></section>;
}

export function HomeDiscussions() {
  return <section className="atlas-community">
    <Link prefetch={false} href="/discussions">
      <MessageCircle aria-hidden="true"/>
      <h2>Browse discussions</h2>
      <MoveRight aria-hidden="true"/>
    </Link>
  </section>;
}
