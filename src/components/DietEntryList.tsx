import { DietEntry } from "@/types";
import { MEAL_TYPE_LABELS, MEAL_TYPE_ORDER } from "@/lib/constants";

export function DietEntryList({ entries }: { entries: DietEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-gray-500">No meals logged for this day yet.</p>;
  }

  const grouped = MEAL_TYPE_ORDER.map((mealType) => ({
    mealType,
    items: entries.filter((e) => e.mealType === mealType),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-4">
      {grouped.map(({ mealType, items }) => (
        <div key={mealType}>
          <h3 className="mb-1 text-sm font-semibold text-gray-700">{MEAL_TYPE_LABELS[mealType]}</h3>
          <ul className="space-y-1">
            {items.map((entry) => (
              <li key={entry.id} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="flex-1">{entry.description}</span>
                {entry.isHighProtein && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    high-protein
                  </span>
                )}
                {entry.source === "WHATSAPP" && (
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                    WhatsApp
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
