import { PrismaClient, MarkerCategory, TimeOfDay, MealType, AdherenceStatus } from "@prisma/client";
import { subDays } from "date-fns";

const prisma = new PrismaClient();

const MARKER_TYPES: Array<{
  key: string;
  label: string;
  unit: string;
  category: MarkerCategory;
  normalRangeLow?: number;
  normalRangeHigh?: number;
  hasSecondaryValue?: boolean;
  secondaryLabel?: string;
  secondaryUnit?: string;
  sortOrder: number;
}> = [
  { key: "blood_pressure", label: "Blood Pressure", unit: "mmHg", category: "CARDIOVASCULAR", normalRangeLow: 90, normalRangeHigh: 120, hasSecondaryValue: true, secondaryLabel: "Diastolic", secondaryUnit: "mmHg", sortOrder: 1 },
  { key: "blood_sugar", label: "Blood Sugar", unit: "mg/dL", category: "METABOLIC", normalRangeLow: 70, normalRangeHigh: 140, sortOrder: 2 },
  { key: "hba1c", label: "HbA1c", unit: "%", category: "METABOLIC", normalRangeLow: 4, normalRangeHigh: 5.6, sortOrder: 3 },
  { key: "weight", label: "Weight", unit: "kg", category: "METABOLIC", sortOrder: 4 },
  { key: "heart_rate", label: "Heart Rate / Pulse", unit: "bpm", category: "CARDIOVASCULAR", normalRangeLow: 60, normalRangeHigh: 100, sortOrder: 5 },
  { key: "spo2", label: "SpO2 (Oxygen Saturation)", unit: "%", category: "RESPIRATORY", normalRangeLow: 95, normalRangeHigh: 100, sortOrder: 6 },
  { key: "peak_flow", label: "Peak Flow", unit: "L/min", category: "RESPIRATORY", sortOrder: 7 },
  { key: "breathlessness", label: "Breathlessness Level", unit: "/10", category: "RESPIRATORY", normalRangeLow: 0, normalRangeHigh: 3, sortOrder: 8 },
  { key: "sleep_hours", label: "Sleep Duration", unit: "hrs", category: "SLEEP", normalRangeLow: 6, normalRangeHigh: 8, sortOrder: 9 },
  { key: "sleep_quality", label: "Sleep Quality", unit: "/5", category: "SLEEP", normalRangeLow: 3, normalRangeHigh: 5, sortOrder: 10 },
  { key: "pain_level", label: "Pain Level (Knee)", unit: "/10", category: "PAIN", normalRangeLow: 0, normalRangeHigh: 3, sortOrder: 11 },
  { key: "hydration", label: "Hydration", unit: "glasses", category: "WELLNESS", normalRangeLow: 6, normalRangeHigh: 8, sortOrder: 12 },
  { key: "bowel_regularity", label: "Bowel Regularity", unit: "yes/no", category: "WELLNESS", sortOrder: 13 },
  { key: "mood_energy", label: "Mood / Energy", unit: "/5", category: "WELLNESS", normalRangeLow: 3, normalRangeHigh: 5, sortOrder: 14 },
];

