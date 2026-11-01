// Postpone flow: pick a new date and time, conflict-checked live. The user
// sees any overlaps as warnings and decides — nothing is moved automatically.
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Loader2, TriangleAlert } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { postponeSchema } from "@/lib/schemas";
import { validateSlot } from "@/lib/scheduling";
import { useUpdateTask } from "@/hooks/use-tasks";
import type { Profile, Task } from "@/lib/types";

type PostponeValues = z.infer<typeof postponeSchema>;

export interface PostponeDialogProps {
  task: Task | null;
  onOpenChange: (open: boolean) => void;
  existingTasks: Task[];
  profile: Profile | null;
}

export function PostponeDialog({
  task,
  onOpenChange,
  existingTasks,
  profile,
}: PostponeDialogProps) {
  const updateTask = useUpdateTask();

  const form = useForm<PostponeValues>({
    resolver: zodResolver(postponeSchema),
    defaultValues: { scheduled_date: "", start_time: "", end_time: "" },
  });

  useEffect(() => {
    if (task) {
      form.reset({
        scheduled_date: task.scheduled_date,
        start_time: task.start_time,
        end_time: task.end_time,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task?.id]);

  const values = form.watch();
  const slot = useMemo(
    () =>
      task
        ? validateSlot(
            {
              id: task.id,
              scheduled_date: values.scheduled_date,
              start_time: values.start_time,
              end_time: values.end_time,
            },
            existingTasks,
            {
              wakeUpTime: profile?.wake_up_time ?? undefined,
              sleepTime: profile?.sleep_time ?? undefined,
            },
          )
        : null,
    [task?.id, values.scheduled_date, values.start_time, values.end_time, existingTasks, profile],
  );

  const onSubmit = form.handleSubmit(async (v) => {
    if (!task) return;
    try {
      await updateTask.mutateAsync({
        id: task.id,
        patch: {
          scheduled_date: v.scheduled_date,
          start_time: v.start_time,
          end_time: v.end_time,
        },
      });
      toast.success("Task moved");
      onOpenChange(false);
    } catch {
      toast.error("Couldn't move the task. Try again.");
    }
  });

  const err = form.formState.errors;

  return (
    <Dialog open={!!task} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Postpone “{task?.title}”</DialogTitle>
          <DialogDescription>
            Pick a new date and time. Conflicts are checked as you type.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-3" onSubmit={onSubmit} noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="postpone-date">New date</Label>
            <Input id="postpone-date" type="date" {...form.register("scheduled_date")} />
            {err.scheduled_date && (
              <p className="text-xs text-destructive">{err.scheduled_date.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="postpone-start">New start</Label>
              <Input id="postpone-start" type="time" {...form.register("start_time")} />
              {err.start_time && (
                <p className="text-xs text-destructive">{err.start_time.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="postpone-end">New end</Label>
              <Input id="postpone-end" type="time" {...form.register("end_time")} />
              {err.end_time && <p className="text-xs text-destructive">{err.end_time.message}</p>}
            </div>
          </div>

          {slot && slot.conflicts.length > 0 && (
            <div className="rounded-lg bg-warning/15 p-3 text-xs text-warning-foreground">
              <p className="flex items-center gap-2 font-semibold">
                <TriangleAlert className="size-4 shrink-0" />
                Overlaps {slot.conflicts.length} existing plan
                {slot.conflicts.length > 1 ? "s" : ""}:
              </p>
              <ul className="mt-1 list-inside list-disc space-y-0.5">
                {slot.conflicts.map((c) => (
                  <li key={c.id}>
                    “{c.title}” ({c.start_time}–{c.end_time})
                  </li>
                ))}
              </ul>
              <p className="mt-1 opacity-80">You can still move it — nothing is moved for you.</p>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={updateTask.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={updateTask.isPending}>
              {updateTask.isPending && <Loader2 className="size-4 animate-spin" />}
              Move task
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
