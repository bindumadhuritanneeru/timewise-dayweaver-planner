// Well-designed "coming soon" screen for Phase 2+ features. Never pretends a
// feature works — it says so plainly.
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ComingSoon({
  icon: Icon,
  title,
  description,
  footer,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  footer?: ReactNode;
}) {
  return (
    <div className="card-surface mt-8 p-8 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-secondary">
        <Icon className="size-7 text-secondary-foreground" />
      </div>
      <h1 className="mt-4 text-xl font-extrabold">{title}</h1>
      <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">{description}</p>
      <span className="cat-chip cat-personal mx-auto mt-4">Coming soon</span>
      {footer}
      <div className="mt-6">
        <Button asChild variant="outline">
          <Link to="/home">
            <ArrowLeft className="size-4" /> Back to home
          </Link>
        </Button>
      </div>
    </div>
  );
}
