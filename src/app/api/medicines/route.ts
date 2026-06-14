import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const personId = request.nextUrl.searchParams.get("personId");
  const includeInactive = request.nextUrl.searchParams.get("includeInactive") === "true";

  const medicines = await prisma.medicine.findMany({
    where: {
      ...(personId ? { personId } : {}),
      ...(includeInactive ? {} : { isActive: true }),
    },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(medicines);
}

const createSchema = z.object({
  personId: z.string(),
  name: z.string().min(1),
  dosage: z.string().min(1),
  purposeTag: z.string().min(1),
  frequency: z.enum(["DAILY", "AS_NEEDED", "WEEKLY"]).default("DAILY"),
  timesOfDay: z.string().min(1),
  notes: z.string().nullable().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const medicine = await prisma.medicine.create({ data: parsed.data });
  return NextResponse.json(medicine, { status: 201 });
}
