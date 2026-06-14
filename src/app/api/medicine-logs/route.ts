import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { startOfDay } from "@/lib/dates";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const personId = params.get("personId");
  if (!personId) {
    return NextResponse.json({ error: "personId is required" }, { status: 400 });
  }

  const dateParam = params.get("date");
  const rangeDays = params.get("rangeDays");

  let where: { personId: string; scheduledFor?: { gte: Date; lte?: Date } };
  if (dateParam) {
    const day = startOfDay(new Date(dateParam));
    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);
    where = { personId, scheduledFor: { gte: day, lte: new Date(nextDay.getTime() - 1) } };
  } else if (rangeDays) {
    const start = startOfDay(new Date());
    start.setDate(start.getDate() - (parseInt(rangeDays, 10) - 1));
    where = { personId, scheduledFor: { gte: start } };
  } else {
    where = { personId };
  }

  const logs = await prisma.medicineLog.findMany({ where, orderBy: { scheduledFor: "asc" } });
  return NextResponse.json(logs);
}

const upsertSchema = z.object({
  personId: z.string(),
  medicineId: z.string(),
  scheduledFor: z.string(),
  timeOfDay: z.enum(["MORNING", "AFTERNOON", "EVENING", "NIGHT"]),
  status: z.enum(["TAKEN", "MISSED", "SKIPPED"]),
  source: z.enum(["MANUAL", "WHATSAPP"]).optional(),
  note: z.string().nullable().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = upsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const { personId, medicineId, scheduledFor, timeOfDay, status, source, note } = parsed.data;
  const scheduledForDate = startOfDay(new Date(scheduledFor));

  const log = await prisma.medicineLog.upsert({
    where: { medicineId_scheduledFor_timeOfDay: { medicineId, scheduledFor: scheduledForDate, timeOfDay } },
    update: { status, source: source ?? "MANUAL", note },
    create: {
      personId,
      medicineId,
      scheduledFor: scheduledForDate,
      timeOfDay,
      status,
      source: source ?? "MANUAL",
      note,
    },
  });

  return NextResponse.json(log, { status: 201 });
}
