// Profile & settings: display name, daily rhythm, defaults, time format,
// and sign-out. Values persist to the profile row via the profile service.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ErrorCard } from "@/components/state-cards";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { profileFormSchema, type ProfileFormValues } from "@/lib/schemas";
import { signOut } from "@/lib/auth-client";
import { formatDuration } from "@/lib/datetime";
import type { Profile } from "@/lib/types";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Profile & settings · TimeWise AI" },
      { name: "description", content: "Your preferences, daily rhythm, and account." },
      { property: "og:title", content: "Profile & settings · TimeWise AI" },
      { property: "og:description", content: "Your preferences, daily rhythm, and account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: profile, isLoading, isError, refetch } = useProfile();

  if (isLoading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return <ErrorCard what="your settings" onRetry={() => void refetch()} />;
  }

  if (!profile) {
    return (
      <div className="card-surface p-6 text-center text-sm text-muted-foreground">
        Your profile hasn't loaded. Try refreshing the page.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold tracking-tight">Profile &amp; settings</h1>
      <SettingsForm profile={profile} />
      <NotificationsPlaceholder enabled={profile.notifications_enabled} />
      <SignOutSection />
    </div>
  );
}

function SettingsForm({ profile }: { profile: Profile }) {
  const update = useUpdateProfile();
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      display_name: profile.display_name ?? "",
      wake_up_time: profile.wake_up_time,
      sleep_time: profile.sleep_time,
      daily_availability_minutes: profile.daily_availability_minutes,
      default_task_duration_minutes: profile.default_task_duration_minutes,
      time_format: profile.time_format,
    },
  });

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await update.mutateAsync(v);
      toast.success("Preferences saved");
    } catch {
      toast.error("Couldn't save your preferences. Try again.");
    }
  });

  const err = form.formState.errors;
  const availability = Number(form.watch("daily_availability_minutes"));

  return (
    <form className="card-surface space-y-4 p-4" onSubmit={onSubmit} noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="settings-name">Display name</Label>
        <Input id="settings-name" placeholder="Your name" {...form.register("display_name")} />
        {err.display_name && (
          <p className="text-xs text-destructive">{err.display_name.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="settings-wake">Wake up</Label>
          <Input id="settings-wake" type="time" {...form.register("wake_up_time")} />
          {err.wake_up_time && (
            <p className="text-xs text-destructive">{err.wake_up_time.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="settings-sleep">Sleep</Label>
          <Input id="settings-sleep" type="time" {...form.register("sleep_time")} />
          {err.sleep_time && (
            <p className="text-xs text-destructive">{err.sleep_time.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="settings-availability">Daily availability (minutes)</Label>
        <Input
          id="settings-availability"
          type="number"
          min={0}
          max={1440}
          step={15}
          {...form.register("daily_availability_minutes")}
        />
        <p className="text-xs text-muted-foreground">{formatDuration(Math.max(0, availability))} of planned time per day</p>
        {err.daily_availability_minutes && (
          <p className="text-xs text-destructive">{err.daily_availability_minutes.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="settings-duration">Default task duration (minutes)</Label>
        <Input
          id="settings-duration"
          type="number"
          min={5}
          max={480}
          step={5}
          {...form.register("default_task_duration_minutes")}
        />
        {err.default_task_duration_minutes && (
          <p className="text-xs text-destructive">{err.default_task_duration_minutes.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label>Time format</Label>
        <Select
          value={form.watch("time_format")}
          onValueChange={(v) =>
            form.setValue("time_format", v as ProfileFormValues["time_format"], { shouldValidate: true })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="12h">12-hour (3:00 PM)</SelectItem>
            <SelectItem value="24h">24-hour (15:00)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" className="w-full" disabled={update.isPending}>
        {update.isPending && <Loader2 className="size-4 animate-spin" />}
        Save preferences
      </Button>
    </form>
  );
}

function NotificationsPlaceholder({ enabled }: { enabled: boolean }) {
  return (
    <div className="card-surface flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm font-bold">
          Notifications
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-secondary-foreground">
            Coming soon
          </span>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Adaptive reminders arrive in a later phase.
        </p>
      </div>
      <Switch checked={enabled} disabled aria-label="Notifications (coming soon)" />
    </div>
  );
}

function SignOutSection() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    setBusy(true);
    try {
      await queryClient.cancelQueries(); // stop in-flight queries before the session clears
      queryClient.clear(); // drop cached protected data
      await signOut();
      navigate({ to: "/auth", replace: true }); // Back must not restore this page
    } catch {
      toast.error("Couldn't sign out. Try again.");
      setBusy(false);
    }
  }

  return (
    <section className="card-surface p-4">
      <h2 className="text-sm font-bold">Account</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Signing out keeps all your tasks and preferences saved for next time.
      </p>
      <Button variant="destructive" className="mt-3 w-full" onClick={() => setConfirming(true)}>
        Sign out
      </Button>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out?</AlertDialogTitle>
            <AlertDialogDescription>
              Your tasks and preferences stay saved. You can sign back in any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                void handleSignOut();
              }}
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              Sign out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
