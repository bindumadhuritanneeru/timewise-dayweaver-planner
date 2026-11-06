// TimeWise scheduling service — pure business logic, no React, no I/O.
// Phase 1: sorting, conflict detection, slot validation, free intervals,
// completion stats, overdue/deadline derivation.
// Future phases hook in here: automatic rescheduling, missed-task recovery,
// energy-based placement, night-before preparation.
import {
  daysBetween,
  minutesFromTime,
  todayISO,
} from "./datetime";
import type { Task, TaskPriority } from "./types";

export interface Interval {
  start: number; // minutes from midnight
  end: number;
}

export interface SlotCandidate {
  id?: string; // excluded from conflict checks (editing the same task)
  scheduled_date: string;
  start_time: string;
  end_time: string;
}

const PRIORITY_RANK: Record<TaskPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

/** Chronological order: date, then start time, then higher priority first. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) =>
      a.scheduled_date.localeCompare(b.scheduled_date) ||
      minutesFromTime(a.start_time) - minutesFromTime(b.start_time) ||
      PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
      a.title.localeCompare(b.title),
  );
}

function overlaps(s1: number, e1: number, s2: number, e2: number): boolean {
  return s1 < e2 && s2 < e1;
}

/** Scheduled tasks on the same date whose time range overlaps the candidate. */
export function findConflicts(candidate: SlotCandidate, existing: Task[]): Task[] {
  const s = minutesFromTime(candidate.start_time);
  const e = minutesFromTime(candidate.end_time);
  return existing.filter(
    (t) =>
      t.id !== candidate.id &&
      t.status !== "cancelled" &&
      t.scheduled_date === candidate.scheduled_date &&
      overlaps(s, e, minutesFromTime(t.start_time), minutesFromTime(t.end_time)),
  );
}

export interface SlotValidation {
  /** True when the slot itself is valid (hard errors only). */
  ok: boolean;
  errors: string[];
  /** Non-blocking warnings: overlapping activities the user should know about. */
  conflicts: Task[];
}

/** Validates a proposed time slot. Conflicts are surfaced as warnings —
 * Phase 1 never silently moves existing tasks. */
export function validateSlot(
  candidate: SlotCandidate,
  existing: Task[],
  opts?: { wakeUpTime?: string | undefined; sleepTime?: string | undefined },
): SlotValidation {
  const errors: string[] = [];
  const s = minutesFromTime(candidate.start_time);
  const e = minutesFromTime(candidate.end_time);
  if (e <= s) {
    errors.push("End time must be after the start time");
  }
  if (opts?.wakeUpTime && opts?.sleepTime) {
    const wake = minutesFromTime(opts.wakeUpTime);
    let sleep = minutesFromTime(opts.sleepTime);
    if (sleep <= wake) sleep += 1440; // sleep after midnight
    let sAdj = s;
    let eAdj = e;
    if (s < wake) sAdj += 1440;
    if (e <= wake) eAdj += 1440;
    if (sAdj < wake || eAdj > sleep) {
      errors.push(
        "This time falls outside your usual waking hours (you can still save it)",
      );
    }
  }
  const conflicts = findConflicts(candidate, existing);
  return { ok: errors.length === 0, errors, conflicts };
}

/** Merges overlapping intervals in place. */
function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged: Interval[] = [];
  for (const iv of sorted) {
    const last = merged[merged.length - 1];
    if (last && iv.start <= last.end) {
      last.end = Math.max(last.end, iv.end);
    } else {
      merged.push({ ...iv });
    }
  }
  return merged;
}

/** Free intervals between wake-up and sleep, minus scheduled activities
 * (cancelled tasks don't block). Grounded on a specific date. */
export function freeIntervals(
  date: string,
  tasks: Task[],
  opts: { wakeUpTime: string; sleepTime: string; now?: Date },
): Interval[] {
  let wake = minutesFromTime(opts.wakeUpTime);
  let sleep = minutesFromTime(opts.sleepTime);
  if (sleep <= wake) sleep += 1440;

  const busy = tasks
    .filter(
      (t) =>
        t.scheduled_date === date &&
        t.status !== "cancelled" &&
        // Already-elapsed time today is not "free" either.
        (t.status !== "completed" || !opts.now || taskEndIsAfter(t, opts.now)),
    )
    .map((t) => ({
      start: minutesFromTime(t.start_time),
      end: minutesFromTime(t.end_time),
    }));

  const free: Interval[] = [];
  let cursor = wake;
  if (date === todayISO() && opts.now) {
    const nowMinutes = opts.now.getHours() * 60 + opts.now.getMinutes();
    cursor = Math.min(sleep, Math.max(wake, nowMinutes));
  }
  for (const iv of mergeIntervals(busy)) {
    if (iv.start > cursor) free.push({ start: cursor, end: iv.start });
    cursor = Math.max(cursor, iv.end);
  }
  if (cursor < sleep) free.push({ start: cursor, end: sleep });
  return free.filter((iv) => iv.end > iv.start);
}

