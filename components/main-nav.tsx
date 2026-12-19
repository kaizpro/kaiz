"use client";
import NextLink from "@/components/navigation-link";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [["Learn", "/learn"], ["Roadmaps", "/roadmaps"], ["Practice", "/problems"], ["Olympiads", "/competitions"], ["Community", "/discussions"]] as const;
const otherLinks = [["Leaderboards", "/leaderboards"], ["Personal AI Strategist", "/strategist"]] as const;
const isActive = (path: string, href: string) => path === href || path.startsWith(`${href}/`)
  || (href === "/roadmaps" && (path === "/start" || path.startsWith("/start/")))
  || (href === "/leaderboards" && path === "/leaderboard");

// Only the static Learn index can prefetch from the shared header. Other
// destinations can run the Auth proxy, even during a speculative RSC request.
function headerPrefetch(pathname: string, href: string) {
  return href === "/learn" && !isActive(pathname, "/learn") ? undefined : false;
}

function primaryDestination(pathname: string) {
  return links.find(([, href]) => isActive(pathname, href))?.[1]
    ?? (isActive(pathname, "/leaderboards") ? "/competitions" : undefined);
}

export function MainNav() {
  const pathname = usePathname();
  const activeHref = primaryDestination(pathname);
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const line = indicatorRef.current;
    const active = nav?.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
    if (!nav || !line || !active) return;

    const align = () => {
      const bounds = active.getBoundingClientRect();
      line.style.transform = `translateX(${bounds.left - nav.getBoundingClientRect().left}px)`;
      line.style.width = `${bounds.width}px`;
    };
    align();
    // A font swap or text zoom can change the width of any preceding link.
    const observer = new ResizeObserver(align);
    for (const link of nav.querySelectorAll("a")) observer.observe(link);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [activeHref]);

  return <nav ref={navRef} className="atlas-primary" aria-label="Primary navigation">
    {links.map(([label, href]) => <NextLink prefetch={headerPrefetch(pathname, href)} aria-current={href === activeHref ? "page" : undefined} href={href} key={href}>{label}</NextLink>)}
    {activeHref && <span ref={indicatorRef} aria-hidden="true" className="atlas-nav-indicator"/>}
  </nav>;
}

export function MobileNav({ account }: { account?: ReactNode }) {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const menu = menuRef.current;
    const header = menu?.closest("header");
    if (!menu || !header) return;
    // Text zoom can make the header several lines tall. Reserve its actual
    // height rather than assuming a fixed header, including on mobile browsers.
    const updateHeight = () => {
      const viewport = window.visualViewport;
      const bottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      menu.style.setProperty("--menu-height", `${Math.max(0, Math.floor(bottom - header.getBoundingClientRect().bottom - 8))}px`);
    };
    const observer = new ResizeObserver(updateHeight);
    observer.observe(header);
    menu.addEventListener("toggle", updateHeight);
    window.addEventListener("resize", updateHeight);
    window.visualViewport?.addEventListener("resize", updateHeight);
    window.visualViewport?.addEventListener("scroll", updateHeight);
    updateHeight();
    return () => {
      observer.disconnect();
      menu.removeEventListener("toggle", updateHeight);
      window.removeEventListener("resize", updateHeight);
      window.visualViewport?.removeEventListener("resize", updateHeight);
      window.visualViewport?.removeEventListener("scroll", updateHeight);
    };
  }, [pathname]);
  const active = otherLinks.find(([, href]) => isActive(pathname, href))?.[1] ?? primaryDestination(pathname);
  return <details ref={menuRef} key={pathname} className="atlas-menu" onKeyDown={event => {
    if (event.key !== "Escape" || !event.currentTarget.open) return;
    event.preventDefault();
    event.currentTarget.open = false;
    event.currentTarget.querySelector("summary")?.focus();
  }}>
    <summary aria-label="More navigation"><Menu className="size-4" aria-hidden="true"/></summary>
    <div className="atlas-menu-panel">
      <nav aria-label="More destinations">
        {[...links, ...otherLinks].map(([label, href]) => {
          const primary = links.some(([, destination]) => destination === href);
          return <NextLink prefetch={headerPrefetch(pathname, href)} aria-current={href === active ? "page" : undefined} className={cn(primary && "atlas-menu-primary")}
            href={href} key={href} onClick={() => { if (menuRef.current) menuRef.current.open = false; }}>{label}</NextLink>;
        })}
      </nav>
      <div className="atlas-menu-account" aria-label="Account controls" role="group">{account}</div>
    </div>
  </details>;
}
