// Insights: Phase 2 feature — clearly labelled as coming soon, not a
// pretend dashboard.
import { createFileRoute } from "@tanstack/react-router";
import { BarChart3 } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const Route = createFileRoute("/_authenticated/insights")({
  head: () => ({
    meta: [
      { title: "Insights · TimeWise AI" },
      { name: "description", content: "Progress insights are coming in a later phase." },
      { property: "og:title", content: "Insights · TimeWise AI" },
      { property: "og:description", content: "Progress insights are coming in a later phase." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ComingSoon
      icon={BarChart3}
      title="Insights"
      description="A progress dashboard with trends, streaks, and where your hours actually go. Every task you plan now builds the history these insights will use."
    />
  ),
});
