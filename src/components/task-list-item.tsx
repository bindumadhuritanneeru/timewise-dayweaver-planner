// One task row, shared by the dashboard, planner, and tasks screens.
import { Check, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categoryIcon, categoryLabel, categoryClass, PRIORITY_LABELS } from "@/lib/constants";
import { deadlineStatus, taskIndicator } from "@/lib/scheduling";
import { formatDuration, formatTime } from "@/lib/datetime";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface TaskListItemProps {
  task: Task;
  timeFormat: "12h" | "24h";
  now?: Date | undefined;
  busy?: boolean;
  onToggleStatus: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

const INDICATOR_TEXT: Record<string, string> = {
  "in-progress": "In progress",
  overdue: "Overdue",
};

export function TaskListItem({
  task,
  timeFormat,
  now,
  busy,
  onToggleStatus,
  onEdit,
  onDelete,
}: TaskListItemProps) {
  const indicator = taskIndicator(task, now);
  const done = task.status === "completed";
  const deadline = deadlineStatus(task, now);
  const Icon = categoryIcon(task.category);
  const duration = formatDuration(
    Math.max(0, (Number(task.end_time.slice(0, 2)) * 60 + Number(task.end_time.slice(3))) -
      (Number(task.start_time.slice(0, 2)) * 60 + Number(task.start_time.slice(3)))),
  );

  return (
    <div
      className={cn(
        "card-surface flex items-start gap-3 p-3",
        done && "opacity-70",
      )}
    >
      <button
        type="button"
        aria-label={done ? "Mark as not done" : "Mark as done"}
        disabled={busy}
        onClick={() => onToggleStatus(task)}
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          done
            ? "border-success bg-success text-success-foreground"
            : "border-border text-transparent hover:border-primary",
        )}
      >
        <Check className="size-3.5" />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className={cn("truncate text-sm font-semibold", done && "line-through")}>
            {task.title}
          </p>
          <span className={cn("cat-chip", categoryClass(task.category))}>
            <Icon className="size-3" />
            {categoryLabel(task.category)}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {formatTime(task.start_time, timeFormat)} – {formatTime(task.end_time, timeFormat)}
          {" · "}
          {duration}
          {" · "}
          <span className={cn("prio-dot inline-block size-2 align-[-1px]", `prio-${task.priority}`)} />
          {" "}
          {PRIORITY_LABELS[task.priority]} priority
        </p>
        {(indicator === "in-progress" || indicator === "overdue") && !done && (
          <p
            className={cn(
              "mt-1 text-[11px] font-bold",
              indicator === "overdue" ? "status-overdue" : "status-upcoming",
            )}
          >
            {INDICATOR_TEXT[indicator]}
          </p>
        )}
        {deadline && (
          <p
            className={cn(
              "mt-1 text-[11px] font-semibold",
              deadline === "overdue" ? "status-overdue" : "text-warning-foreground",
            )}
          >
            {deadline === "overdue" && "Deadline passed"}
            {deadline === "today" && "Deadline today"}
            {deadline === "soon" && "Deadline soon"}
          </p>
        )}
      </div>

      <div className="flex shrink-0 gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Edit ${task.title}`}
          onClick={() => onEdit(task)}
          className="size-8 text-muted-foreground"
        >
          <Pencil className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete ${task.title}`}
          onClick={() => onDelete(task)}
          className="size-8 text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}
