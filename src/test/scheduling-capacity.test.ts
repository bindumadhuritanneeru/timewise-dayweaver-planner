import { describe, expect, it } from "vitest";
import { freeIntervals, dailyCapacity } from "@/lib/scheduling";
import { todayISO } from "@/lib/datetime";
import type { Task } from "@/lib/types";

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-1",
    user_id: "user-1",
    title: "Study",
    description: null,
    category: "study",
    scheduled_date: "2026-11-06",
    start_time: "09:00",
    end_time: "11:00",
    priority: "medium",
    deadline_date: null,
    energy: "medium",
    recurrence: "none",
    status: "pending",
    notes: null,
    created_at: "2026-11-06T00:00:00.000Z",
    updated_at: "2026-11-06T00:00:00.000Z",
    ...overrides,
  };
}

describe("daily planning capacity", () => {
  it("keeps the waking window separate from the planning budget and excludes cancelled tasks", () => {
    const capacity = dailyCapacity(
      [task(), task({ id: "cancelled", start_time: "12:00", end_time: "15:00", status: "cancelled" })],
      { wakeUpTime: "07:00", sleepTime: "23:00", availabilityMinutes: 480 },
    );

    expect(capacity).toEqual({
      windowMinutes: 960,
      plannedMinutes: 120,
      availabilityMinutes: 480,
      remainingMinutes: 360,
      overCapacity: false,
    });
  });

  it("reports when non-cancelled scheduled time exceeds the daily budget", () => {
    const capacity = dailyCapacity(
      [task(), task({ id: "task-2", start_time: "12:00", end_time: "18:00" })],
      { wakeUpTime: "07:00", sleepTime: "23:00", availabilityMinutes: 480 },
    );

    expect(capacity.plannedMinutes).toBe(480);
    expect(capacity.remainingMinutes).toBe(0);
    expect(capacity.overCapacity).toBe(false);
  });

  it("reports exact over-budget time without allowing negative remaining capacity", () => {
    const capacity = dailyCapacity(
      [task(), task({ id: "task-2", start_time: "12:00", end_time: "19:00" })],
      { wakeUpTime: "07:00", sleepTime: "23:00", availabilityMinutes: 480 },
    );

    expect(capacity.plannedMinutes).toBe(540);
    expect(capacity.remainingMinutes).toBe(0);
    expect(capacity.overCapacity).toBe(true);
  });

  it("excludes elapsed waking hours from today's open gaps", () => {
    const now = new Date();
    now.setHours(12, 30, 0, 0);
    const gaps = freeIntervals(todayISO(), [], {
      wakeUpTime: "08:00",
      sleepTime: "22:00",
      now,
    });

    expect(gaps).toEqual([{ start: 750, end: 1320 }]);
  });
});