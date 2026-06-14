"use client";

import { useState } from "react";
import { Button } from "./ui/Button";
import { Select } from "./ui/Select";
import { MEDICINE_PURPOSE_TAGS } from "@/lib/constants";
import { TIME_OF_DAY_LABELS, TIME_OF_DAY_ORDER } from "@/lib/dates";
import { TimeOfDay } from "@/types";

export function MedicineForm({ personId, onSaved }: { personId: string; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [purposeTag, setPurposeTag] = useState<string>(MEDICINE_PURPOSE_TAGS[0]);
  const [frequency, setFrequency] = useState<"DAILY" | "AS_NEEDED" | "WEEKLY">("DAILY");
  const [timesOfDay, setTimesOfDay] = useState<TimeOfDay[]>(["MORNING"]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleTime(time: TimeOfDay) {
    setTimesOfDay((prev) => (prev.includes(time) ? prev.filter((t) => t !== time) : [...prev, time]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !dosage.trim() || timesOfDay.length === 0) {
      setError("Please fill in name, dosage, and at least one time of day.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/medicines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personId,
          name,
          dosage,
          purposeTag,
          frequency,
          timesOfDay: timesOfDay.join(","),
        }),
      });
      if (!res.ok) throw new Error("Failed to save medicine");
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
          <label className="mb-1 block text-sm font-medium text-gray-700">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Metformin"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            required
          />
        </div>
        <div className="w-28">
          <label className="mb-1 block text-sm font-medium text-gray-700">Dosage</label>
          <input
            type="text"
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            placeholder="500mg"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            required
          />
        </div>
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Purpose</label>
          <Select value={purposeTag} onChange={(e) => setPurposeTag(e.target.value)} className="w-full">
            {MEDICINE_PURPOSE_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Frequency</label>
          <Select value={frequency} onChange={(e) => setFrequency(e.target.value as typeof frequency)} className="w-full">
            <option value="DAILY">Daily</option>
            <option value="AS_NEEDED">As needed</option>
            <option value="WEEKLY">Weekly</option>
          </Select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Time of day</label>
        <div className="flex flex-wrap gap-2">
          {TIME_OF_DAY_ORDER.map((time) => (
            <label
              key={time}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm ${
                timesOfDay.includes(time)
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                  : "border-gray-300 text-gray-600"
              }`}
            >
              <input
                type="checkbox"
                checked={timesOfDay.includes(time)}
                onChange={() => toggleTime(time)}
                className="hidden"
              />
              {TIME_OF_DAY_LABELS[time]}
            </label>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? "Saving..." : "Add medicine"}
      </Button>
    </form>
  );
}