async function main() {
  // Clear existing data (dev seed is idempotent/repeatable).
  await prisma.medicineLog.deleteMany();
  await prisma.healthReading.deleteMany();
  await prisma.dietEntry.deleteMany();
  await prisma.medicine.deleteMany();
  await prisma.markerType.deleteMany();
  await prisma.person.deleteMany();

  const markerTypes = await Promise.all(
    MARKER_TYPES.map((m) => prisma.markerType.create({ data: m }))
  );
  const markerByKey = Object.fromEntries(markerTypes.map((m) => [m.key, m]));

  const mom = await prisma.person.create({
    data: {
      name: "MOM",
      displayName: "Mom",
      heightCm: 152,
      targetWeightKg: 42,
      notes:
        "Diabetic, on diabetes medication and BP (hypertension) medication. Currently on a low-protein diet.",
    },
  });

  const dadCurrentWeight = 78;
  const dad = await prisma.person.create({
    data: {
      name: "DAD",
      displayName: "Dad",
      dateOfBirth: new Date(1964, 2, 15),
      heightCm: 170,
      targetWeightKg: dadCurrentWeight - 10,
      notes:
        "62 years old. Knee/leg pain, COPD, and sleep problems (on sleep medication). Currently on a low-protein diet.",
    },
  });

  // ---- Medicines ----
  await prisma.medicine.createMany({
    data: [
      { personId: mom.id, name: "Metformin", dosage: "500mg", purposeTag: "diabetes", frequency: "DAILY", timesOfDay: "MORNING,EVENING" },
      { personId: mom.id, name: "Amlodipine", dosage: "5mg", purposeTag: "BP", frequency: "DAILY", timesOfDay: "MORNING" },
      { personId: dad.id, name: "Tiotropium Inhaler", dosage: "1 puff", purposeTag: "COPD", frequency: "DAILY", timesOfDay: "MORNING" },
      { personId: dad.id, name: "Pain relief (as needed)", dosage: "1 tablet", purposeTag: "pain", frequency: "AS_NEEDED", timesOfDay: "AFTERNOON" },
      { personId: dad.id, name: "Sleep aid", dosage: "1 tablet", purposeTag: "sleep", frequency: "DAILY", timesOfDay: "NIGHT" },
    ],
  });

  // ---- Sample health readings (last 7 days) ----
  const momWeights = [57.5, 57.4, 57.3, 57.2, 57.2, 57.1, 57.0];
  const momSystolic = [134, 130, 132, 128, 130, 126, 129];
  const momDiastolic = [86, 84, 85, 82, 84, 81, 83];
  const momFastingSugar = [128, 132, 122, 126, 119, 124, 121];
  const momPostMealSugar = [178, 182, 170, 175, 168, 172, 165];

  const dadWeights = [78.4, 78.3, 78.2, 78.2, 78.1, 78.0, 78.0];
  const dadSpo2 = [94, 95, 93, 95, 94, 96, 95];
  const dadPeakFlow = [260, 255, 265, 250, 270, 258, 262];
  const dadBreathlessness = [4, 3, 4, 3, 3, 2, 3];
  const dadPain = [5, 4, 5, 4, 3, 4, 3];
  const dadSleepHours = [5, 4.5, 5.5, 4, 5, 5.5, 4.5];
  const dadSleepQuality = [2, 2, 3, 2, 2, 3, 2];

  for (let i = 6; i >= 0; i--) {
    const day = subDays(new Date(), i);
    const idx = 6 - i;

    await prisma.healthReading.createMany({
      data: [
        { personId: mom.id, markerTypeId: markerByKey.weight.id, value: momWeights[idx], recordedAt: day },
        { personId: mom.id, markerTypeId: markerByKey.blood_pressure.id, value: momSystolic[idx], secondaryValue: momDiastolic[idx], recordedAt: day },
        { personId: mom.id, markerTypeId: markerByKey.blood_sugar.id, value: momFastingSugar[idx], context: "fasting", recordedAt: day },
        { personId: mom.id, markerTypeId: markerByKey.blood_sugar.id, value: momPostMealSugar[idx], context: "post-meal", recordedAt: day },

        { personId: dad.id, markerTypeId: markerByKey.weight.id, value: dadWeights[idx], recordedAt: day },
        { personId: dad.id, markerTypeId: markerByKey.spo2.id, value: dadSpo2[idx], recordedAt: day },
        { personId: dad.id, markerTypeId: markerByKey.peak_flow.id, value: dadPeakFlow[idx], recordedAt: day },
        { personId: dad.id, markerTypeId: markerByKey.breathlessness.id, value: dadBreathlessness[idx], recordedAt: day },
        { personId: dad.id, markerTypeId: markerByKey.pain_level.id, value: dadPain[idx], recordedAt: day },
        { personId: dad.id, markerTypeId: markerByKey.sleep_hours.id, value: dadSleepHours[idx], recordedAt: day },
        { personId: dad.id, markerTypeId: markerByKey.sleep_quality.id, value: dadSleepQuality[idx], recordedAt: day },
      ],
    });
  }

  // A couple of one-off readings so every marker has at least one data point.
  await prisma.healthReading.createMany({
    data: [
      { personId: mom.id, markerTypeId: markerByKey.heart_rate.id, value: 76, recordedAt: new Date() },
      { personId: mom.id, markerTypeId: markerByKey.hydration.id, value: 6, recordedAt: new Date() },
      { personId: mom.id, markerTypeId: markerByKey.mood_energy.id, value: 4, recordedAt: new Date() },
      { personId: mom.id, markerTypeId: markerByKey.bowel_regularity.id, value: 1, recordedAt: new Date() },
      { personId: mom.id, markerTypeId: markerByKey.hba1c.id, value: 7.1, recordedAt: subDays(new Date(), 30) },

      { personId: dad.id, markerTypeId: markerByKey.heart_rate.id, value: 80, recordedAt: new Date() },
      { personId: dad.id, markerTypeId: markerByKey.hydration.id, value: 5, recordedAt: new Date() },
      { personId: dad.id, markerTypeId: markerByKey.mood_energy.id, value: 3, recordedAt: new Date() },
      { personId: dad.id, markerTypeId: markerByKey.bowel_regularity.id, value: 1, recordedAt: new Date() },
      { personId: dad.id, markerTypeId: markerByKey.blood_pressure.id, value: 124, secondaryValue: 80, recordedAt: new Date() },
    ],
  });

  // ---- Sample diet entries (last 2 days) ----
  const sampleMeals: Array<{ mealType: MealType; description: string; isHighProtein: boolean }> = [
    { mealType: "BREAKFAST", description: "Poha with peanuts and a cup of tea", isHighProtein: false },
    { mealType: "LUNCH", description: "2 roti, moong dal, bhindi sabzi, curd", isHighProtein: true },
    { mealType: "DINNER", description: "Rice, dal, mixed vegetable curry", isHighProtein: false },
    { mealType: "SNACK", description: "Tea and biscuits", isHighProtein: false },
  ];

  for (let i = 1; i >= 0; i--) {
    const day = subDays(new Date(), i);
    for (const person of [mom, dad]) {
      for (const meal of sampleMeals) {
        await prisma.dietEntry.create({
          data: {
            personId: person.id,
            date: day,
            mealType: meal.mealType,
            description: meal.description,
            isHighProtein: meal.isHighProtein,
          },
        });
      }
    }
  }

  // ---- Sample medicine adherence logs (last 2 days) ----
  const medicines = await prisma.medicine.findMany();
  for (let i = 2; i >= 1; i--) {
    const day = subDays(new Date(), i);
    for (const medicine of medicines) {
      const slots = medicine.timesOfDay.split(",") as TimeOfDay[];
      for (const slot of slots) {
        const status: AdherenceStatus = Math.random() > 0.15 ? "TAKEN" : "MISSED";
        await prisma.medicineLog.create({
          data: {
            personId: medicine.personId,
            medicineId: medicine.id,
            scheduledFor: day,
            timeOfDay: slot,
            status,
          },
        });
      }
    }
  }

  console.log("Seed complete:", { mom: mom.displayName, dad: dad.displayName, markerTypes: markerTypes.length, medicines: medicines.length });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
