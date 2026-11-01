// Profile service — preferences and onboarding state per user.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { TIME_RE } from "@/lib/schemas";
import type { Profile } from "@/lib/types";

// Postgres `time` serializes as "HH:mm:ss"; the app speaks "HH:mm" everywhere.
const normTime = (t: string) => (t.length > 5 ? t.slice(0, 5) : t);

function normalizeProfile(row: Profile): Profile {
  return { ...row, wake_up_time: normTime(row.wake_up_time), sleep_time: normTime(row.sleep_time) };
}

const profilePatchSchema = z
  .object({
    display_name: z.string().trim().max(60).nullable().optional(),
    wake_up_time: z.string().regex(TIME_RE).optional(),
    sleep_time: z.string().regex(TIME_RE).optional(),
    daily_availability_minutes: z.coerce.number().int().min(0).max(1440).optional(),
    default_task_duration_minutes: z.coerce.number().int().min(5).max(480).optional(),
    time_format: z.enum(["12h", "24h"]).optional(),
    notifications_enabled: z.boolean().optional(),
    onboarding_completed: z.boolean().optional(),
  })
  .refine((p) => Object.keys(p).length > 0, "Nothing to update");

export type ProfilePatchInput = z.input<typeof profilePatchSchema>;

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? normalizeProfile(data as unknown as Profile) : null;
  });

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => profilePatchSchema.parse(input))
  .handler(async ({ data, context }) => {
    // Strip undefined keys: exactOptionalPropertyTypes forbids passing
    // `undefined` into the typed update payload.
    const patch = Object.fromEntries(
      Object.entries(data).filter(([, v]) => v !== undefined),
    ) as unknown as Database["public"]["Tables"]["profiles"]["Update"];
    const { data: row, error } = await context.supabase
      .from("profiles")
      .update(patch)
      .eq("id", context.userId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return normalizeProfile(row as unknown as Profile);
  });
