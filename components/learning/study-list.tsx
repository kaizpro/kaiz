import type { ReactNode } from "react";
import { ArrowRight, ChevronDown, ExternalLink, Layers } from "lucide-react";
import Link from "./learning-link";
import s from "./study.module.css";

export type StudyItem = { title: string; publisher: string; href: string; note?: string; access?: string; disabled?: boolean };

export function StudyList({ items }: { items: StudyItem[] }) {
  const commonAccess = items.every(item => item.access === items[0].access) && items[0]?.access;
  return <>
    <ol className={s.resources}>{items.map(({ title, publisher, href, note, access, disabled }, i) => {
      const text = <>
        <span className={s.badge} aria-hidden="true">{i + 1}</span>
        <span><strong>{title}</strong><small>{publisher}{note && <> · {note}</>}{!commonAccess && access && <> · {access}</>}</small></span>
      </>;
      return <li key={i}>{disabled ? <div>{text}</div> : href.startsWith("/") ?
        <Link href={href}>{text}<ArrowRight size={18} aria-hidden="true"/></Link> :
        <a href={href} target="_blank" rel="noopener noreferrer">{text}<ExternalLink size={18} aria-hidden="true"/><span className="sr-only">Opens in a new tab</span></a>}</li>;
    })}</ol>
    {commonAccess && <p className={s.note}>{commonAccess}</p>}
  </>;
}

export function AdditionalMaterials({ count, children }: { count: number; children: ReactNode }) {
  return count > 0 ? <details className={s.additional}>
    <summary><Layers size={20} aria-hidden="true"/>Additional materials ({count})<ChevronDown size={18} aria-hidden="true"/></summary>
    {children}
  </details> : null;
}
