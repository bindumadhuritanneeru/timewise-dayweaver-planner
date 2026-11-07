// Dashboard: today's plan, live completion stats, next task, quick actions.
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CalendarPlus, Plus, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { TaskListItem } from "@/components/task-list-item";
import { TaskDialogs, useTaskDialogs } from "@/components/task-dialogs";
import { RoutineDialog } from "@/components/routine-dialog";
import { EmptyCard, ErrorCard, LoadingList } from "@/components/state-cards";
import { useProfile } from "@/hooks/use-profile";
import { useTasksRange, useUpdateTask } from "@/hooks/use-tasks";
import { computeStats, sortTasks, upcomingTasks } from "@/lib/scheduling";
import { categoryLabel } from "@/lib/constants";
import {
  formatDayLabel,
  formatFullDate,
  formatTime,
  greetingForHour,
  todayISO,
} from "@/lib/datetime";
import type { Task } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({
    meta: [
      { title: "Today · TimeWise AI" },
      { name: "description", content: "Your daily plan, progress, and next task." },
      { property: "og:title", content: "Today · TimeWise AI" },
      { property: "og:description", content: "Your daily plan, progress, and next task." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const today = todayISO();
  const now = useMemo(() => new Date(), []);
  const { data: profile } = useProfile();
  const { data: tasks, isLoading, isError, refetch } = useTasksRange(today, today);
  const updateTask = useUpdateTask();
  const dialogs = useTaskDialogs();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [routineOpen, setRoutineOpen] = useState(false);

  const list = sortTasks(tasks ?? []);
  const stats = computeStats(tasks ?? [], now);
  const next = upcomingTasks(tasks ?? [], now, 1)[0] ?? null;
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
      <section>
        <p className="text-sm text-muted-foreground">
          {greetingForHour(now.getHours())}
          {profile?.display_name ? `, ${profile.display_name}` : ""}
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight">{formatFullDate(today)}</h1>
      </section>

      <section className="card-surface p-4">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-bold">Today's progress</p>
          <p className="text-2xl font-extrabold text-primary">{stats.completionPct}%</p>
        </div>
        <Progress value={stats.completionPct} className="mt-2" />
        <p className="mt-2 text-xs text-muted-foreground">
          {stats.completed} of {stats.total} done · {stats.pending} pending
          {stats.overdue > 0 ? ` · ${stats.overdue} overdue` : ""}
        </p>
      </section>

      {next && (
        <section className="card-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Next up
          </p>
          <div className="mt-1 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-base font-bold">{next.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatDayLabel(next.scheduled_date)} · {formatTime(next.start_time, timeFormat)} –{" "}
                {formatTime(next.end_time, timeFormat)} · {categoryLabel(next.category)}
              </p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => void toggle(next)}>
              Mark done
            </Button>
          </div>
        </section>
      )}

      <section className="space-y-2 pt-1">
        <h2 className="text-base font-bold">Today's plan</h2>

        {isLoading && <LoadingList />}
        {isError && <ErrorCard what="today's plan" onRetry={() => void refetch()} />}

        {!isLoading && !isError && list.length === 0 && (
          <EmptyCard
            icon={CalendarPlus}
            title="No plans for today yet"
            body="Add your first task and TimeWise will keep the day in order — conflicts included."
            action={
              <div className="flex flex-col gap-2 min-[380px]:flex-row">
                <Button onClick={() => dialogs.openCreate({ scheduled_date: today })}>
                  Add a task
                </Button>
                <Button variant="outline" onClick={() => setRoutineOpen(true)}>
                  <Wand2 className="size-4" /> Set up a daily routine
                </Button>
              </div>
            }
          />
        )}

        {list.map((task) => (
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

      <button
        type="button"
        aria-label="Add task"
        onClick={() => dialogs.openCreate({ scheduled_date: today })}
        className="fixed bottom-24 right-4 z-30 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-card transition-transform hover:scale-105 active:scale-95"
      >
        <Plus className="size-6" />
      </button>

      <TaskDialogs state={dialogs} existingTasks={tasks ?? []} profile={profile ?? null} />
      <RoutineDialog
        open={routineOpen}
        onOpenChange={setRoutineOpen}
        profile={profile ?? null}
        existingTasks={tasks ?? []}
        date={today}
      />
    </div>
  );
}
