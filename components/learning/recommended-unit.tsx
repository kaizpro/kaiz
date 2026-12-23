"use client";

import { useEffect, useRef } from "react";

export function RecommendedUnit() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const disclosure = marker.current?.closest<HTMLDetailsElement>("[data-curriculum-module]");
    const list = disclosure?.parentElement;
    if (disclosure && list && !list.contains(document.activeElement)) disclosure.open = true;
  }, []);

  return <span ref={marker} data-recommended-unit hidden aria-hidden="true"/>;
}
