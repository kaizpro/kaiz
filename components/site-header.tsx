import Link from "@/components/navigation-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeaderAccountControls, HeaderAccountProvider } from "@/components/header-account";
import { MainNav, MobileNav } from "@/components/main-nav";

export function SiteHeader() {
  return <header className="atlas-header">
    <HeaderAccountProvider>
      <div className="atlas-bar">
        <Link href="/" prefetch={false} className="atlas-brand"><span aria-hidden="true">K</span> KAIZ<span className="sr-only"> home</span></Link>
        <MainNav/>
        <div className="atlas-tools">
          <ThemeToggle/>
          <div className="atlas-inline-account"><HeaderAccountControls/></div>
          <MobileNav account={<HeaderAccountControls/>}/>
        </div>
      </div>
    </HeaderAccountProvider>
  </header>;
}
