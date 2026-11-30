"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { ArrowRight, Braces, ChevronDown, Sigma } from "lucide-react";
import { getChildren, getNode, getPath, getTopics, stages, type CurriculumNode, type TrackId } from "@/lib/learning/curriculum";
import { readRoadmapState, roadmapHref, toggleBranch, type RoadmapState } from "@/lib/learning/navigation";
import { RoadmapBranch } from "./roadmap-branch";
import { ProductIllustration } from "@/components/product/page-hero";
import styles from "./learning.module.css";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function LearningRoadmap() {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const query = useSearchParams();
  const parsed = readRoadmapState(query);
  const trackId = parsed.track ?? "coding-ai";
  const state = { ...parsed, track: trackId };
  const track = getNode(trackId)!;
  const path = state.topic ? getPath(state.topic).map(node => node.id) : [];
  const branchHistory = useRef<Partial<Record<TrackId, RoadmapState>>>({});
  const mobileGuide = useRef<HTMLDetailsElement>(null);
  const otherId = trackId === "coding-ai" ? "mathematics" : "coding-ai";
  const other = getNode(otherId)!;
  const areas = getChildren(trackId);
  const branches = getChildren("kaiz-learning");

  function areaLinks(items: readonly CurriculumNode[], closeGuide = false) {
    return items.map(area => {
      const branch = area.track!;
      const current = branch === trackId;
      const target = current ? state : { track: branch, open: [], topic: null };
      const hash = `#node-${area.id}`;
      return <a key={area.id} href={roadmapHref(expandArea(area.id, target)) + hash}
        data-open={state.open.includes(area.id)} aria-current={path.includes(area.id) ? "location" : undefined}
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          if (!current) branchHistory.current[trackId] = state;
          const previous = current ? state : branchHistory.current[branch] ?? target;
          update(expandArea(area.id, previous), hash);
          if (closeGuide && mobileGuide.current) mobileGuide.current.open = false;
          if (current) focusNode(area.id);
        }}>
        <span className={styles.navDot} aria-hidden="true"/>
        {area.title}
        {state.open.includes(area.id) && <span className={styles.srOnly}> (expanded)</span>}
      </a>;
    });
  }

  function focusNode(id: string) {
    const element = document.getElementById(`node-${id}`);
    if (element) {
      element.scrollIntoView({ block: "center", behavior: "instant" });
      element.focus({ preventScroll: true });
    }
  }

  useEffect(() => {
    const id = window.location.hash.match(/^#node-([a-z0-9-]+)$/)?.[1];
    if (id && getNode(id)?.track === trackId) focusNode(id);
  }, [query, trackId]);

  // Retain the static route and use native history for deep links and Back.
  function update(next: RoadmapState, hash = "") {
    const href = roadmapHref(next) + hash;
    if (href !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.pushState(null, "", href);
    }
  }

  function expandArea(id: string, previous: RoadmapState) {
    return previous.open.includes(id) ? previous : toggleBranch(previous, id);
  }

  function selectTrack(id: TrackId) {
    if (id === trackId) return;
    branchHistory.current[trackId] = state;
    update(branchHistory.current[id] ?? { track: id, open: [], topic: null });
  }

  return (
    <div id="roadmap" tabIndex={-1} className={styles.board} aria-busy={!ready}>
      <aside className={styles.guide} aria-label="Curriculum areas">
        {branches.map(entry => (
          <section key={entry.id}>
            <h2>{entry.title}</h2>
            <p>{getTopics(entry.id as TrackId).length} topics · {entry.children.length} areas</p>
            <nav aria-label={`${entry.title} areas`} className={styles.areaNav}>{areaLinks(getChildren(entry.id))}</nav>
          </section>
        ))}
      </aside>
      <div className={styles.tracks} role="group" aria-label="Curriculum branches">
        {branches.map(entry => {
          const selected = entry.id === trackId;
          const Icon = entry.id === "coding-ai" ? Braces : Sigma;
          return (
            <button key={entry.id} id={`track-${entry.id}`} type="button" className={styles.trackButton} aria-pressed={selected}
              aria-controls="track-content" disabled={!ready} onClick={() => selectTrack(entry.id as TrackId)}>
              <span className={styles.trackIcon}><Icon size={21} aria-hidden="true"/></span>
              <span className={styles.trackLabel}><strong>{entry.title}</strong><span className={styles.trackDescription}>{entry.description}</span><span>{getTopics(entry.id as TrackId).length} topics · {entry.children.length} areas</span></span>
              <ArrowRight className={styles.trackArrow} size={18} aria-hidden="true"/>
            </button>
          );
        })}
      </div>
      <div className={styles.layout}>
        <details className={styles.mobileGuide} ref={mobileGuide}>
          <summary>Jump to a learning area <ChevronDown size={16} aria-hidden="true"/></summary>
          <nav aria-label="Jump to learning area" className={styles.areaNav}>{areaLinks(areas, true)}</nav>
        </details>
        <div id="track-content" className={styles.path} key={trackId}>
          <div className={styles.pathHeader}>
            <div><h2>{track.title}</h2><p>{areas.length} learning areas · Explore in any order</p></div>
            <button type="button" className={styles.quietButton} disabled={!ready || !state.open.length}
              onClick={() => update({ ...state, open: [] })}>Collapse branches</button>
          </div>
          <div className={styles.pathBody}>
            <div className={styles.journey}>
              {stages[trackId].map(stage => (
                <section className={styles.stage} key={stage.label} aria-label={stage.label}>
                  <h3 className={styles.stageLabel}>{stage.label}</h3>
                  <ul className={styles.fork}>{stage.areas.map(id => (
                    <li className={styles.limb} key={id}>
                      <RoadmapBranch node={getNode(id)!} state={state} path={path} ready={ready}
                        onToggle={branchId => update(toggleBranch(state, branchId))}/>
                    </li>
                  ))}</ul>
                </section>
              ))}
            </div>
            <aside className={styles.branchPreview} aria-label={`Explore ${other.title}`}>
              <ProductIllustration motif="tree"/>
              <h3>{other.title}</h3>
              <p>{other.description}</p>
              <nav aria-label={`${other.title} preview`} className={styles.areaNav}>{areaLinks(getChildren(otherId))}</nav>
              <button type="button" disabled={!ready} onClick={() => {
                selectTrack(otherId);
                document.getElementById(`track-${otherId}`)?.focus();
              }}>
                Explore {other.title} <ArrowRight size={16} aria-hidden="true"/>
              </button>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
