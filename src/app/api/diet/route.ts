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

  let where: { personId: string; date?: { gte: Date; lte?: Date } };
  if (dateParam) {
    const day = startOfDay(new Date(dateParam));
    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);
    where = { personId, date: { gte: day, lte: new Date(nextDay.getTime() - 1) } };
  } else if (rangeDays) {
    const start = startOfDay(new Date());
    start.setDate(start.getDate() - (parseInt(rangeDays, 10) - 1));
    where = { personId, date: { gte: start } };
  } else {
    where = { personId };
  }

  const entries = await prisma.dietEntry.findMany({ where, orderBy: { date: "asc" } });
  return NextResponse.json(entries);
}

const createSchema = z.object({
  personId: z.string(),
  date: z.string(),
  mealType: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]),
  description: z.string().min(1),
  isHighProtein: z.boolean().optional(),
  source: z.enum(["MANUAL", "WHATSAPP"]).optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const { date, ...rest } = parsed.data;
  const entry = await prisma.dietEntry.create({
    data: { ...rest, date: startOfDay(new Date(date)) },
  });
  return NextResponse.json(entry, { status: 201 });
}
