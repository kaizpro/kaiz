"use client";
import { useState } from "react";
import { ChevronDown, List } from "lucide-react";
import s from "./study.module.css";

export function LessonMenu() {
  const [expanded, setExpanded] = useState(false);
  return <button type="button" className={s.menu} aria-expanded={expanded} aria-controls="lesson-menu" onClick={() => setExpanded(!expanded)}>
    <List size={19} aria-hidden="true"/>Lessons<ChevronDown size={18} aria-hidden="true"/>
  </button>;
}
