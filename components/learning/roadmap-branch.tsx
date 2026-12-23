"use client";

import Link from "@/components/learning/learning-link";
import { ArrowUpRight, ChevronDown, Braces, Binary, ChartNoAxesCombined, BrainCircuit, Layers, ScanEye, Trophy, Variable, Grid2X2, Infinity, Dices, ChartLine, Network, TrendingDown, type LucideIcon } from "lucide-react";
import { getPath, getTopics, topicHref, type CurriculumNode } from "@/lib/learning/curriculum";
import { roadmapHref, type RoadmapState } from "@/lib/learning/navigation";
import styles from "./learning.module.css";

const areaIcons: Record<string, LucideIcon> = {
  programming: Braces, algorithms: Binary, "data-science": ChartNoAxesCombined,
  "machine-learning": BrainCircuit, "deep-learning": Layers, "ai-specializations": ScanEye,
  "ai-competitions": Trophy, "math-foundations": Variable, "linear-algebra": Grid2X2,
  calculus: Infinity, probability: Dices, statistics: ChartLine, "discrete-math": Network, optimization: TrendingDown,
};
interface Props {
  node: CurriculumNode;
  state: RoadmapState;
  path: readonly string[];
  ready: boolean;
  onToggle: (id: string) => void;
}

export function RoadmapBranch({ node, state, path, ready, onToggle }: Props) {
  const open = state.open.includes(node.id);
  const active = path.includes(node.id);
  const Icon = areaIcons[node.id];
  if (node.kind === "topic") {
    const returnTo = `${roadmapHref({ ...state, topic: node.id })}#node-${node.id}`;
    return (
      <Link id={`node-${node.id}`} className={styles.topic} data-active={active}
        href={`${topicHref(node)}?from=${encodeURIComponent(returnTo)}`} prefetch={false}
        aria-current={active ? "location" : undefined}>
        <span className={styles.topicDot} aria-hidden="true" />
        <span>{node.title}</span><ArrowUpRight size={14} aria-hidden="true" />
      </Link>
    );
  }
  const parentDepth = getPath(node.id).length;
  const topicCount = getTopics(node.track!).filter((topic) => getPath(topic.id).some((parent) => parent.id === node.id)).length;
  return (
    <div className={styles.branch} data-open={open} data-active={active} data-major={parentDepth === 3}>
      <button id={`node-${node.id}`} type="button" className={styles.branchButton}
        aria-expanded={open} aria-controls={`children-${node.id}`} disabled={!ready} onClick={() => onToggle(node.id)}>
        {Icon && <span className={styles.areaIcon}><Icon size={20} aria-hidden="true" /></span>}
        <span className={styles.branchText}>
          <strong>{node.title}</strong>{parentDepth === 3 && <span>{node.description}</span>}
        </span>
        <small className={styles.nodeMeta}>{topicCount} topics</small>
        <ChevronDown className={styles.chevron} size={17} aria-hidden="true" />
      </button>
      <div id={`children-${node.id}`} hidden={!open}>
        {open && <ul className={styles.children} data-programming={node.id === "programming"} aria-label={`${node.title} topics`}>
          {node.children.map(child => (
            <li key={child.id} className={styles.child}>
              <RoadmapBranch node={child} state={state} path={path} ready={ready} onToggle={onToggle}/>
            </li>
          ))}
        </ul>}
      </div>
    </div>
  );
}
