"use client";

import { useState } from "react";
import { Button } from "./ui/Button";
import { Select } from "./ui/Select";
import { MarkerType } from "@/types";
import { MARKER_CATEGORY_LABELS } from "@/lib/constants";

export function MarkerReadingForm({
  personId,
  markerTypes,
  defaultMarkerTypeId,
  onSaved,
}: {
  personId: string;
  markerTypes: MarkerType[];
  defaultMarkerTypeId?: string;
  onSaved: () => void;
}) {
  const [markerTypeId, setMarkerTypeId] = useState(defaultMarkerTypeId ?? markerTypes[0]?.id ?? "");
  const [value, setValue] = useState("");
  const [secondaryValue, setSecondaryValue] = useState("");
  const [context, setContext] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const markerType = markerTypes.find((m) => m.id === markerTypeId);
  const isBloodSugar = markerType?.key === "blood_sugar";

  const groupedMarkerTypes = markerTypes.reduce<Record<string, MarkerType[]>>((acc, m) => {
    (acc[m.category] ??= []).push(m);
    return acc;
  }, {});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!markerTypeId || value === "") {
      setError("Please select a marker and enter a value.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/readings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personId,
          markerTypeId,
          value: Number(value),
          secondaryValue: secondaryValue !== "" ? Number(secondaryValue) : undefined,
          context: context || undefined,
          note: note || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to save reading");
      onSaved();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Marker</label>
        <Select value={markerTypeId} onChange={(e) => setMarkerTypeId(e.target.value)} className="w-full">
          {Object.entries(groupedMarkerTypes).map(([category, items]) => (
            <optgroup key={category} label={MARKER_CATEGORY_LABELS[category] ?? category}>
              {items.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.unit})
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Value {markerType ? `(${markerType.unit})` : ""}
          </label>
          <input
            type="number"
            step="any"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            required
          />
        </div>
        {markerType?.hasSecondaryValue && (
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              {markerType.secondaryLabel} {markerType.secondaryUnit ? `(${markerType.secondaryUnit})` : ""}
            </label>
            <input
              type="number"
              step="any"
              value={secondaryValue}
              onChange={(e) => setSecondaryValue(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}
      </div>

      {isBloodSugar && (
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Reading type</label>
          <Select value={context} onChange={(e) => setContext(e.target.value)} className="w-full">
            <option value="">Not specified</option>
            <option value="fasting">Fasting</option>
            <option value="post-meal">Post-meal</option>
            <option value="random">Random</option>
          </Select>
        </div>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Note (optional)</label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? "Saving..." : "Save reading"}
      </Button>
    </form>
  );
}
