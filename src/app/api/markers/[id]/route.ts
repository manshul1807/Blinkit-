import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const patchSchema = z.object({
  label: z.string().min(1).optional(),
  unit: z.string().min(1).optional(),
  category: z.enum(["CARDIOVASCULAR", "METABOLIC", "RESPIRATORY", "SLEEP", "PAIN", "WELLNESS"]).optional(),
  normalRangeLow: z.number().nullable().optional(),
  normalRangeHigh: z.number().nullable().optional(),
  hasSecondaryValue: z.boolean().optional(),
  secondaryLabel: z.string().nullable().optional(),
  secondaryUnit: z.string().nullable().optional(),
  sortOrder: z.number().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const markerType = await prisma.markerType.update({ where: { id }, data: parsed.data });
  return NextResponse.json(markerType);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  // Soft delete - preserves history for existing HealthReadings.
  const markerType = await prisma.markerType.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json(markerType);
}
