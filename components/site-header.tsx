import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeaderAccountControls } from "@/components/header-account";
import { MainNav, MobileNav } from "@/components/main-nav";

export function SiteHeader() {
  return <header className="atlas-header">
    <div className="atlas-bar">
      <Link href="/" prefetch={false} className="atlas-brand"><span aria-hidden="true">K</span> KAIZ<span className="sr-only"> home</span></Link>
      <MainNav/>
      <div className="atlas-tools"><ThemeToggle/><HeaderAccountControls/><MobileNav/></div>
    </div>
  </header>;
}
