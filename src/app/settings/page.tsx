"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePersonContext, Person } from "@/components/PersonContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { MarkerType, MarkerCategory } from "@/types";
import { MARKER_CATEGORY_LABELS } from "@/lib/constants";

const CATEGORY_OPTIONS: MarkerCategory[] = ["CARDIOVASCULAR", "METABOLIC", "RESPIRATORY", "SLEEP", "PAIN", "WELLNESS"];

function PersonProfileForm({ person, onSaved }: { person: Person; onSaved: () => void }) {
  const [displayName, setDisplayName] = useState(person.displayName);
  const [dateOfBirth, setDateOfBirth] = useState(person.dateOfBirth?.slice(0, 10) ?? "");
  const [heightCm, setHeightCm] = useState(person.heightCm?.toString() ?? "");
  const [targetWeightKg, setTargetWeightKg] = useState(person.targetWeightKg?.toString() ?? "");
  const [whatsappNumber, setWhatsappNumber] = useState(person.whatsappNumber ?? "");
  const [notes, setNotes] = useState(person.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await fetch("/api/persons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: person.id,
          displayName,
          dateOfBirth: dateOfBirth || null,
          heightCm: heightCm ? Number(heightCm) : null,
          targetWeightKg: targetWeightKg ? Number(targetWeightKg) : null,
          whatsappNumber: whatsappNumber || null,
          notes: notes || null,
        }),
      });
      onSaved();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Display name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            required
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Date of birth</label>
          <input
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Height (cm)</label>
          <input
            type="number"
            step="any"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Target weight (kg)</label>
          <input
            type="number"
            step="any"
            value={targetWeightKg}
            onChange={(e) => setTargetWeightKg(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">WhatsApp number</label>
        <input
          type="text"
          value={whatsappNumber}
          onChange={(e) => setWhatsappNumber(e.target.value)}
          placeholder="+91XXXXXXXXXX"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </Button>
        {saved && <span className="text-sm text-emerald-600">Saved</span>}
      </div>
    </form>
  );
}

