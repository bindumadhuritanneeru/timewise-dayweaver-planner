// Shared create/edit task form. Validates the slot with the same business
// rules the server enforces, and surfaces conflicts as warnings — Phase 1
// never silently moves existing tasks; the user decides.
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALL_ENERGY,
  ALL_PRIORITIES,
  ALL_RECURRENCE,
  CATEGORY_OPTIONS,
  ENERGY_TRIGGER_LABELS,
  PRIORITY_LABELS,
  RECURRENCE_LABELS,
  categoryClass,
} from "@/lib/constants";
import { addMinutesToTime, todayISO } from "@/lib/datetime";
import { taskFormSchema, type TaskFormValues } from "@/lib/schemas";
import { validateSlot } from "@/lib/scheduling";
import { useCreateTask, useUpdateTask } from "@/hooks/use-tasks";
import type { Profile, Task } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set, the form edits this task; otherwise it creates one. */
  task: Task | null;
  /** Pre-filled values for a new task (e.g. a free gap in the planner). */
  defaults?: Partial<TaskFormValues> | undefined;
  /** Other tasks for conflict detection (excluding the edited one). */
  existingTasks: Task[];
  profile: Profile | null;
}

export function TaskFormDialog({
  open,
  onOpenChange,
  task,
  defaults,
  existingTasks,
  profile,
}: TaskFormDialogProps) {
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const busy = createTask.isPending || updateTask.isPending;

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: emptyValues(defaults, profile),
  });

  // Re-seed the form every time the dialog opens for a different task.
  useEffect(() => {
    if (!open) return;
    form.reset(
      task
        ? taskToValues(task)
        : emptyValues(defaults, profile),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task?.id]);

  const values = form.watch();
  const slot = useMemo(
    () =>
      validateSlot(
        {
          ...(task?.id ? { id: task.id } : {}),
          scheduled_date: values.scheduled_date,
          start_time: values.start_time,
          end_time: values.end_time,
        },
        existingTasks,
        {
          wakeUpTime: profile?.wake_up_time ?? undefined,
          sleepTime: profile?.sleep_time ?? undefined,
        },
      ),
    [task?.id, values.scheduled_date, values.start_time, values.end_time, existingTasks, profile],
  );

  const outsideWakingHours = slot.errors.some((e) => e.startsWith("This time falls outside"));

  const onSubmit = form.handleSubmit(async (v) => {
    if (task) {
      await updateTask.mutateAsync({
        id: task.id,
        patch: { ...v, deadline_date: v.deadline_date || null },
      });
      toast.success("Task updated");
    } else {
      await createTask.mutateAsync(v);
      toast.success("Task added to your plan");
    }
    onOpenChange(false);
  });

  const err = form.formState.errors;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-2xl p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>{task ? "Edit task" : "New task"}</DialogTitle>
          <DialogDescription>
            {task
              ? "Change any detail — conflicts are checked as you type."
              : "Pick a slot inside your day. Conflicts are checked as you type."}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="task-title">What needs doing?</Label>
            <Input
              id="task-title"
              placeholder="e.g. Revise chapter 4"
              {...form.register("title")}
            />
            {err.title && <p className="text-xs text-destructive">{err.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => form.setValue("category", value, { shouldValidate: true })}
                  className={cn(
                    "cat-chip cat-other cursor-pointer ring-2 ring-transparent transition-all",
                    values.category === value && `ring-primary ${categoryClass(value)}`,
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="task-date">Date</Label>
              <Input id="task-date" type="date" {...form.register("scheduled_date")} />
              {err.scheduled_date && (
                <p className="text-xs text-destructive">{err.scheduled_date.message}</p>
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="task-deadline">Deadline (optional)</Label>
              <Input id="task-deadline" type="date" {...form.register("deadline_date")} />
              {err.deadline_date && (
                <p className="text-xs text-destructive">{err.deadline_date.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="task-start">Start</Label>
              <Input id="task-start" type="time" {...form.register("start_time")} />
              {err.start_time && (
                <p className="text-xs text-destructive">{err.start_time.message}</p>
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="task-end">End</Label>
              <Input id="task-end" type="time" {...form.register("end_time")} />
              {err.end_time && <p className="text-xs text-destructive">{err.end_time.message}</p>}
            </div>
          </div>

          {/* Priority + Energy share a row; Repeats wraps below on narrow
              screens so no dropdown value is ever clipped. */}
          <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3">
            <Field label="Priority" error={err.priority?.message}>
              <Select
                value={values.priority}
                onValueChange={(v) => form.setValue("priority", v as TaskFormValues["priority"], { shouldValidate: true })}
              >
                <SelectTrigger className="w-full min-w-0"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ALL_PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>{PRIORITY_LABELS[p]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Energy" error={err.energy?.message}>
              <Select
                value={values.energy}
                onValueChange={(v) => form.setValue("energy", v as TaskFormValues["energy"], { shouldValidate: true })}
              >
                <SelectTrigger className="w-full min-w-0"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ALL_ENERGY.map((e) => (
                    <SelectItem key={e} value={e}>{ENERGY_TRIGGER_LABELS[e]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Repeats" error={err.recurrence?.message} className="col-span-2 min-[480px]:col-span-1">
              <Select
                value={values.recurrence}
                onValueChange={(v) => form.setValue("recurrence", v as TaskFormValues["recurrence"], { shouldValidate: true })}
              >
                <SelectTrigger className="w-full min-w-0"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ALL_RECURRENCE.map((r) => (
                    <SelectItem key={r} value={r}>{RECURRENCE_LABELS[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-notes">Notes (optional)</Label>
            <Textarea id="task-notes" rows={2} {...form.register("notes")} />
            {err.notes && <p className="text-xs text-destructive">{err.notes.message}</p>}
          </div>

          {outsideWakingHours && (
            <p className="flex items-start gap-2 rounded-lg bg-secondary p-3 text-xs text-secondary-foreground">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              This slot sits outside your usual waking hours — you can still save it.
            </p>
          )}
          {slot.conflicts.length > 0 && (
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
              <p className="mt-1 opacity-80">You can still save it — nothing is moved for you.</p>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              {task ? "Save changes" : "Add task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string | undefined;
  className?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function emptyValues(
  defaults: Partial<TaskFormValues> | undefined,
  profile: Profile | null,
): TaskFormValues {
  const duration = profile?.default_task_duration_minutes ?? 30;
  return {
    title: "",
    description: "",
    category: "personal",
    scheduled_date: todayISO(),
    start_time: "09:00",
    end_time: addMinutesToTime("09:00", duration),
    priority: "medium",
    deadline_date: "",
    energy: "medium",
    recurrence: "none",
    notes: "",
    ...defaults,
  };
}

function taskToValues(task: Task): TaskFormValues {
  return {
    title: task.title,
    description: task.description ?? "",
    category: task.category,
    scheduled_date: task.scheduled_date,
    start_time: task.start_time,
    end_time: task.end_time,
    priority: task.priority,
    deadline_date: task.deadline_date ?? "",
    energy: task.energy,
    recurrence: task.recurrence,
    notes: task.notes ?? "",
  };
}
