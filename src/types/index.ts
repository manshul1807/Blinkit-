export type PersonKey = "MOM" | "DAD";

export type TimeOfDay = "MORNING" | "AFTERNOON" | "EVENING" | "NIGHT";
export type MealType = "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";
export type MarkerCategory = "CARDIOVASCULAR" | "METABOLIC" | "RESPIRATORY" | "SLEEP" | "PAIN" | "WELLNESS";
export type AdherenceStatus = "TAKEN" | "MISSED" | "SKIPPED";
export type EntrySource = "MANUAL" | "WHATSAPP";
export type MedicineFrequency = "DAILY" | "AS_NEEDED" | "WEEKLY";

export interface MarkerType {
  id: string;
  key: string;
  label: string;
  unit: string;
  category: MarkerCategory;
  normalRangeLow: number | null;
  normalRangeHigh: number | null;
  hasSecondaryValue: boolean;
  secondaryLabel: string | null;
  secondaryUnit: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface HealthReading {
  id: string;
  personId: string;
  markerTypeId: string;
  markerType?: MarkerType;
  value: number;
  secondaryValue: number | null;
  context: string | null;
  note: string | null;
  recordedAt: string;
  source: EntrySource;
}

export interface Medicine {
  id: string;
  personId: string;
  name: string;
  dosage: string;
  purposeTag: string;
  frequency: MedicineFrequency;
  timesOfDay: string;
  isActive: boolean;
  notes: string | null;
}

export interface MedicineLog {
  id: string;
  personId: string;
  medicineId: string;
  scheduledFor: string;
  timeOfDay: TimeOfDay;
  status: AdherenceStatus;
  source: EntrySource;
  note: string | null;
}

export interface DietEntry {
  id: string;
  personId: string;
  date: string;
  mealType: MealType;
  description: string;
  isHighProtein: boolean;
  source: EntrySource;
}

export interface ParsedHealthReadingEntry {
  type: "health_reading";
  personKey: PersonKey;
  markerTypeKey: string;
  value: number;
  secondaryValue?: number;
  context?: string;
  note?: string;
}

export interface ParsedMedicineLogEntry {
  type: "medicine_log";
  personKey: PersonKey;
  medicineId: string;
  status: "TAKEN" | "MISSED" | "SKIPPED";
  timeOfDay: "MORNING" | "AFTERNOON" | "EVENING" | "NIGHT";
}

export interface ParsedDietEntry {
  type: "diet_entry";
  personKey: PersonKey;
  mealType: "BREAKFAST" | "LUNCH" | "DINNER" | "SNACK";
  description: string;
  isHighProtein?: boolean;
}

export type ParsedEntry =
  | ParsedHealthReadingEntry
  | ParsedMedicineLogEntry
  | ParsedDietEntry;

export interface ParsedLogResult {
  entries: ParsedEntry[];
  confidence: number;
  clarifyingQuestion?: string;
}

export interface ParserContextPerson {
  id: string;
  name: PersonKey;
  displayName: string;
  whatsappNumber: string | null;
}

export interface ParserContextMedicine {
  id: string;
  personId: string;
  name: string;
  purposeTag: string;
}

export interface ParserContextMarkerType {
  id: string;
  key: string;
  label: string;
  unit: string;
  hasSecondaryValue: boolean;
  secondaryLabel: string | null;
}

export interface ParserContext {
  persons: ParserContextPerson[];
  medicines: ParserContextMedicine[];
  markerTypes: ParserContextMarkerType[];
}
