// Display labels and icons for the domain enums. Values mirror lib/types.ts.
import {
  BookOpen,
  HeartPulse,
  Briefcase,
  Home,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import {
  TASK_CATEGORIES,
  TASK_ENERGY,
  TASK_PRIORITIES,
  TASK_RECURRENCE,
  type TaskCategory,
  type TaskEnergy,
  type TaskPriority,
  type TaskRecurrence,
} from "./types";

export const CATEGORY_OPTIONS: {
  value: TaskCategory;
  label: string;
  icon: LucideIcon;
}[] = [
  { value: "study", label: "Study", icon: BookOpen },
  { value: "personal", label: "Personal", icon: UserRound },
  { value: "health", label: "Health", icon: HeartPulse },
  { value: "work", label: "Work", icon: Briefcase },
  { value: "household", label: "Household", icon: Home },
  { value: "other", label: "Other", icon: Sparkles },
];

export function categoryLabel(value: string): string {
  return CATEGORY_OPTIONS.find((c) => c.value === value)?.label ?? "Other";
}

export function categoryIcon(value: string): LucideIcon {
  return CATEGORY_OPTIONS.find((c) => c.value === value)?.icon ?? Sparkles;
}

export function categoryClass(value: string): string {
  return TASK_CATEGORIES.includes(value as TaskCategory) ? `cat-${value}` : "cat-other";
}

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const ENERGY_LABELS: Record<TaskEnergy, string> = {
  low: "Low energy",
  medium: "Medium energy",
  high: "High energy",
};

/** Short energy labels for tight form layouts; full labels elsewhere. */
export const ENERGY_TRIGGER_LABELS: Record<TaskEnergy, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const RECURRENCE_LABELS: Record<TaskRecurrence, string> = {
  none: "Does not repeat",
  daily: "Repeats daily",
  weekly: "Repeats weekly",
};

export const ALL_PRIORITIES = TASK_PRIORITIES;
export const ALL_ENERGY = TASK_ENERGY;
export const ALL_RECURRENCE = TASK_RECURRENCE;
