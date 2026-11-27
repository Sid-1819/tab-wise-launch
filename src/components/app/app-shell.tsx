import Link from "next/link";

import { Logo } from "@/components/site/logo";
import { ThemeSwitcher } from "@/components/theme-switcher";

/** Chrome for everything under /app. No account: data comes from your own extension. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-hairline/70 bg-background/70 backdrop-blur-md">
        <div className="container-prose flex h-14 items-center justify-between gap-3">
          <Link href="/app" className="flex items-center gap-3">
            <Logo className="h-7 w-auto" />
            <span className="hidden text-sm text-muted-foreground sm:inline">Workspaces</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
              Back to site
            </Link>
            <ThemeSwitcher />
          </div>
        </div>
      </header>
      <main className="container-prose py-8 md:py-12">{children}</main>
    </div>
  );
}
