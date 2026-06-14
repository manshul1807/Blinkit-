"use client";

import { useEffect, useState, useCallback } from "react";
import { Medicine, MedicineLog, TimeOfDay } from "@/types";
import { TIME_OF_DAY_LABELS, parseTimesOfDay } from "@/lib/dates";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function MedicineAdherenceChecklist({ personId }: { personId: string }) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [logs, setLogs] = useState<MedicineLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<string | null>(null);
  const date = todayKey();

  const load = useCallback(() => {
    Promise.all([
      fetch(`/api/medicines?personId=${personId}`).then((r) => r.json()),
      fetch(`/api/medicine-logs?personId=${personId}&date=${date}`).then((r) => r.json()),
    ])
      .then(([m, l]) => {
        setMedicines(m);
        setLogs(l);
      })
      .finally(() => setLoading(false));
  }, [personId, date]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggle(medicineId: string, timeOfDay: TimeOfDay, currentlyTaken: boolean) {
    setPending(`${medicineId}-${timeOfDay}`);
    try {
      await fetch("/api/medicine-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personId,
          medicineId,
          scheduledFor: date,
          timeOfDay,
          status: currentlyTaken ? "MISSED" : "TAKEN",
        }),
      });
      load();
    } finally {
      setPending(null);
    }
  }

  if (loading) {
    return <div className="h-24 animate-pulse rounded-lg bg-gray-100" />;
  }

  if (medicines.length === 0) {
    return <p className="text-sm text-gray-500">No medicines configured yet. Add one on the Medicines page.</p>;
  }

  return (
    <div className="space-y-3">
      {medicines.map((medicine) => {
        const slots = parseTimesOfDay(medicine.timesOfDay);
        return (
          <div key={medicine.id} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900">
                {medicine.name} <span className="text-gray-500">({medicine.dosage})</span>
              </p>
              <p className="text-xs text-gray-400">{medicine.purposeTag}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {slots.map((slot) => {
                const log = logs.find((l) => l.medicineId === medicine.id && l.timeOfDay === slot);
                const taken = log?.status === "TAKEN";
                const key = `${medicine.id}-${slot}`;
                return (
                  <label
                    key={slot}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      taken
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                        : "border-gray-300 text-gray-600"
                    } ${pending === key ? "opacity-50" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={taken}
                      disabled={pending === key}
                      onChange={() => toggle(medicine.id, slot, taken)}
                      className="h-3.5 w-3.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    {TIME_OF_DAY_LABELS[slot]}
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
