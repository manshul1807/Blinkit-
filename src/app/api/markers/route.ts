import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const includeInactive = request.nextUrl.searchParams.get("includeInactive") === "true";
  const markerTypes = await prisma.markerType.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json(markerTypes);
}

const createSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  unit: z.string().min(1),
  category: z.enum(["CARDIOVASCULAR", "METABOLIC", "RESPIRATORY", "SLEEP", "PAIN", "WELLNESS"]),
  normalRangeLow: z.number().nullable().optional(),
  normalRangeHigh: z.number().nullable().optional(),
  hasSecondaryValue: z.boolean().optional(),
  secondaryLabel: z.string().nullable().optional(),
  secondaryUnit: z.string().nullable().optional(),
  sortOrder: z.number().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const markerType = await prisma.markerType.create({ data: parsed.data });
  return NextResponse.json(markerType, { status: 201 });
}