function MarkerTypeRow({ markerType, onChanged }: { markerType: MarkerType; onChanged: () => void }) {
  const [pending, setPending] = useState(false);

  async function toggleActive() {
    setPending(true);
    try {
      await fetch(`/api/markers/${markerType.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !markerType.isActive }),
      });
      onChanged();
    } finally {
      setPending(false);
    }
  }

  return (
    <tr className="border-t border-gray-100">
      <td className="py-1.5 text-gray-900">{markerType.label}</td>
      <td className="py-1.5 text-gray-500">{markerType.key}</td>
      <td className="py-1.5 text-gray-500">{markerType.unit}</td>
      <td className="py-1.5 text-gray-500">{MARKER_CATEGORY_LABELS[markerType.category] ?? markerType.category}</td>
      <td className="py-1.5 text-gray-500">
        {markerType.normalRangeLow ?? "–"} – {markerType.normalRangeHigh ?? "–"}
      </td>
      <td className="py-1.5 text-right">
        <button
          type="button"
          disabled={pending}
          onClick={toggleActive}
          className={`text-xs font-medium disabled:opacity-50 ${
            markerType.isActive ? "text-gray-400 hover:text-red-600" : "text-emerald-600 hover:underline"
          }`}
        >
          {markerType.isActive ? "Deactivate" : "Activate"}
        </button>
      </td>
    </tr>
  );
}

function AddMarkerTypeForm({ onSaved }: { onSaved: () => void }) {
  const [key, setKey] = useState("");
  const [label, setLabel] = useState("");
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState<MarkerCategory>("WELLNESS");
  const [normalRangeLow, setNormalRangeLow] = useState("");
  const [normalRangeHigh, setNormalRangeHigh] = useState("");
  const [hasSecondaryValue, setHasSecondaryValue] = useState(false);
  const [secondaryLabel, setSecondaryLabel] = useState("");
  const [secondaryUnit, setSecondaryUnit] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!key.trim() || !label.trim() || !unit.trim()) {
      setError("Key, label, and unit are required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/markers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: key.trim(),
          label: label.trim(),
          unit: unit.trim(),
          category,
          normalRangeLow: normalRangeLow !== "" ? Number(normalRangeLow) : undefined,
          normalRangeHigh: normalRangeHigh !== "" ? Number(normalRangeHigh) : undefined,
          hasSecondaryValue,
          secondaryLabel: hasSecondaryValue && secondaryLabel ? secondaryLabel : undefined,
          secondaryUnit: hasSecondaryValue && secondaryUnit ? secondaryUnit : undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to create marker");
      setKey("");
      setLabel("");
      setUnit("");
      setNormalRangeLow("");
      setNormalRangeHigh("");
      setHasSecondaryValue(false);
      setSecondaryLabel("");
      setSecondaryUnit("");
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
          <label className="mb-1 block text-sm font-medium text-gray-700">Key (unique id)</label>
          <input
            type="text"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="e.g. cholesterol"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            required
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Label</label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Cholesterol"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            required
          />
        </div>
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Unit</label>
          <input
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="e.g. mg/dL"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            required
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Category</label>
          <Select value={category} onChange={(e) => setCategory(e.target.value as MarkerCategory)} className="w-full">
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {MARKER_CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Normal range low</label>
          <input
            type="number"
            step="any"
            value={normalRangeLow}
            onChange={(e) => setNormalRangeLow(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Normal range high</label>
          <input
            type="number"
            step="any"
            value={normalRangeHigh}
            onChange={(e) => setNormalRangeHigh(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={hasSecondaryValue}
          onChange={(e) => setHasSecondaryValue(e.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
        />
        Has a second value (e.g. diastolic blood pressure)
      </label>

      {hasSecondaryValue && (
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-gray-700">Secondary label</label>
            <input
              type="text"
              value={secondaryLabel}
              onChange={(e) => setSecondaryLabel(e.target.value)}
              placeholder="e.g. Diastolic"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-sm font-medium text-gray-700">Secondary unit</label>
            <input
              type="text"
              value={secondaryUnit}
              onChange={(e) => setSecondaryUnit(e.target.value)}
              placeholder="e.g. mmHg"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? "Adding..." : "Add marker type"}
      </Button>
    </form>
  );
}

export default function SettingsPage() {
  const { persons, refresh } = usePersonContext();
  const [markerTypes, setMarkerTypes] = useState<MarkerType[]>([]);

  const loadMarkerTypes = useCallback(() => {
    fetch("/api/markers?includeInactive=true")
      .then((r) => r.json())
      .then(setMarkerTypes);
  }, []);

  useEffect(() => {
    loadMarkerTypes();
  }, [loadMarkerTypes]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">Manage profiles and the health marker catalog.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {persons.map((person) => (
          <Card key={person.id}>
            <h2 className="mb-3 text-base font-semibold text-gray-900">{person.displayName}&apos;s profile</h2>
            <PersonProfileForm person={person} onSaved={refresh} />
          </Card>
        ))}
      </div>

      <Card>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Medicines</h2>
          <Link href="/medicines" className="text-sm font-medium text-emerald-700 hover:underline">
            Manage medicines →
          </Link>
        </div>
        <p className="text-sm text-gray-500">Add, edit, or remove medicines and their dosage schedules.</p>
      </Card>

      <div>
        <h2 className="mb-3 text-base font-semibold text-gray-900">Health marker catalog</h2>
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400">
                <th className="pb-2 font-medium">Label</th>
                <th className="pb-2 font-medium">Key</th>
                <th className="pb-2 font-medium">Unit</th>
                <th className="pb-2 font-medium">Category</th>
                <th className="pb-2 font-medium">Normal range</th>
                <th className="pb-2 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {markerTypes.map((markerType) => (
                <MarkerTypeRow key={markerType.id} markerType={markerType} onChanged={loadMarkerTypes} />
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <Card>
        <h2 className="mb-3 text-base font-semibold text-gray-900">Add a new marker type</h2>
        <AddMarkerTypeForm onSaved={loadMarkerTypes} />
      </Card>
    </div>
  );
}
