// Shared dialog orchestration for every task screen: create/edit form,
// details, postpone, and delete confirmation. Screens own the state through
// useTaskDialogs() and render <TaskDialogs /> once; the same database records
// back all of them, so edits anywhere refresh every screen.
import { useState } from "react";
import { TaskFormDialog } from "@/components/task-form-dialog";
import { TaskDetailsDialog } from "@/components/task-details-dialog";
import { PostponeDialog } from "@/components/postpone-dialog";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import type { TaskFormValues } from "@/lib/schemas";
import type { Profile, Task } from "@/lib/types";

export interface TaskDialogsState {
  formOpen: boolean;
  editing: Task | null;
  defaults: Partial<TaskFormValues> | undefined;
  details: Task | null;
  postponing: Task | null;
  deleting: Task | null;
  openCreate: (defaults?: Partial<TaskFormValues>) => void;
  openEdit: (task: Task) => void;
  setDetails: (task: Task | null) => void;
  setPostponing: (task: Task | null) => void;
  setDeleting: (task: Task | null) => void;
}

export function useTaskDialogs(): TaskDialogsState {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [defaults, setDefaults] = useState<Partial<TaskFormValues> | undefined>(undefined);
  const [details, setDetails] = useState<Task | null>(null);
  const [postponing, setPostponing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  return {
    formOpen,
    editing,
    defaults,
    details,
    postponing,
    deleting,
    openCreate: (d) => {
      setEditing(null);
      setDefaults(d);
      setFormOpen(true);
    },
    openEdit: (task) => {
      setDefaults(undefined);
      setEditing(task);
      setFormOpen(true);
    },
    setDetails,
    setPostponing,
    setDeleting,
    // The form dialog owns its own open flag.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  } as TaskDialogsState;
}

// `setFormOpen` is only used inside TaskDialogs below, so it is returned
// separately to keep the hook's public shape stable.
export function TaskDialogs({
  state,
  existingTasks,
  profile,
}: {
  state: ReturnType<typeof useTaskDialogs> & { setFormOpen: (open: boolean) => void };
  existingTasks: Task[];
  profile: Profile | null;
}) {
  return (
    <>
      <TaskFormDialog
        open={state.formOpen}
        onOpenChange={state.setFormOpen}
        task={state.editing}
        defaults={state.defaults}
        existingTasks={existingTasks}
        profile={profile}
      />
      <TaskDetailsDialog
        task={state.details}
        onOpenChange={(open) => {
          if (!open) state.setDetails(null);
        }}
        timeFormat={profile?.time_format ?? "12h"}
        onEdit={(task) => {
          state.setDetails(null);
          state.openEdit(task);
        }}
        onPostpone={(task) => {
          state.setDetails(null);
          state.setPostponing(task);
        }}
        onDelete={(task) => {
          state.setDetails(null);
          state.setDeleting(task);
        }}
      />
      <PostponeDialog
        task={state.postponing}
        onOpenChange={(open) => {
          if (!open) state.setPostponing(null);
        }}
        existingTasks={existingTasks}
        profile={profile}
      />
      <ConfirmDeleteDialog
        task={state.deleting}
        onOpenChange={(open) => {
          if (!open) state.setDeleting(null);
        }}
      />
    </>
  );
}
