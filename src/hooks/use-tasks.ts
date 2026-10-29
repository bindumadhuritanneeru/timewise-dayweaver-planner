// React Query bindings for tasks. Dashboard, planner, and task screens all
// read through these, so an update on one screen refreshes every screen.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createTask,
  deleteTask,
  getTask,
  listTasksInRange,
  updateTask,
} from "@/services/tasks.service";
import type { TaskFormValues, } from "@/lib/schemas";
import type { TaskPatch } from "@/lib/types";

export const taskKeys = {
  all: ["tasks"] as const,
  range: (from: string, to: string) => ["tasks", "range", from, to] as const,
  detail: (id: string) => ["tasks", "detail", id] as const,
};

export function useTasksRange(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: taskKeys.range(from, to),
    queryFn: () => listTasksInRange({ data: { from, to } }),
    enabled,
  });
}

export function useTask(id: string | undefined) {
  return useQuery({
    queryKey: taskKeys.detail(id ?? "none"),
    queryFn: () => getTask({ data: { id: id! } }),
    enabled: !!id,
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TaskFormValues) => createTask({ data: input }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: TaskPatch }) =>
      updateTask({ data: { id, patch } }),
    onSuccess: (task) => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
      if (task) qc.setQueryData(taskKeys.detail(task.id), task);
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTask({ data: { id } }),
    onSuccess: (_result, id) => {
      qc.invalidateQueries({ queryKey: taskKeys.all });
      qc.removeQueries({ queryKey: taskKeys.detail(id) });
    },
  });
}
