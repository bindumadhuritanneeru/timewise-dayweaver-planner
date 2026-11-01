// Shared loading / error / empty cards used by the task screens.
import type { ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingList({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading tasks">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function ErrorCard({ onRetry, what }: { onRetry: () => void; what: string }) {
  return (
    <div className="card-surface p-6 text-center" role="alert">
      <p className="text-sm font-semibold">Couldn't load {what}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Check your connection and try again.
      </p>
      <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
        <RotateCcw className="size-4" /> Retry
      </Button>
    </div>
  );
}

export function EmptyCard({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  action?: ReactNode | undefined;
}) {
  return (
    <div className="card-surface p-8 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary">
        <Icon className="size-6 text-secondary-foreground" />
      </div>
      <h2 className="mt-3 text-base font-bold">{title}</h2>
      <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
