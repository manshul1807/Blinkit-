import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

const patchSchema = z.object({
  name: z.string().min(1).optional(),
  dosage: z.string().min(1).optional(),
  purposeTag: z.string().min(1).optional(),
  frequency: z.enum(["DAILY", "AS_NEEDED", "WEEKLY"]).optional(),
  timesOfDay: z.string().min(1).optional(),
  notes: z.string().nullable().optional(),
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

  const medicine = await prisma.medicine.update({ where: { id }, data: parsed.data });
  return NextResponse.json(medicine);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const medicine = await prisma.medicine.update({ where: { id }, data: { isActive: false } });
  return NextResponse.json(medicine);
}
