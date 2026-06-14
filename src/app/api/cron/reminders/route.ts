import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendWhatsAppTemplate } from "@/lib/whatsapp";
import { getTimeOfDaySlot, parseTimesOfDay, startOfDay, TIME_OF_DAY_LABELS } from "@/lib/dates";

interface ReminderSummary {
  person: string;
  medicine: string;
}

interface DietPromptSummary {
  person: string;
}

/**
 * Checks for due medicine reminders and evening diet-logging prompts, and sends them via WhatsApp
 * message templates. Intended to be triggered by a scheduler (e.g. Vercel Cron, cron-job.org) roughly
 * once per hour. If CRON_SECRET is set, requires `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const slot = getTimeOfDaySlot(now);
  const today = startOfDay(now);

  const persons = await prisma.person.findMany({ where: { whatsappNumber: { not: null } } });

  const medicineReminders: ReminderSummary[] = [];
  for (const person of persons) {
    if (!person.whatsappNumber) continue;

    const medicines = await prisma.medicine.findMany({
      where: { personId: person.id, isActive: true, frequency: "DAILY" },
    });

    for (const medicine of medicines) {
      const slots = parseTimesOfDay(medicine.timesOfDay);
      if (!slots.includes(slot)) continue;

      const log = await prisma.medicineLog.findUnique({
        where: { medicineId_scheduledFor_timeOfDay: { medicineId: medicine.id, scheduledFor: today, timeOfDay: slot } },
      });
      if (log?.status === "TAKEN") continue;

      await sendWhatsAppTemplate(person.whatsappNumber, "medicine_reminder", "en", [
        person.displayName,
        `${medicine.name} (${medicine.dosage})`,
        TIME_OF_DAY_LABELS[slot],
      ]);
      medicineReminders.push({ person: person.displayName, medicine: medicine.name });
    }
  }

  const dietPrompts: DietPromptSummary[] = [];
  if (slot === "EVENING" || slot === "NIGHT") {
    for (const person of persons) {
      if (!person.whatsappNumber) continue;

      const entries = await prisma.dietEntry.findMany({ where: { personId: person.id, date: today } });
      if (entries.length > 0) continue;

      await sendWhatsAppTemplate(person.whatsappNumber, "diet_log_prompt", "en", [person.displayName]);
      dietPrompts.push({ person: person.displayName });
    }
  }

  return NextResponse.json({ slot, medicineReminders, dietPrompts });
}
