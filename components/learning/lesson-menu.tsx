"use client";
import { useLayoutEffect, useState } from "react";
import { ChevronDown, List } from "lucide-react";
import s from "./study.module.css";

export function LessonMenu() {
  const [expanded, setExpanded] = useState(false);
  useLayoutEffect(() => {
    // Reveal late modules on short screens without moving the reading pane.
    const menu = document.getElementById("lesson-menu");
    const sidebar = menu?.parentElement;
    const active = menu?.querySelector('a[aria-current="page"]');
    if (!menu || !sidebar || !active) return;
    const reveal = () => {
      if (sidebar.scrollHeight <= sidebar.clientHeight) return;
      const row = active.getBoundingClientRect();
      const panel = sidebar.getBoundingClientRect();
      if (row.bottom > panel.bottom || row.top < panel.top) {
        sidebar.scrollTop += row.top - panel.top - (panel.height - row.height) / 2;
      }
    };
    reveal();
    // Progress and fonts can change the row positions after hydration.
    // Once the reader interacts with the list, leave scrolling to them.
    const resize = new ResizeObserver(reveal);
    resize.observe(menu);
    const events = ["pointerdown", "keydown", "wheel"];
    const stop = () => {
      resize.disconnect();
      for (const name of events) sidebar.removeEventListener(name, stop);
    };
    for (const name of events) sidebar.addEventListener(name, stop, { passive: true });
    return stop;
  }, []);
  return <button type="button" className={s.menu} aria-expanded={expanded} aria-controls="lesson-menu" onClick={() => setExpanded(!expanded)}>
    <List size={19} aria-hidden="true"/>Lessons<ChevronDown size={18} aria-hidden="true"/>
  </button>;
}
