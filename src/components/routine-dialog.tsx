// One-tap starter routine. Suggests a few sensible blocks placed inside
// the user's waking hours; every added block is a normal task saved to the
// database. Blocks that would overlap an existing plan are skipped and
// reported — nothing is ever moved for the user.
import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { categoryClass, categoryLabel } from "@/lib/constants";
import { formatTime, minutesFromTime, timeFromMinutes } from "@/lib/datetime";
import { findConflicts } from "@/lib/scheduling";
import { useCreateTask } from "@/hooks/use-tasks";
import type { Profile, Task, TaskCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

interface RoutineBlock {
  key: string;
  title: string;
  description: string;
  category: TaskCategory;
  start: string;
  end: string;
  energy: "low" | "medium" | "high";
  priority: "low" | "medium" | "high";
}

/** Suggested blocks anchored to the user's wake-up and sleep times. */
function buildBlocks(profile: Profile | null): RoutineBlock[] {
  const wake = minutesFromTime(profile?.wake_up_time ?? "07:00");
  const rawSleep = minutesFromTime(profile?.sleep_time ?? "23:00");
  const sleep = rawSleep <= wake ? rawSleep + 1440 : rawSleep;
  const at = (m: number) => timeFromMinutes(Math.min(sleep - 15, Math.max(wake, m)));

  return [
    {
      key: "focus",
      title: "Morning focus block",
      description: "Deep work or study while energy is highest.",
      category: "study",
      start: at(wake + 60),
      end: at(wake + 120),
      energy: "high",
      priority: "high",
    },
    {
      key: "lunch",
      title: "Lunch & reset",
      description: "A proper break to eat and step away.",
      category: "personal",
      start: at(wake + 300),
      end: at(wake + 330),
      energy: "low",
      priority: "medium",
    },
    {
      key: "move",
      title: "Move your body",
      description: "A short walk, workout, or stretch.",
      category: "health",
      start: at(sleep - 150),
      end: at(sleep - 120),
      energy: "medium",
      priority: "medium",
    },
    {
      key: "review",
      title: "Review & plan tomorrow",
      description: "Look back on today and set up tomorrow.",
      category: "personal",
      start: at(sleep - 60),
      end: at(sleep - 45),
      energy: "low",
      priority: "low",
    },
  ];
}

export function RoutineDialog({
  open,
  onOpenChange,
  profile,
  existingTasks,
  date,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: Profile | null;
  existingTasks: Task[];
  date: string;
}) {
  const createTask = useCreateTask();
  const blocks = useMemo(() => buildBlocks(profile), [profile]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const timeFormat = profile?.time_format ?? "12h";

  const chosen = blocks.filter((b) => selected[b.key] ?? true);

  async function addRoutine() {
    setBusy(true);
    let added = 0;
    let skipped = 0;
    // Tasks created in this pass also block later slots in the same run.
    let created: Task[] = [];
    try {
      for (const block of chosen) {
        const conflicts = findConflicts(
          { scheduled_date: date, start_time: block.start, end_time: block.end },
          [...existingTasks, ...created],
        );
        if (conflicts.length > 0) {
          skipped += 1;
          continue;
        }
        const task = await createTask.mutateAsync({
          title: block.title,
          description: block.description,
          category: block.category,
          scheduled_date: date,
          start_time: block.start,
          end_time: block.end,
          priority: block.priority,
          deadline_date: "",
          energy: block.energy,
          recurrence: "none",
          notes: "",
        });
        created = [...created, task];
        added += 1;
      }
    } catch {
      toast.error("Couldn't save the routine. Try again.");
      setBusy(false);
      return;
    }
    setBusy(false);
    onOpenChange(false);
    setSelected({});
    if (added > 0 && skipped > 0) {
      toast.success(`Added ${added} routine block${added > 1 ? "s" : ""} — skipped ${skipped} that would overlap`);
    } else if (added > 0) {
      toast.success(`Added ${added} routine block${added > 1 ? "s" : ""} to your day`);
    } else {
      toast.info("Nothing added — every block would overlap an existing plan");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-2xl p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Set up a daily routine</DialogTitle>
          <DialogDescription>
            A simple starting rhythm for {date === "" ? "today" : "the day"} — edit or delete any
            block later. Conflicting blocks are skipped automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {blocks.map((block) => {
            const checked = selected[block.key] ?? true;
            return (
              <Label
                key={block.key}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-accent/40"
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(v) => setSelected((s) => ({ ...s, [block.key]: v === true }))}
                  className="mt-0.5"
                  aria-label={`Include ${block.title}`}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center justify-between gap-x-2">
                    <span className="text-sm font-bold">{block.title}</span>
                    <span className={cn("cat-chip cat-other", categoryClass(block.category))}>
                      {categoryLabel(block.category)}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {formatTime(block.start, timeFormat)} – {formatTime(block.end, timeFormat)}
                    {" · "}
                    {block.description}
                  </span>
                </span>
              </Label>
            );
          })}
        </div>

        <div className="flex gap-2 pt-1">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={() => void addRoutine()} disabled={busy || chosen.length === 0}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            Add {chosen.length === blocks.length ? "all 4" : `${chosen.length}`} block{chosen.length === 1 ? "" : "s"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
