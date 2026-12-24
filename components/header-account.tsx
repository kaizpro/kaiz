"use client";

import Link from "@/components/navigation-link";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { logout } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/client";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { readHeaderAccount, type HeaderAccount } from "@/lib/auth/header-account";

function clearPractice() {
  if (process.env.NEXT_PUBLIC_KAIZ_PLAYGROUND_LOCAL_TEST !== "1") return;
  window.dispatchEvent(new Event("kaiz:signout"));
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith("kaiz:practice:v1:")) sessionStorage.removeItem(key);
    }
  } catch { /* Storage is disabled. */ }
}

const AccountContext = createContext<HeaderAccount>({ status: "pending" });
const canChangeProfile = (path: string) => path === "/onboarding" || path === "/settings/profile";

export function HeaderAccountProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [verified, setVerified] = useState<{ pathname: string; account: HeaderAccount }>();
  const member = useRef<{ token: string; pathname: string; account: HeaderAccount } | null>(null);

  useEffect(() => {
    if (!hasSupabaseEnv()) return;
    const client = createClient();
    let active = true;
    let revision = 0;
    let scheduled: ReturnType<typeof setTimeout>;
    async function refresh() {
      const current = ++revision;
      const isCurrent = () => active && current === revision;
      try {
        // The browser session only detects cookie changes. A new identity is
        // always verified by readHeaderAccount before showing member controls.
        const { data, error } = await client.auth.getSession();
        if (!isCurrent()) return;
        if (error) throw error;
        const token = data.session?.access_token;
        const previous = member.current;
        if (previous && token === previous.token && !canChangeProfile(previous.pathname) && !canChangeProfile(pathname)) {
          setVerified({ pathname, account: previous.account });
          return;
        }
        member.current = null;
        if (!token) {
          setVerified({ pathname, account: { status: "guest" } });
          return;
        }
        setVerified({ pathname, account: { status: "pending" } });
        const account = await readHeaderAccount(client);
        if (!isCurrent()) return;
        if (account.status === "member") member.current = { token, pathname, account };
        setVerified({ pathname, account });
      } catch {
        if (!isCurrent()) return;
        member.current = null;
        setVerified({ pathname, account: { status: "unavailable" } });
      }
    }
    function schedule() {
      // Leave the Supabase Auth callback/lock before making async Auth calls.
      // Coalesce INITIAL_SESSION and the initial read; no polling or /api/me.
      revision++;
      clearTimeout(scheduled);
      scheduled = setTimeout(() => { void refresh(); }, 0);
    }
    const { data: { subscription } } = client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        clearPractice();
        revision++;
        clearTimeout(scheduled);
        member.current = null;
        if (active) setVerified({ pathname, account: { status: "guest" } });
      } else {
        if (event === "USER_UPDATED") member.current = null;
        schedule();
      }
    });
    schedule();
    return () => { active = false; revision++; clearTimeout(scheduled); subscription.unsubscribe(); };
  }, [pathname]);

  // Login can redirect before the browser verifies the new session. An old
  // guest result must not carry over to the destination's personalized UI.
  const account = verified?.account.status === "member" || verified?.pathname === pathname
    ? verified.account : { status: "pending" } as const;
  return <AccountContext.Provider value={account}>{children}</AccountContext.Provider>;
}

export function HeaderAccountControls() {
  const account = useContext(AccountContext);
  if (account.status === "member") return <>
    <Link href="/dashboard" prefetch={false} className="min-h-9 px-2 py-2 text-xs font-semibold text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">My learning</Link>
    <Button asChild size="sm" variant="outline"><Link prefetch={false} href={account.username ? `/u/${encodeURIComponent(account.username)}` : "/onboarding"}>{account.username ? "Profile" : "Finish profile"}</Link></Button>
    <form action={logout} onSubmit={clearPractice}><Button size="sm" variant="ghost">Sign out</Button></form>
  </>;
  // Neutral, useful without JS and during network failures. Never render one
  // visitor's account into the shared HTML, including for signed-in requests.
  return <Button asChild size="sm"><Link prefetch={false} href={account.status === "guest" ? "/auth/login" : "/dashboard"}>{account.status === "guest" ? "Sign in" : "Account"}</Link></Button>;
}