function taskEndIsAfter(t: Task, now: Date): boolean {
  const today = todayISO();
  if (t.scheduled_date > today) return true;
  if (t.scheduled_date < today) return false;
  return minutesFromTime(t.end_time) > now.getHours() * 60 + now.getMinutes();
}

export interface DailyCapacity {
  /** Total waking window (wake-up → sleep), minutes. */
  windowMinutes: number;
  /** Non-cancelled scheduled time on the day, minutes. */
  plannedMinutes: number;
  /** The user's daily availability budget, minutes. */
  availabilityMinutes: number;
  /** Availability budget left after what is already planned. */
  remainingMinutes: number;
  /** True when planned time exceeds the availability budget. */
  overCapacity: boolean;
}

/** Distinguishes the user's availability budget from the total waking
 * window: a 16-hour day can still carry an 8-hour task budget. */
export function dailyCapacity(
  tasks: Task[],
  opts: { wakeUpTime: string; sleepTime: string; availabilityMinutes: number },
): DailyCapacity {
  const wake = minutesFromTime(opts.wakeUpTime);
  let sleep = minutesFromTime(opts.sleepTime);
  if (sleep <= wake) sleep += 1440;
  const plannedMinutes = tasks
    .filter((t) => t.status !== "cancelled")
    .reduce(
      (sum, t) =>
        sum + Math.max(0, minutesFromTime(t.end_time) - minutesFromTime(t.start_time)),
      0,
    );
  const availabilityMinutes = Math.max(0, Math.round(opts.availabilityMinutes));
  return {
    windowMinutes: sleep - wake,
    plannedMinutes,
    availabilityMinutes,
    remainingMinutes: Math.max(0, availabilityMinutes - plannedMinutes),
    overCapacity: plannedMinutes > availabilityMinutes,
  };
}

export interface CompletionStats {
  total: number; // non-cancelled
  completed: number;
  pending: number;
  cancelled: number;
  overdue: number;
  /** 0–100, rounded; 0 when there are no tasks. */
  completionPct: number;
}

export function computeStats(tasks: Task[], now: Date = new Date()): CompletionStats {
  const total = tasks.filter((t) => t.status !== "cancelled").length;
  const completed = tasks.filter((t) => t.status === "completed").length;
  const pending = tasks.filter((t) => t.status === "pending").length;
  const cancelled = tasks.filter((t) => t.status === "cancelled").length;
  return {
    total,
    completed,
    pending,
    cancelled,
    overdue: tasks.filter((t) => isOverdue(t, now)).length,
    completionPct: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

/** A task is overdue only when it is still pending and its deadline or
 * scheduled end has actually passed. Being unfinished is not enough. */
export function isOverdue(task: Task, now: Date = new Date()): boolean {
  if (task.status !== "pending") return false;
  const today = todayISO();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  if (task.deadline_date) {
    const deadlineDiff = daysBetween(today, task.deadline_date);
    if (deadlineDiff < 0) return true;
    if (deadlineDiff === 0) {
      // Deadline is today: overdue once the scheduled slot has passed.
      return task.scheduled_date <= today && minutesFromTime(task.end_time) <= nowMinutes;
    }
    return false;
  }

  if (task.scheduled_date < today) return true;
  if (task.scheduled_date === today) {
    return minutesFromTime(task.end_time) <= nowMinutes;
  }
  return false;
}

export type DeadlineStatus = "overdue" | "today" | "soon" | "later";

/** Deadline proximity for a pending task; null when there is no deadline. */
export function deadlineStatus(
  task: Task,
  now: Date = new Date(),
): DeadlineStatus | null {
  if (!task.deadline_date || task.status !== "pending") return null;
  const diff = daysBetween(todayISO(), task.deadline_date);
  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  if (diff <= 3) return "soon";
  return "later";
}

/** Pending tasks that are upcoming: today-and-not-yet-finished or later. */
export function upcomingTasks(tasks: Task[], now: Date = new Date(), limit = 1): Task[] {
  const today = todayISO();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return sortTasks(
    tasks.filter((t) => {
      if (t.status !== "pending") return false;
      if (t.scheduled_date > today) return true;
      if (t.scheduled_date < today) return false;
      return minutesFromTime(t.end_time) > nowMinutes;
    }),
  ).slice(0, limit);
}

/** Visual indicator for a task at a point in time. */
export type TaskIndicator = "completed" | "overdue" | "in-progress" | "upcoming";

export function taskIndicator(task: Task, now: Date = new Date()): TaskIndicator {
  if (task.status === "completed") return "completed";
  if (task.status === "cancelled") return "overdue"; // callers filter cancelled out
  const today = todayISO();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (task.scheduled_date === today) {
    const start = minutesFromTime(task.start_time);
    const end = minutesFromTime(task.end_time);
    if (start <= nowMinutes && end > nowMinutes) return "in-progress";
    if (end <= nowMinutes) return "overdue";
  }
  if (isOverdue(task, now)) return "overdue";
  return "upcoming";
}
