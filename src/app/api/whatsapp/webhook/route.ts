import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendWhatsAppText, downloadWhatsAppMedia } from "@/lib/whatsapp";
import { getTranscriptionProvider } from "@/lib/transcription";
import { parseHealthLogMessage } from "@/lib/ai-parser";
import { startOfDay, TIME_OF_DAY_LABELS } from "@/lib/dates";
import { MEAL_TYPE_LABELS } from "@/lib/constants";
import { ParserContext } from "@/types";

interface WhatsAppMessage {
  from: string;
  type: string;
  text?: { body: string };
  audio?: { id: string; mime_type?: string };
}

interface WhatsAppWebhookPayload {
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: WhatsAppMessage[];
      };
    }>;
  }>;
}

/** Meta webhook verification handshake. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const mode = params.get("hub.mode");
  const token = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");

  if (mode === "subscribe" && challenge && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

async function buildParserContext(): Promise<ParserContext> {
  const [persons, medicines, markerTypes] = await Promise.all([
    prisma.person.findMany(),
    prisma.medicine.findMany({ where: { isActive: true } }),
    prisma.markerType.findMany({ where: { isActive: true } }),
  ]);

  return {
    persons: persons.map((p) => ({ id: p.id, name: p.name, displayName: p.displayName, whatsappNumber: p.whatsappNumber })),
    medicines: medicines.map((m) => ({ id: m.id, personId: m.personId, name: m.name, purposeTag: m.purposeTag })),
    markerTypes: markerTypes.map((m) => ({
      id: m.id,
      key: m.key,
      label: m.label,
      unit: m.unit,
      hasSecondaryValue: m.hasSecondaryValue,
      secondaryLabel: m.secondaryLabel,
    })),
  };
}

async function handleIncomingMessage(message: WhatsAppMessage) {
  const from = message.from;
  const person = await prisma.person.findFirst({ where: { whatsappNumber: from } });
  if (!person) {
    console.log(`[whatsapp webhook] message from unrecognized number ${from}, ignoring`);
    return;
  }

  let text: string | null = null;
  if (message.type === "text" && message.text?.body) {
    text = message.text.body;
  } else if (message.type === "audio" && message.audio?.id) {
    const provider = getTranscriptionProvider();
    if (!provider) {
      await sendWhatsAppText(
        from,
        "Voice note logging isn't set up yet. Please send a text message, or log this on the dashboard."
      );
      return;
    }
    const media = await downloadWhatsAppMedia(message.audio.id);
    if (media) {
      text = await provider.transcribe(media.buffer, media.mimeType);
    }
  }

  if (!text) {
    await sendWhatsAppText(from, "Sorry, I couldn't read that message. Please try sending it as text.");
    return;
  }

  const context = await buildParserContext();
  const result = await parseHealthLogMessage(text, context);

  if (result.entries.length === 0 || result.confidence < 0.6) {
    await sendWhatsAppText(from, result.clarifyingQuestion ?? "Sorry, I didn't understand that. Could you rephrase?");
    return;
  }

  const today = startOfDay(new Date());
  const confirmations: string[] = [];

  for (const entry of result.entries) {
    const targetPerson = context.persons.find((p) => p.name === entry.personKey) ?? person;

    if (entry.type === "health_reading") {
      const markerType = await prisma.markerType.findUnique({ where: { key: entry.markerTypeKey } });
      if (!markerType) continue;
      await prisma.healthReading.create({
        data: {
          personId: targetPerson.id,
          markerTypeId: markerType.id,
          value: entry.value,
          secondaryValue: entry.secondaryValue ?? null,
          context: entry.context ?? null,
          note: entry.note ?? null,
          source: "WHATSAPP",
        },
      });
      confirmations.push(
        `Logged ${markerType.label}: ${entry.value}${entry.secondaryValue != null ? `/${entry.secondaryValue}` : ""} ${markerType.unit}`
      );
    } else if (entry.type === "medicine_log") {
      const medicine = await prisma.medicine.findUnique({ where: { id: entry.medicineId } });
      if (!medicine) continue;
      await prisma.medicineLog.upsert({
        where: {
          medicineId_scheduledFor_timeOfDay: {
            medicineId: medicine.id,
            scheduledFor: today,
            timeOfDay: entry.timeOfDay,
          },
        },
        update: { status: entry.status, source: "WHATSAPP" },
        create: {
          personId: targetPerson.id,
          medicineId: medicine.id,
          scheduledFor: today,
          timeOfDay: entry.timeOfDay,
          status: entry.status,
          source: "WHATSAPP",
        },
      });
      confirmations.push(`Marked ${medicine.name} as ${entry.status.toLowerCase()} (${TIME_OF_DAY_LABELS[entry.timeOfDay]})`);
    } else if (entry.type === "diet_entry") {
      await prisma.dietEntry.create({
        data: {
          personId: targetPerson.id,
          date: today,
          mealType: entry.mealType,
          description: entry.description,
          isHighProtein: entry.isHighProtein ?? false,
          source: "WHATSAPP",
        },
      });
      confirmations.push(`Logged ${MEAL_TYPE_LABELS[entry.mealType]}: ${entry.description}`);
    }
  }

  if (confirmations.length > 0) {
    await sendWhatsAppText(from, `Got it! ${confirmations.join(". ")}.`);
  } else if (result.clarifyingQuestion) {
    await sendWhatsAppText(from, result.clarifyingQuestion);
  }
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as WhatsAppWebhookPayload;

  try {
    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        for (const message of change.value?.messages ?? []) {
          await handleIncomingMessage(message);
        }
      }
    }
  } catch (err) {
    console.error("[whatsapp webhook] error handling message", err);
  }

  // Always return 200 so Meta doesn't retry the same payload.
  return NextResponse.json({ ok: true });
}
