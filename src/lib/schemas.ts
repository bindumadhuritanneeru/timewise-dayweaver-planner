// Zod schemas shared by client forms and server-function validation.
import { z } from "zod";
import { minutesFromTime } from "./datetime";
import {
  TASK_CATEGORIES,
  TASK_ENERGY,
  TASK_PRIORITIES,
  TASK_RECURRENCE,
} from "./types";

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const timeField = z.string().regex(TIME_RE, "Pick a valid time");
const dateField = z.string().regex(DATE_RE, "Pick a valid date");

export const taskFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Give the task a title")
      .max(200, "Keep the title under 200 characters"),
    description: z.string().trim().max(2000, "Keep the description under 2000 characters"),
    category: z.enum(TASK_CATEGORIES),
    scheduled_date: dateField,
    start_time: timeField,
    end_time: timeField,
    priority: z.enum(TASK_PRIORITIES),
    deadline_date: z.union([z.literal(""), dateField]),
    energy: z.enum(TASK_ENERGY),
    recurrence: z.enum(TASK_RECURRENCE),
    notes: z.string().trim().max(2000, "Keep the notes under 2000 characters"),
  })
  .superRefine((v, ctx) => {
    if (minutesFromTime(v.end_time) <= minutesFromTime(v.start_time)) {
      ctx.addIssue({
        code: "custom",
        path: ["end_time"],
        message: "End time must be after the start time",
      });
    }
    if (v.deadline_date && v.deadline_date < v.scheduled_date) {
      ctx.addIssue({
        code: "custom",
        path: ["deadline_date"],
        message: "The deadline can't be before the task's date",
      });
    }
  });

export type TaskFormValues = z.infer<typeof taskFormSchema>;

export const profileFormSchema = z.object({
  display_name: z.string().trim().max(60, "Keep the name under 60 characters"),
  wake_up_time: timeField,
  sleep_time: timeField,
  daily_availability_minutes: z.coerce
    .number()
    .int("Whole hours only")
    .min(0, "Can't be negative")
    .max(1440, "That's more than a day"),
  default_task_duration_minutes: z.coerce
    .number()
    .int("Use whole minutes")
    .min(5, "At least 5 minutes")
    .max(480, "At most 8 hours"),
  time_format: z.enum(["12h", "24h"]),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const signUpSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, "Tell us your name")
    .max(60, "Keep the name under 60 characters"),
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(1, "Enter your password"),
});

export const resetRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
});

export const newPasswordSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters").max(72),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });

export const postponeSchema = z.object({
  scheduled_date: dateField,
  start_time: timeField,
  end_time: timeField,
});
