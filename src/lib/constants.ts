import { MealType } from "@/types";

export const MEAL_TYPE_ORDER: MealType[] = [
  "BREAKFAST",
  "LUNCH",
  "DINNER",
  "SNACK",
];

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  DINNER: "Dinner",
  SNACK: "Snack",
};

export const MEDICINE_PURPOSE_TAGS = [
  "diabetes",
  "BP",
  "COPD",
  "sleep",
  "pain",
  "other",
] as const;

export const MARKER_CATEGORY_LABELS: Record<string, string> = {
  CARDIOVASCULAR: "Cardiovascular",
  METABOLIC: "Metabolic",
  RESPIRATORY: "Respiratory",
  SLEEP: "Sleep",
  PAIN: "Pain",
  WELLNESS: "Wellness",
};

export interface ProteinReferenceItem {
  food: string;
  servingSize: string;
  proteinGrams: number;
  category: string;
}

/**
 * General informational reference only - not medical or dietary advice.
 * Approximate protein content of common Indian foods, used on the
 * /diet/protein-reference page to help with self-monitoring.
 */
export const PROTEIN_REFERENCE: ProteinReferenceItem[] = [
  { food: "Toor dal (cooked)", servingSize: "100g", proteinGrams: 7, category: "Dals & Legumes" },
  { food: "Moong dal (cooked)", servingSize: "100g", proteinGrams: 7.5, category: "Dals & Legumes" },
  { food: "Chana dal (cooked)", servingSize: "100g", proteinGrams: 8, category: "Dals & Legumes" },
  { food: "Rajma / kidney beans (cooked)", servingSize: "100g", proteinGrams: 8.5, category: "Dals & Legumes" },
  { food: "Chickpeas / chole (cooked)", servingSize: "100g", proteinGrams: 8.9, category: "Dals & Legumes" },
  { food: "Sprouted moong (cooked)", servingSize: "100g", proteinGrams: 7, category: "Dals & Legumes" },
  { food: "Paneer", servingSize: "100g", proteinGrams: 18, category: "Dairy" },
  { food: "Curd / yogurt", servingSize: "100g", proteinGrams: 3.5, category: "Dairy" },
  { food: "Milk", servingSize: "100ml", proteinGrams: 3.4, category: "Dairy" },
  { food: "Greek yogurt", servingSize: "100g", proteinGrams: 9, category: "Dairy" },
  { food: "Egg (whole, boiled)", servingSize: "1 egg (~50g)", proteinGrams: 6, category: "Eggs & Meat" },
  { food: "Chicken breast (cooked)", servingSize: "100g", proteinGrams: 27, category: "Eggs & Meat" },
  { food: "Fish (cooked, e.g. rohu)", servingSize: "100g", proteinGrams: 20, category: "Eggs & Meat" },
  { food: "Tofu", servingSize: "100g", proteinGrams: 8, category: "Other" },
  { food: "Almonds", servingSize: "28g (~23 nuts)", proteinGrams: 6, category: "Other" },
  { food: "Peanuts", servingSize: "28g", proteinGrams: 7, category: "Other" },
  { food: "Roti / chapati (whole wheat)", servingSize: "1 medium", proteinGrams: 3, category: "Grains" },
  { food: "Rice (cooked)", servingSize: "100g", proteinGrams: 2.7, category: "Grains" },
  { food: "Soybean (cooked)", servingSize: "100g", proteinGrams: 17, category: "Dals & Legumes" },
];
