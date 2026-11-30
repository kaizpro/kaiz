import Image from "next/image";
import type { ReactNode } from "react";
import styles from "./product.module.css";

export type ProductMotif = "learning" | "competition" | "practice" | "orbit" | "tree";

export function ProductIllustration({ motif, priority = false }: { motif: ProductMotif; priority?: boolean }) {
  return <Image src={`/platform/${motif}.webp`} width={560} height={374} alt="" unoptimized
    loading={priority ? "eager" : "lazy"} className={styles.illustration}/>;
}

export function PageIntro({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return <header className={styles.intro}>
    <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {children && <div className={styles.actions}>{children}</div>}
  </header>;
}

export function PageHero({ title, description, motif, compact = false, children }: {
  title: string; description: string; motif: ProductMotif; compact?: boolean; children?: ReactNode;
}) {
  return <header className={styles.hero} data-compact={compact}>
    <div className={styles.heroContent}>
      <h1>{title}</h1><p>{description}</p>
      {children && <div className={styles.actions}>{children}</div>}
    </div>
    <ProductIllustration motif={motif} priority/>
  </header>;
}

export function ProductEmptyState({ title, children }: { title: string; children: ReactNode }) {
  return <div className={styles.empty}><h2>{title}</h2><div>{children}</div></div>;
}
