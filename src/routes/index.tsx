import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  // No og:image here: the comment below is intentional — hosting injects the
  // project's social preview when the page ships no og:image of its own.
  head: () => ({
    meta: [
      { title: "TimeWise AI — Your smart daily planner" },
      {
        name: "description",
        content:
          "Plan your day around your energy and free time. Schedule tasks, catch conflicts before they happen, and see where your hours go.",
      },
      { property: "og:title", content: "TimeWise AI — Your smart daily planner" },
      {
        property: "og:description",
        content:
          "Plan your day around your energy and free time. Schedule tasks, catch conflicts, and see where your hours go.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setSignedIn(!!data.user);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Clock className="size-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight">TimeWise AI</span>
        </div>
        <Link
          to={signedIn ? "/home" : "/auth"}
          className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {signedIn ? "Open app" : "Sign in"}
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pb-16">
        <section className="pt-10 text-center sm:pt-20">
          <span className="cat-chip cat-personal mx-auto mb-4">
            <Sparkles className="size-3" />
            Smart planning, built around you
          </span>
          <h1 className="mx-auto max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Your day, planned around{" "}
            <span className="text-primary">your energy</span> and free time.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
            TimeWise AI schedules tasks into your real waking hours, warns you
            before plans collide, and shows exactly where your time goes.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/auth"
              className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-6 py-3 text-base font-semibold text-primary-foreground shadow-card transition-colors hover:bg-primary/90 sm:w-auto"
            >
              Get started free
            </Link>
            <Link
              to="/auth"
              className="inline-flex w-full items-center justify-center rounded-xl border border-border bg-card px-6 py-3 text-base font-semibold text-foreground transition-colors hover:bg-accent sm:w-auto"
            >
              I already have an account
            </Link>
          </div>
        </section>

        <section className="mt-14 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: CalendarClock,
              title: "Daily planner",
              body: "See your whole day on a timeline, with the free gaps between commitments highlighted so nothing is wasted.",
            },
            {
              icon: ShieldCheck,
              title: "Conflict alerts",
              body: "Overlapping plans are caught before you commit — you always decide, TimeWise never silently moves tasks.",
            },
            {
              icon: CheckCircle2,
              title: "Stay on track",
              body: "Deadlines, overdue work, and a live completion score keep the day honest without nagging you.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="card-surface p-5 text-left">
              <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                <Icon className="size-5" />
              </div>
              <h2 className="mt-3 text-base font-bold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} TimeWise AI · Phase 1 prototype
      </footer>
    </div>
  );
}
