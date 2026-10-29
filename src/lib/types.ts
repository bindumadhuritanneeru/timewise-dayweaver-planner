// Shared domain types for TimeWise AI. Mirror of the database schema in
// drizzle/migrations — the single source of truth for tasks and profiles.

export const TASK_CATEGORIES = [
  "study",
  "personal",
  "health",
  "work",
  "household",
  "other",
] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_ENERGY = ["low", "medium", "high"] as const;
export type TaskEnergy = (typeof TASK_ENERGY)[number];

export const TASK_RECURRENCE = ["none", "daily", "weekly"] as const;
export type TaskRecurrence = (typeof TASK_RECURRENCE)[number];

export const TASK_STATUSES = ["pending", "completed", "cancelled"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** A scheduled activity. Dates are `yyyy-MM-dd` and times `HH:mm` in the
 * user's local time — the client owns timezone conversion. */
export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  scheduled_date: string;
  start_time: string;
  end_time: string;
  priority: TaskPriority;
  deadline_date: string | null;
  energy: TaskEnergy;
  recurrence: TaskRecurrence;
  status: TaskStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

/** Payload for creating a task (client → server). */
export type TaskWrite = Omit<Task, "id" | "user_id" | "created_at" | "updated_at">;

/** Partial update for editing a task. */
export type TaskPatch = Partial<TaskWrite>;

export interface Profile {
  id: string;
  display_name: string | null;
  wake_up_time: string;
  sleep_time: string;
  daily_availability_minutes: number;
  default_task_duration_minutes: number;
  time_format: "12h" | "24h";
  notifications_enabled: boolean;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export type ProfilePatch = Partial<
  Pick<
    Profile,
    | "display_name"
    | "wake_up_time"
    | "sleep_time"
    | "daily_availability_minutes"
    | "default_task_duration_minutes"
    | "time_format"
    | "notifications_enabled"
    | "onboarding_completed"
  >
>;
