import { TimeOfDay } from "@/types";

export const TIME_OF_DAY_ORDER: TimeOfDay[] = [
  "MORNING",
  "AFTERNOON",
  "EVENING",
  "NIGHT",
];

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  MORNING: "Morning",
  AFTERNOON: "Afternoon",
  EVENING: "Evening",
  NIGHT: "Night",
};

/** Hour boundaries (24h, local server time) used by the reminder cron and webhook. */
export function getTimeOfDaySlot(date: Date = new Date()): TimeOfDay {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return "MORNING";
  if (hour >= 11 && hour < 16) return "AFTERNOON";
  if (hour >= 16 && hour < 20) return "EVENING";
  return "NIGHT";
}

/** Midnight (local time) for the given date, used as the canonical "day" key for logs. */
export function startOfDay(date: Date = new Date()): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function parseTimesOfDay(value: string): TimeOfDay[] {
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean) as TimeOfDay[];
}

export function serializeTimesOfDay(values: TimeOfDay[]): string {
  return values.join(",");
}

export type DateRange = "7d" | "30d" | "90d" | "all";

export function rangeStartDate(range: DateRange): Date | null {
  if (range === "all") return null;
  const days = { "7d": 7, "30d": 30, "90d": 90 }[range];
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}
