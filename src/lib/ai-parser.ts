import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { ParsedLogResult, ParserContext } from "@/types";

const MODEL = "claude-sonnet-4-5-20250929";
const TOOL_NAME = "log_health_data";

const healthReadingSchema = z.object({
  type: z.literal("health_reading"),
  personKey: z.enum(["MOM", "DAD"]),
  markerTypeKey: z.string(),
  value: z.number(),
  secondaryValue: z.number().optional(),
  context: z.string().optional(),
  note: z.string().optional(),
});

const medicineLogSchema = z.object({
  type: z.literal("medicine_log"),
  personKey: z.enum(["MOM", "DAD"]),
  medicineId: z.string(),
  status: z.enum(["TAKEN", "MISSED", "SKIPPED"]),
  timeOfDay: z.enum(["MORNING", "AFTERNOON", "EVENING", "NIGHT"]),
});

const dietEntrySchema = z.object({
  type: z.literal("diet_entry"),
  personKey: z.enum(["MOM", "DAD"]),
  mealType: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]),
  description: z.string(),
  isHighProtein: z.boolean().optional(),
});

const parsedEntrySchema = z.discriminatedUnion("type", [healthReadingSchema, medicineLogSchema, dietEntrySchema]);

const parsedLogResultSchema = z.object({
  entries: z.array(parsedEntrySchema),
  confidence: z.number().min(0).max(1),
  clarifyingQuestion: z.string().optional(),
});

const FALLBACK_QUESTION = "Sorry, I couldn't understand that. Could you try sending it again?";

function buildToolSchema(context: ParserContext) {
  const markerKeys = context.markerTypes.map((m) => m.key);
  const medicineIds = context.medicines.map((m) => m.id);

  return {
    name: TOOL_NAME,
    description:
      "Record structured health-tracking entries extracted from a family member's WhatsApp message (text or voice transcript).",
    input_schema: {
      type: "object" as const,
      properties: {
        confidence: {
          type: "number",
          description:
            "How confident you are (0-1) that the entries below correctly and completely capture the message.",
        },
        clarifyingQuestion: {
          type: "string",
          description:
            "If the message is ambiguous, incomplete, or you are not confident, a short WhatsApp-friendly question to ask the sender. Omit if confidence is high.",
        },
        entries: {
          type: "array",
          description: "Zero or more structured entries extracted from the message.",
          items: {
            type: "object",
            properties: {
              type: { type: "string", enum: ["health_reading", "medicine_log", "diet_entry"] },
              personKey: { type: "string", enum: ["MOM", "DAD"] },
              markerTypeKey: {
                type: "string",
                enum: markerKeys,
                description: "Required for type=health_reading.",
              },
              value: { type: "number", description: "Required for type=health_reading." },
              secondaryValue: {
                type: "number",
                description: "Secondary value, e.g. diastolic blood pressure, if applicable.",
              },
              context: {
                type: "string",
                description: "e.g. 'fasting', 'post-meal', or 'random' for blood sugar readings.",
              },
              note: { type: "string" },
              medicineId: {
                type: "string",
                enum: medicineIds,
                description: "Required for type=medicine_log.",
              },
              status: {
                type: "string",
                enum: ["TAKEN", "MISSED", "SKIPPED"],
                description: "Required for type=medicine_log.",
              },
              timeOfDay: {
                type: "string",
                enum: ["MORNING", "AFTERNOON", "EVENING", "NIGHT"],
                description: "Required for type=medicine_log and helpful for type=health_reading context.",
              },
              mealType: {
                type: "string",
                enum: ["BREAKFAST", "LUNCH", "DINNER", "SNACK"],
                description: "Required for type=diet_entry.",
              },
              description: { type: "string", description: "Required for type=diet_entry." },
              isHighProtein: { type: "boolean" },
            },
            required: ["type", "personKey"],
          },
        },
      },
      required: ["entries", "confidence"],
    },
  };
}

function buildSystemPrompt(context: ParserContext): string {
  return [
    "You are a structured-data extraction assistant for a private family health dashboard.",
    "The family includes the following people (use their `name` as personKey: 'MOM' or 'DAD'):",
    JSON.stringify(context.persons, null, 2),
    "Active medicines (for medicine_log entries, use the matching `id` as medicineId):",
    JSON.stringify(context.medicines, null, 2),
    "Health marker types (for health_reading entries, use the matching `key` as markerTypeKey):",
    JSON.stringify(context.markerTypes, null, 2),
    "",
    "Read the incoming WhatsApp message. It may be a transcript of a voice note and may be in Hindi,",
    "English, or Hinglish. Extract zero or more entries:",
    "",
    "- health_reading: vitals/measurements (e.g. 'BP is 130 over 85', 'sugar fasting 110', 'weight 56.5 kg').",
    "  For blood pressure, value = systolic and secondaryValue = diastolic.",
    "  For blood sugar, set context to 'fasting', 'post-meal', or 'random' if mentioned.",
    "- medicine_log: when the person says they took, missed, or skipped a medicine",
    "  (e.g. 'I took my sugar tablet', 'papa ne raat ki dawai le li').",
    "  Match the medicine by name or purpose from the medicines list above and use its id.",
    "  Infer timeOfDay from what's mentioned, or from the time the message was sent.",
    "- diet_entry: when the person describes a meal they ate. Set isHighProtein to true only if the meal",
    "  clearly contains protein-rich items (dal, paneer, eggs, curd, milk, meat, fish, sprouts, nuts, soy,",
    "  etc.) in a meaningful quantity.",
    "",
    "If the message doesn't map to any of the above (e.g. a greeting), return an empty entries array",
    "with confidence 1 and no clarifyingQuestion.",
    "If something is ambiguous or missing required information, lower the confidence (below 0.6) and",
    "ask a short, friendly clarifyingQuestion in the same language style as the message.",
    "Always respond by calling the log_health_data tool.",
  ].join("\n");
}

/**
 * Parses a WhatsApp message (text or voice transcript) into structured dashboard entries using Claude.
 * Returns a low-confidence result with a clarifyingQuestion if ANTHROPIC_API_KEY is not configured,
 * or if the model's response can't be understood.
 */
export async function parseHealthLogMessage(text: string, context: ParserContext): Promise<ParsedLogResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      entries: [],
      confidence: 0,
      clarifyingQuestion:
        "AI message parsing isn't set up yet (missing ANTHROPIC_API_KEY). Please log this on the dashboard for now.",
    };
  }

  const anthropic = new Anthropic({ apiKey });

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: buildSystemPrompt(context),
    tools: [buildToolSchema(context)],
    tool_choice: { type: "tool", name: TOOL_NAME },
    messages: [{ role: "user", content: text }],
  });

  const toolUse = message.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    return { entries: [], confidence: 0, clarifyingQuestion: FALLBACK_QUESTION };
  }

  const parsed = parsedLogResultSchema.safeParse(toolUse.input);
  if (!parsed.success) {
    return { entries: [], confidence: 0, clarifyingQuestion: FALLBACK_QUESTION };
  }

  return parsed.data;
}
