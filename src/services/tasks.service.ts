// Task data service — the single API boundary for task persistence.
// Runs server-side with the caller's authenticated client; RLS scopes
// every query to the signed-in user. A future Android client can reuse
// the same business rules against equivalent endpoints.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { DATE_RE, TIME_RE, taskFormSchema } from "@/lib/schemas";
import {
  TASK_CATEGORIES,
  TASK_ENERGY,
  TASK_PRIORITIES,
  TASK_RECURRENCE,
  TASK_STATUSES,
  type Task,
} from "@/lib/types";

// Postgres `time` serializes as "HH:mm:ss"; the app speaks "HH:mm" everywhere.
const normTime = (t: string) => (t.length > 5 ? t.slice(0, 5) : t);

function normalizeTask(row: Task): Task {
  return { ...row, start_time: normTime(row.start_time), end_time: normTime(row.end_time) };
}

const rangeInput = z.object({
  from: z.string().regex(DATE_RE, "Invalid start date"),
  to: z.string().regex(DATE_RE, "Invalid end date"),
});

export const listTasksInRange = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => rangeInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("tasks")
      .select("*")
      .gte("scheduled_date", data.from)
      .lte("scheduled_date", data.to)
      .order("scheduled_date", { ascending: true })
      .order("start_time", { ascending: true });
    if (error) throw new Error(error.message);
    return (rows as unknown as Task[]).map(normalizeTask);
  });

export const getTask = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("tasks")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return row ? normalizeTask(row as unknown as Task) : null;
  });

export const createTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => taskFormSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("tasks")
      .insert({
        user_id: context.userId,
        title: data.title,
        description: data.description || null,
        category: data.category,
        scheduled_date: data.scheduled_date,
        start_time: data.start_time,
        end_time: data.end_time,
        priority: data.priority,
        deadline_date: data.deadline_date || null,
        energy: data.energy,
        recurrence: data.recurrence,
        notes: data.notes || null,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return normalizeTask(row as unknown as Task);
  });

const taskPatchSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(200).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    category: z.enum(TASK_CATEGORIES).optional(),
    scheduled_date: z.string().regex(DATE_RE).optional(),
    start_time: z.string().regex(TIME_RE).optional(),
    end_time: z.string().regex(TIME_RE).optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    deadline_date: z.string().regex(DATE_RE).nullable().optional(),
    energy: z.enum(TASK_ENERGY).optional(),
    recurrence: z.enum(TASK_RECURRENCE).optional(),
    status: z.enum(TASK_STATUSES).optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
  })
  .refine(
    (p) =>
      !(p.start_time && p.end_time) ||
      p.end_time > p.start_time,
    { path: ["end_time"], message: "End time must be after the start time" },
  );

export const updateTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({ id: z.string().uuid(), patch: taskPatchSchema })
      .refine(({ patch }) => Object.keys(patch).length > 0, "Nothing to update")
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    // Strip undefined keys: exactOptionalPropertyTypes forbids passing
    // `undefined` into the typed update payload.
    const patch = Object.fromEntries(
      Object.entries(data.patch).filter(([, v]) => v !== undefined),
    ) as unknown as Database["public"]["Tables"]["tasks"]["Update"];
    const { data: row, error } = await context.supabase
      .from("tasks")
      .update(patch)
      .eq("id", data.id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return normalizeTask(row as unknown as Task);
  });

export const deleteTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("tasks").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });
