// Planner: a day timeline and a week overview over the same saved tasks.
// Free gaps come from the scheduling service and are one tap from a task.
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TaskListItem } from "@/components/task-list-item";
import { TaskDialogs, useTaskDialogs } from "@/components/task-dialogs";
import { ErrorCard, LoadingList } from "@/components/state-cards";
import { useProfile } from "@/hooks/use-profile";
import { useTasksRange, useUpdateTask } from "@/hooks/use-tasks";
import {
  computeStats,
  dailyCapacity,
  freeIntervals,
  sortTasks,
  taskIndicator,
  type DailyCapacity,
  type TaskIndicator,
} from "@/lib/scheduling";
import {
  addDaysISO,
  formatDayLabel,
  formatDuration,
  formatFullDate,
  formatShortDate,
  formatTime,
  formatWeekday,
  parseLocalDate,
  timeFromMinutes,
  todayISO,
} from "@/lib/datetime";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";

const DOT_CLASS: Record<TaskIndicator, string> = {
  completed: "bg-success",
  overdue: "bg-destructive",
  "in-progress": "bg-primary",
  upcoming: "bg-muted-foreground/50",
};

export const Route = createFileRoute("/_authenticated/planner")({
  head: () => ({
    meta: [
      { title: "Planner · TimeWise AI" },
      { name: "description", content: "Day and week view of your schedule." },
      { property: "og:title", content: "Planner · TimeWise AI" },
      { property: "og:description", content: "Day and week view of your schedule." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlannerPage,
});

function PlannerPage() {
  const [anchor, setAnchor] = useState(todayISO());
  const [view, setView] = useState<"day" | "week">("day");
  const now = useMemo(() => new Date(), []);
  const { data: profile } = useProfile();
  const { data: tasks, isLoading, isError, refetch } = useTasksRange(anchor, anchor);
  const updateTask = useUpdateTask();
  const dialogs = useTaskDialogs();
  const [busyId, setBusyId] = useState<string | null>(null);

  const list = sortTasks(tasks ?? []);
  const dayTasks = list.filter((t) => t.scheduled_date === anchor);
  const timeFormat = profile?.time_format ?? "12h";
  const capacity = profile
    ? dailyCapacity(dayTasks, {
        wakeUpTime: profile.wake_up_time,
        sleepTime: profile.sleep_time,
        availabilityMinutes: profile.daily_availability_minutes,
      })
    : null;

  const free = profile
    ? freeIntervals(anchor, list, {
        wakeUpTime: profile.wake_up_time,
        sleepTime: profile.sleep_time,
        now,
      })
    : [];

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
      <div className="flex rounded-lg border border-border bg-card p-0.5">
        {(["day", "week"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={cn(
              "flex-1 rounded-md px-3 py-1.5 text-xs font-bold capitalize transition-colors",
              view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {v} view
          </button>
        ))}
      </div>

      {view === "day" ? (
        <DayView
          anchor={anchor}
          setAnchor={setAnchor}
          dayTasks={dayTasks}
          free={free}
          capacity={capacity}
          timeFormat={timeFormat}
          defaultDuration={profile?.default_task_duration_minutes ?? 30}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
          busyId={busyId}
          onToggle={(t) => void toggle(t)}
          dialogs={dialogs}
        />
      ) : (
        <WeekView
          anchor={anchor}
          setAnchor={setAnchor}
          setView={setView}
          list={list}
          timeFormat={timeFormat}
          now={now}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
        />
      )}

      <TaskDialogs state={dialogs} existingTasks={tasks ?? []} profile={profile ?? null} />
    </div>
  );
}

function DayView({
  anchor,
  setAnchor,
  dayTasks,
  free,
  capacity,
  timeFormat,
  defaultDuration,
  isLoading,
  isError,
  onRetry,
  busyId,
  onToggle,
  dialogs,
}: {
  anchor: string;
  setAnchor: (date: string) => void;
  dayTasks: Task[];
  free: { start: number; end: number }[];
  capacity: DailyCapacity | null;
  timeFormat: "12h" | "24h";
  defaultDuration: number;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  busyId: string | null;
  onToggle: (task: Task) => void;
  dialogs: ReturnType<typeof useTaskDialogs>;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous day"
          onClick={() => setAnchor(addDaysISO(anchor, -1))}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <div className="min-w-0 text-center">
          <p className="truncate text-base font-bold">{formatFullDate(anchor)}</p>
          <p className="text-xs text-muted-foreground">{formatDayLabel(anchor)}</p>
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next day"
          onClick={() => setAnchor(addDaysISO(anchor, 1))}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      {anchor !== todayISO() && (
        <div className="text-center">
          <Button variant="ghost" size="sm" className="text-xs" onClick={() => setAnchor(todayISO())}>
            Jump to today
          </Button>
        </div>
      )}

      {capacity && (
        <section className="card-surface p-4" aria-label="Daily capacity">
          <h2 className="text-sm font-bold">Daily capacity</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="min-w-0 border-r border-border pr-3">
              <p className="text-xs text-muted-foreground">Waking window</p>
              <p className="mt-1 text-base font-bold">{formatDuration(capacity.windowMinutes)}</p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Planning budget</p>
              <p className="mt-1 text-base font-bold">{formatDuration(capacity.availabilityMinutes)}</p>
            </div>
          </div>
          <p className={cn("mt-3 text-xs", capacity.overCapacity ? "text-destructive" : "text-muted-foreground")}>
            {capacity.overCapacity
              ? `${formatDuration(capacity.plannedMinutes - capacity.availabilityMinutes)} over budget · ${formatDuration(capacity.plannedMinutes)} planned`
              : `${formatDuration(capacity.plannedMinutes)} planned · ${formatDuration(capacity.remainingMinutes)} planning time left`}
          </p>
        </section>
      )}

      {free.length > 0 && (
        <section className="card-surface p-4">
          <p className="text-sm font-bold">Open gaps</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Unscheduled time within waking hours; elapsed time is excluded for today.
          </p>
          <ul className="mt-2 space-y-2">
            {free.map((iv) => (
              <li key={`${iv.start}-${iv.end}`} className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {formatTime(timeFromMinutes(iv.start), timeFormat)} –{" "}
                  {formatTime(timeFromMinutes(iv.end), timeFormat)} ({formatDuration(iv.end - iv.start)})
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-primary"
                  onClick={() =>
                    dialogs.openCreate({
                      scheduled_date: anchor,
                      start_time: timeFromMinutes(iv.start),
                      end_time: timeFromMinutes(Math.min(iv.end, iv.start + defaultDuration)),
                    })
                  }
                >
                  <Plus className="size-3" /> Add task here
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Timeline</h2>
          <Button size="sm" variant="outline" onClick={() => dialogs.openCreate({ scheduled_date: anchor })}>
            <Plus className="size-4" /> Add task
          </Button>
        </div>

        {isLoading && <LoadingList />}
        {isError && <ErrorCard what="this day" onRetry={onRetry} />}
        {!isLoading && !isError && dayTasks.length === 0 && (
          <div className="card-surface p-8 text-center">
            <p className="text-sm font-bold">Nothing planned</p>
            <p className="mt-1 text-xs text-muted-foreground">
              This day is wide open. Add something you care about.
            </p>
          </div>
        )}

        {dayTasks.map((task) => (
          <TaskListItem
            key={task.id}
            task={task}
            timeFormat={timeFormat}
            busy={busyId === task.id}
            onToggleStatus={onToggle}
            onEdit={dialogs.openEdit}
            onPostpone={dialogs.setPostponing}
            onDelete={dialogs.setDeleting}
            onOpenDetails={dialogs.setDetails}
          />
        ))}
      </section>
    </div>
  );
}

function WeekView({
  anchor,
  setAnchor,
  setView,
  list,
  timeFormat,
  now,
  isLoading,
  isError,
  onRetry,
}: {
  anchor: string;
  setAnchor: (date: string) => void;
  setView: (view: "day" | "week") => void;
  list: Task[];
  timeFormat: "12h" | "24h";
  now: Date;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const weekStart = useMemo(() => {
    const dow = parseLocalDate(anchor).getDay(); // 0 = Sunday
    return addDaysISO(anchor, -((dow + 6) % 7)); // back to Monday
  }, [anchor]);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysISO(weekStart, i)),
    [weekStart],
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous week"
          onClick={() => setAnchor(addDaysISO(weekStart, -7))}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <p className="text-sm font-bold">
          {formatShortDate(weekStart)} – {formatShortDate(addDaysISO(weekStart, 6))}
        </p>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next week"
          onClick={() => setAnchor(addDaysISO(weekStart, 7))}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      {isLoading && <LoadingList rows={4} />}
      {isError && <ErrorCard what="this week" onRetry={onRetry} />}

      {!isLoading &&
        !isError &&
        weekDays.map((day) => {
          const dayList = list.filter((t) => t.scheduled_date === day && t.status !== "cancelled");
          const stats = computeStats(dayList, now);
          return (
            <button
              key={day}
              type="button"
              onClick={() => {
                setAnchor(day);
                setView("day");
              }}
              className="card-surface w-full p-3 text-left transition-colors hover:bg-accent/50"
            >
              <div className="flex items-center justify-between">
                <span className={cn("text-sm font-bold", day === todayISO() && "text-primary")}>
                  {formatWeekday(day)} {formatShortDate(day)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {dayList.length === 0 ? "Free" : `${stats.completed}/${dayList.length} done`}
                </span>
              </div>
              {dayList.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {dayList.map((t) => (
                    <li key={t.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className={cn("inline-block size-1.5 shrink-0 rounded-full", DOT_CLASS[taskIndicator(t, now)])} />
                      <span className="truncate">{t.title}</span>
                      <span className="ml-auto shrink-0">{formatTime(t.start_time, timeFormat)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </button>
          );
        })}
    </div>
  );
}
