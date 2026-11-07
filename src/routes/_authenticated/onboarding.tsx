// First-run onboarding: name, waking hours, and daily availability. Every
// step can be skipped; preferences stay editable in Profile & settings.
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorCard } from "@/components/state-cards";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { TIME_RE } from "@/lib/schemas";
import { formatDuration } from "@/lib/datetime";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Welcome · TimeWise AI" },
      { name: "description", content: "Set up your daily rhythm." },
      { property: "og:title", content: "Welcome · TimeWise AI" },
      { property: "og:description", content: "Set up your daily rhythm." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const { data: profile, isLoading, isError, refetch } = useProfile();

  if (isLoading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return <ErrorCard what="your profile" onRetry={() => void refetch()} />;
  }

  return <OnboardingFlow profile={profile ?? null} />;
}

function OnboardingFlow({ profile }: { profile: Profile | null }) {
  const navigate = useNavigate();
  const update = useUpdateProfile();

  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [wakeUpTime, setWakeUpTime] = useState(profile?.wake_up_time ?? "07:00");
  const [sleepTime, setSleepTime] = useState(profile?.sleep_time ?? "23:00");
  const [availability, setAvailability] = useState(profile?.daily_availability_minutes ?? 480);
  const [defaultDuration, setDefaultDuration] = useState(
    profile?.default_task_duration_minutes ?? 30,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timesValid = TIME_RE.test(wakeUpTime) && TIME_RE.test(sleepTime);

  async function finish(markComplete: boolean, partial: Parameters<typeof update.mutateAsync>[0]) {
    setBusy(true);
    setError(null);
    try {
      await update.mutateAsync(partial);
      toast.success(markComplete ? "You're all set" : "Skipped — you can finish setup any time");
      navigate({ to: "/home", replace: true });
    } catch {
      setError("Couldn't save your preferences. Try again.");
      setBusy(false);
    }
  }

  async function complete() {
    await finish(true, {
      display_name: displayName.trim() || null,
      wake_up_time: wakeUpTime,
      sleep_time: sleepTime,
      daily_availability_minutes: availability,
      default_task_duration_minutes: defaultDuration,
      onboarding_completed: true,
    });
  }

  async function skip() {
    await finish(false, { onboarding_completed: true });
  }

  const steps = ["Your name", "Your rhythm", "Your time budget"];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {steps.map((label, i) => (
            <span
              key={label}
              className={cn(
                "h-1.5 w-8 rounded-full transition-colors",
                i <= step ? "bg-primary" : "bg-muted",
              )}
              aria-label={`Step ${i + 1}: ${label}`}
            />
          ))}
        </div>
        <Button variant="ghost" size="sm" className="text-xs" onClick={() => void skip()} disabled={busy}>
          Skip for now
        </Button>
      </div>

      <div className="card-surface space-y-4 p-5">
        {step === 0 && (
          <>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">What should we call you?</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Your greeting gets personal — nothing else changes.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="onboarding-name">Display name</Label>
              <Input
                id="onboarding-name"
                placeholder="e.g. Bindu"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={60}
              />
            </div>
            <Button
              className="w-full"
              onClick={() => setStep(1)}
              disabled={busy}
            >
              Continue
            </Button>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">When are you awake?</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Plans outside these hours get a gentle warning, never a block.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="onboarding-wake">Wake up</Label>
                <Input
                  id="onboarding-wake"
                  type="time"
                  value={wakeUpTime}
                  onChange={(e) => setWakeUpTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="onboarding-sleep">Sleep</Label>
                <Input
                  id="onboarding-sleep"
                  type="time"
                  value={sleepTime}
                  onChange={(e) => setSleepTime(e.target.value)}
                />
              </div>
            </div>
            {!timesValid && (
              <p className="text-xs text-destructive">Pick both times to continue.</p>
            )}
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(0)} disabled={busy}>
                <ChevronLeft className="size-4" /> Back
              </Button>
              <Button className="flex-1" onClick={() => setStep(2)} disabled={!timesValid || busy}>
                Continue
              </Button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">How much time do you have?</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                A rough daily budget is enough — you can change it later.
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <Label>Daily availability</Label>
                <span className="text-sm font-bold text-primary">{formatDuration(availability)}</span>
              </div>
              <Slider
                value={[availability]}
                min={60}
                max={900}
                step={15}
                onValueChange={(v) => setAvailability(v[0] ?? availability)}
                aria-label="Daily availability in minutes"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="onboarding-duration">Default task duration (minutes)</Label>
              <Input
                id="onboarding-duration"
                type="number"
                min={5}
                max={480}
                step={5}
                value={defaultDuration}
                onChange={(e) => setDefaultDuration(Number(e.target.value) || 30)}
              />
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(1)} disabled={busy}>
                <ChevronLeft className="size-4" /> Back
              </Button>
              <Button className="flex-1" onClick={() => void complete()} disabled={busy}>
                {busy && <Loader2 className="size-4 animate-spin" />}
                Finish setup
              </Button>
            </div>
          </>
        )}

        {step < 2 && error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    </div>
  );
}
