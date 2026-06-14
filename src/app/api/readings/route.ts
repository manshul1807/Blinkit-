import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { rangeStartDate, type DateRange } from "@/lib/dates";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const personId = params.get("personId");
  if (!personId) {
    return NextResponse.json({ error: "personId is required" }, { status: 400 });
  }

  if (params.get("latest") === "true") {
    const keys = (params.get("keys") ?? "").split(",").filter(Boolean);
    const markerTypes = await prisma.markerType.findMany({ where: { key: { in: keys } } });

    const results = await Promise.all(
      markerTypes.map(async (markerType) => {
        const reading = await prisma.healthReading.findFirst({
          where: { personId, markerTypeId: markerType.id },
          orderBy: { recordedAt: "desc" },
        });
        const previous = reading
          ? await prisma.healthReading.findFirst({
              where: { personId, markerTypeId: markerType.id, recordedAt: { lt: reading.recordedAt } },
              orderBy: { recordedAt: "desc" },
            })
          : null;
        return { markerType, reading, previous };
      })
    );

    return NextResponse.json(results);
  }

  const markerTypeId = params.get("markerTypeId");
  const range = (params.get("range") as DateRange) ?? "30d";
  const startDate = rangeStartDate(range);

  const readings = await prisma.healthReading.findMany({
    where: {
      personId,
      ...(markerTypeId ? { markerTypeId } : {}),
      ...(startDate ? { recordedAt: { gte: startDate } } : {}),
    },
    include: { markerType: true },
    orderBy: { recordedAt: "asc" },
  });

  return NextResponse.json(readings);
}

const createSchema = z.object({
  personId: z.string(),
  markerTypeId: z.string(),
  value: z.number(),
  secondaryValue: z.number().nullable().optional(),
  context: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
  recordedAt: z.string().optional(),
  source: z.enum(["MANUAL", "WHATSAPP"]).optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const { recordedAt, ...rest } = parsed.data;
  const reading = await prisma.healthReading.create({
    data: {
      ...rest,
      recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
    },
  });
  return NextResponse.json(reading, { status: 201 });
}
