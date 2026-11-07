// All tasks across a rolling window, grouped by day, with status filters.
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ListChecks, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TaskListItem } from "@/components/task-list-item";
import { TaskDialogs, useTaskDialogs } from "@/components/task-dialogs";
import { EmptyCard, ErrorCard, LoadingList } from "@/components/state-cards";
import { useProfile } from "@/hooks/use-profile";
import { useTasksRange, useUpdateTask } from "@/hooks/use-tasks";
import { isOverdue, sortTasks } from "@/lib/scheduling";
import { formatDayLabel, formatShortDate, todayISO, addDaysISO } from "@/lib/datetime";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";

const BACK_DAYS = 30;
const FORWARD_DAYS = 90;

type Filter = "all" | "pending" | "completed" | "overdue";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "To do" },
  { value: "completed", label: "Done" },
  { value: "overdue", label: "Overdue" },
];

export const Route = createFileRoute("/_authenticated/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks · TimeWise AI" },
      { name: "description", content: "All your tasks in one list, grouped by day." },
      { property: "og:title", content: "Tasks · TimeWise AI" },
      { property: "og:description", content: "All your tasks in one list, grouped by day." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TasksPage,
});

function TasksPage() {
  const today = todayISO();
  const now = useMemo(() => new Date(), []);
  const [filter, setFilter] = useState<Filter>("all");
  const { data: profile } = useProfile();
  const { data: tasks, isLoading, isError, refetch } = useTasksRange(
    addDaysISO(today, -BACK_DAYS),
    addDaysISO(today, FORWARD_DAYS),
  );
  const updateTask = useUpdateTask();
  const dialogs = useTaskDialogs();
  const [busyId, setBusyId] = useState<string | null>(null);

  const list = sortTasks(tasks ?? []);
  const filtered = list.filter((t) => {
    if (t.status === "cancelled") return false;
    if (filter === "all") return true;
    if (filter === "overdue") return isOverdue(t, now);
    return t.status === filter;
  });

  const groups: { date: string; tasks: Task[] }[] = [];
  for (const t of filtered) {
    const last = groups[groups.length - 1];
    if (last && last.date === t.scheduled_date) last.tasks.push(t);
    else groups.push({ date: t.scheduled_date, tasks: [t] });
  }

  const timeFormat = profile?.time_format ?? "12h";

  async function toggle(task: Task) {
    setBusyId(task.id);
    try {
      await updateTask.mutateAsync({
        id: task.id,
        patch: { status: task.status === "completed" ? "pending" : "completed" },
      });
    } catch {
      toast.error("Couldn't update the task. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold tracking-tight">All tasks</h1>
        <Button size="sm" onClick={() => dialogs.openCreate()}>
          <Plus className="size-4" /> Add task
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={cn(
              "rounded-full border border-border px-3 py-1 text-xs font-semibold transition-colors",
              filter === value
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading && <LoadingList rows={5} />}
      {isError && <ErrorCard what="your tasks" onRetry={() => void refetch()} />}

      {!isLoading && !isError && filtered.length === 0 && (
        <EmptyCard
          icon={ListChecks}
          title={filter === "all" ? "No tasks yet" : `Nothing ${filter === "pending" ? "to do" : filter}`}
          body={
            filter === "all"
              ? "Your list is empty. Add a task and it will show up here, the dashboard, and the planner."
              : "No tasks match this filter right now."
          }
          action={
            filter === "all" ? (
              <Button onClick={() => dialogs.openCreate()}>Add a task</Button>
            ) : undefined
          }
        />
      )}

      {!isLoading &&
        !isError &&
        groups.map(({ date, tasks: dayTasks }) => (
          <section key={date} className="space-y-2">
            <div className="flex items-baseline gap-2 px-1">
              <h2 className="text-sm font-bold">{formatDayLabel(date)}</h2>
              <span className="text-xs text-muted-foreground">{formatShortDate(date)}</span>
            </div>
            {dayTasks.map((task) => (
              <TaskListItem
                key={task.id}
                task={task}
                timeFormat={timeFormat}
                now={now}
                busy={busyId === task.id}
                onToggleStatus={(t) => void toggle(t)}
                onEdit={dialogs.openEdit}
                onPostpone={dialogs.setPostponing}
                onDelete={dialogs.setDeleting}
                onOpenDetails={dialogs.setDetails}
              />
            ))}
          </section>
        ))}

      <TaskDialogs state={dialogs} existingTasks={tasks ?? []} profile={profile ?? null} />
    </div>
  );
}

