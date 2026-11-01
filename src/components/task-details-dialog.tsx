// Full task details with actions: complete/reopen, postpone, edit, delete.
import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  categoryClass,
  categoryIcon,
  categoryLabel,
  ENERGY_LABELS,
  PRIORITY_LABELS,
  RECURRENCE_LABELS,
} from "@/lib/constants";
import { durationBetween, formatDayLabel, formatDuration, formatFullDate, formatTime } from "@/lib/datetime";
import { taskIndicator, type TaskIndicator } from "@/lib/scheduling";
import { useUpdateTask } from "@/hooks/use-tasks";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<TaskIndicator | "cancelled", string> = {
  completed: "Completed",
  overdue: "Overdue",
  "in-progress": "In progress",
  upcoming: "Upcoming",
  cancelled: "Cancelled",
};

const STATUS_CLASS: Record<TaskIndicator | "cancelled", string> = {
  completed: "status-completed",
  overdue: "status-overdue",
  "in-progress": "status-upcoming",
  upcoming: "status-upcoming",
  cancelled: "status-overdue",
};

export interface TaskDetailsDialogProps {
  task: Task | null;
  onOpenChange: (open: boolean) => void;
  timeFormat: "12h" | "24h";
  onEdit: (task: Task) => void;
  onPostpone: (task: Task) => void;
  onDelete: (task: Task) => void;
}

/** Chip key for a task's live status; derived tasks (pending) resolve to
 * their time-based indicator. */
function statusKey(task: Task): TaskIndicator | "cancelled" {
  return task.status === "cancelled" ? "cancelled" : taskIndicator(task);
}

export function TaskDetailsDialog({
  task,
  onOpenChange,
  timeFormat,
  onEdit,
  onPostpone,
  onDelete,
}: TaskDetailsDialogProps) {
  const updateTask = useUpdateTask();
  const [busy, setBusy] = useState(false);
  const done = task?.status === "completed";
  const Icon = task ? categoryIcon(task.category) : null;

  async function toggle() {
    if (!task) return;
    setBusy(true);
    try {
      await updateTask.mutateAsync({
        id: task.id,
        patch: { status: done ? "pending" : "completed" },
      });
      toast.success(done ? "Task reopened" : "Task completed");
      onOpenChange(false);
    } catch {
      toast.error("Couldn't update the task. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={!!task} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        {task && (
          <>
            <DialogHeader>
              <DialogTitle className="pr-6">{task.title}</DialogTitle>
              <DialogDescription className="sr-only">Task details and actions.</DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className={cn("cat-chip", categoryClass(task.category))}>
                  {Icon && <Icon className="size-3" />}
                  {categoryLabel(task.category)}
                </span>
                <span className={cn("cat-chip", STATUS_CLASS[statusKey(task)])}>
                  {STATUS_LABEL[statusKey(task)]}
                </span>
              </div>

              <div className="space-y-1.5 text-sm">
                <Row
                  label="When"
                  value={`${formatFullDate(task.scheduled_date)} · ${formatTime(
                    task.start_time,
                    timeFormat,
                  )} – ${formatTime(task.end_time, timeFormat)} (${formatDuration(
                    Math.max(0, durationBetween(task.start_time, task.end_time)),
                  )})`}
                />
                <Row label="Priority" value={`${PRIORITY_LABELS[task.priority]} priority`} />
                <Row label="Energy" value={ENERGY_LABELS[task.energy]} />
                <Row label="Repeats" value={RECURRENCE_LABELS[task.recurrence]} />
                {task.deadline_date && (
                  <Row
                    label="Deadline"
                    value={`${formatFullDate(task.deadline_date)} (${formatDayLabel(task.deadline_date)})`}
                  />
                )}
                {task.description && <Row label="Description" value={task.description} />}
                {task.notes && <Row label="Notes" value={task.notes} />}
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => void toggle()} disabled={busy}>
                  {done ? "Reopen" : "Mark done"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    onPostpone(task);
                  }}
                >
                  Postpone
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    onEdit(task);
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="outline"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    onOpenChange(false);
                    onDelete(task);
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span className="w-24 shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="min-w-0 break-words">{value}</span>
    </div>
  );
}
