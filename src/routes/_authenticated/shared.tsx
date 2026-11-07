// Shared reminders: Phase 2 feature — clearly labelled as coming soon.
import { createFileRoute } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const Route = createFileRoute("/_authenticated/shared")({
  head: () => ({
    meta: [
      { title: "Shared · TimeWise AI" },
      { name: "description", content: "Shared reminders and group tasks are coming in a later phase." },
      { property: "og:title", content: "Shared · TimeWise AI" },
      { property: "og:description", content: "Shared reminders and group tasks are coming in a later phase." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <ComingSoon
      icon={Users}
      title="Shared reminders"
      description="Plan together: shared reminders, group tasks, and household lists arrive in a later phase."
    />
  ),
});
