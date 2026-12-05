"use client";

import { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";

export function LinkPending() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return createPortal(<span className="kaiz-navigation-pending" role="status">
    <span className="sr-only">Opening page…</span>
  </span>, document.body);
}
