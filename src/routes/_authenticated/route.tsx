// Pathless layout protecting every app screen. Client-only (the session
// lives in localStorage, which the server cannot read): the gate runs
// beforeLoad in the browser and redirects to /auth when there is no user.
import { createFileRoute, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  BarChart3,
  CalendarClock,
  Clock,
  ListChecks,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { storeNextPath } from "@/lib/auth-client";
import { useProfile } from "@/hooks/use-profile";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      storeNextPath(location.href);
      throw redirect({ to: "/auth" });
    }
  },
  component: AppShell,
});

const NAV_ITEMS = [
  { to: "/home", label: "Home", icon: Sparkles },
  { to: "/planner", label: "Planner", icon: CalendarClock },
  { to: "/tasks", label: "Tasks", icon: ListChecks },
  { to: "/insights", label: "Insights", icon: BarChart3 },
  { to: "/shared", label: "Shared", icon: Users },
  { to: "/settings", label: "Profile", icon: Settings },
] as const;

function AppShell() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: profile, isLoading } = useProfile();

  // First-run users are routed through onboarding once, then never again.
  useEffect(() => {
    if (!isLoading && profile && !profile.onboarding_completed && pathname !== "/onboarding") {
      void navigate({ to: "/onboarding", replace: true });
    }
  }, [isLoading, profile, pathname, navigate]);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Clock className="size-4" />
          </div>
          <span className="text-base font-extrabold tracking-tight">TimeWise AI</span>
        </div>
        <button
          type="button"
          aria-label="Settings"
          onClick={() => void navigate({ to: "/settings" })}
          className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <Settings className="size-5" />
        </button>
      </header>

      <main className="flex-1 px-4 pb-32 pt-4">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 py-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = pathname === to || pathname.startsWith(`${to}/`);
            return (
              <button
                key={to}
                type="button"
                onClick={() => void navigate({ to })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-12 flex-col items-center gap-0.5 rounded-lg px-1.5 py-1.5 text-[10px] font-semibold transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <Icon className="size-5" />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
