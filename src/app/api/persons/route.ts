import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export async function GET() {
  const persons = await prisma.person.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(persons);
}

const patchSchema = z.object({
  id: z.string(),
  displayName: z.string().min(1).optional(),
  dateOfBirth: z.string().nullable().optional(),
  heightCm: z.number().positive().nullable().optional(),
  targetWeightKg: z.number().positive().nullable().optional(),
  notes: z.string().nullable().optional(),
  whatsappNumber: z.string().nullable().optional(),
});

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const { id, dateOfBirth, ...rest } = parsed.data;
  const person = await prisma.person.update({
    where: { id },
    data: {
      ...rest,
      ...(dateOfBirth !== undefined
        ? { dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null }
        : {}),
    },
  });
  return NextResponse.json(person);
}
