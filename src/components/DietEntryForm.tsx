"use client";

import { useState } from "react";
import { Button } from "./ui/Button";
import { Select } from "./ui/Select";
import { MEAL_TYPE_LABELS, MEAL_TYPE_ORDER } from "@/lib/constants";

export function DietEntryForm({
  personId,
  defaultDate,
  onSaved,
}: {
  personId: string;
  defaultDate: string;
  onSaved: () => void;
}) {
  const [date, setDate] = useState(defaultDate);
  const [mealType, setMealType] = useState(MEAL_TYPE_ORDER[0]);
  const [description, setDescription] = useState("");
  const [isHighProtein, setIsHighProtein] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!description.trim()) {
      setError("Please describe what was eaten.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/diet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personId, date, mealType, description, isHighProtein }),
      });
      if (!res.ok) throw new Error("Failed to save entry");
      onSaved();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Meal</label>
          <Select value={mealType} onChange={(e) => setMealType(e.target.value as typeof mealType)} className="w-full">
            {MEAL_TYPE_ORDER.map((m) => (
              <option key={m} value={m}>
                {MEAL_TYPE_LABELS[m]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">What was eaten?</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="e.g. 2 roti, moong dal, bhindi sabzi, curd"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          required
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={isHighProtein}
          onChange={(e) => setIsHighProtein(e.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
        />
        This meal is high in protein
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? "Saving..." : "Save meal"}
      </Button>
    </form>
  );
}
