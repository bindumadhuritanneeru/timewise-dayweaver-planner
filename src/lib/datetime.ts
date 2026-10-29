// Date/time helpers. All dates and times are the user's LOCAL time;
// the database stores plain `yyyy-MM-dd` dates and `HH:mm` times.
import { addDays, differenceInCalendarDays, format } from "date-fns";

const pad = (n: number) => String(n).padStart(2, "0");

export function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y ?? 2024, (m ?? 1) - 1, d ?? 1);
}

export function toISODate(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  return toISODate(addDays(parseLocalDate(iso), days));
}

export function daysBetween(fromIso: string, toIso: string): number {
  return differenceInCalendarDays(parseLocalDate(toIso), parseLocalDate(fromIso));
}

export function formatTime(time: string, fmt: "12h" | "24h"): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  if (fmt === "24h") return `${pad(h)}:${pad(m)}`;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${period}`;
}

export function formatDayLabel(iso: string): string {
  const diff = daysBetween(todayISO(), iso);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return format(parseLocalDate(iso), "EEE, d MMM");
}

export function formatFullDate(iso: string): string {
  return format(parseLocalDate(iso), "EEEE, d MMMM yyyy");
}

export function formatShortDate(iso: string): string {
  return format(parseLocalDate(iso), "d MMM");
}

export function formatWeekday(iso: string): string {
  return format(parseLocalDate(iso), "EEE");
}

export function minutesFromTime(time: string): number {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
}

export function timeFromMinutes(total: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(total)));
  return `${pad(Math.floor(clamped / 60))}:${pad(clamped % 60)}`;
}

export function addMinutesToTime(time: string, minutes: number): string {
  return timeFromMinutes(minutesFromTime(time) + minutes);
}

export function durationBetween(start: string, end: string): number {
  return minutesFromTime(end) - minutesFromTime(start);
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function greetingForHour(hour: number): string {
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
