"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";

export function RouteContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const mainRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (pathname === previousPath.current) return;
    previousPath.current = pathname;
    const main = mainRef.current;
    const motion = window.matchMedia("(width > 900px) and (prefers-reduced-motion: no-preference)");
    if (!main || !motion.matches) return;

    // CSS waits for a streamed page to replace its loading boundary.
    main.dataset.routeEnter = "";
    const arrival = main.getAnimations().find(animation =>
      animation instanceof CSSAnimation && animation.animationName === "atlas-page-enter"
    );
    if (arrival) arrival.currentTime = 0;

    const clear = () => { delete main.dataset.routeEnter; };
    motion.addEventListener("change", clear);
    return () => {
      motion.removeEventListener("change", clear);
      clear();
    };
  }, [pathname]);

  return <main ref={mainRef} className="min-h-[calc(100vh-9rem)]" onAnimationEnd={event => {
    if (event.target === event.currentTarget && event.animationName === "atlas-page-enter") {
      delete event.currentTarget.dataset.routeEnter;
    }
  }}>{children}</main>;
}
