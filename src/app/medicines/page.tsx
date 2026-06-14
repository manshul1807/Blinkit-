"use client";

import { useCallback, useEffect, useState } from "react";
import { format, subDays } from "date-fns";
import { usePersonContext } from "@/components/PersonContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { MedicineForm } from "@/components/MedicineForm";
import { Medicine, MedicineLog } from "@/types";
import { MEDICINE_PURPOSE_TAGS } from "@/lib/constants";
import { TIME_OF_DAY_LABELS, parseTimesOfDay, startOfDay } from "@/lib/dates";

const FREQUENCY_LABELS: Record<string, string> = {
  DAILY: "Daily",
  AS_NEEDED: "As needed",
  WEEKLY: "Weekly",
};

const ADHERENCE_DAYS = 7;

function dayKey(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export default function MedicinesPage() {
  const { selectedPerson, loading: personLoading } = usePersonContext();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [logs, setLogs] = useState<MedicineLog[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(() => {
    if (!selectedPerson) return;
    Promise.all([
      fetch(`/api/medicines?personId=${selectedPerson.id}`).then((r) => r.json()),
      fetch(`/api/medicine-logs?personId=${selectedPerson.id}&rangeDays=${ADHERENCE_DAYS}`).then((r) => r.json()),
    ]).then(([m, l]) => {
      setMedicines(m);
      setLogs(l);
    });
  }, [selectedPerson]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  if (personLoading || !selectedPerson) {
    return <div className="h-40 animate-pulse rounded-lg bg-gray-100" />;
  }

  async function handleRemove(id: string) {
    await fetch(`/api/medicines/${id}`, { method: "DELETE" });
    setRefreshKey((k) => k + 1);
  }

  const grouped = MEDICINE_PURPOSE_TAGS.map((tag) => ({
    tag,
    items: medicines.filter((m) => m.purposeTag === tag),
  })).filter((g) => g.items.length > 0);

  const days = Array.from({ length: ADHERENCE_DAYS }, (_, i) => subDays(new Date(), ADHERENCE_DAYS - 1 - i));
  const today = startOfDay(new Date());

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Medicines</h1>
          <p className="mt-1 text-sm text-gray-500">{selectedPerson.displayName}&apos;s medications and adherence.</p>
        </div>
        <Button onClick={() => setShowForm(true)}>Add medicine</Button>
      </div>

      {medicines.length === 0 ? (
        <p className="text-sm text-gray-500">No medicines configured yet.</p>
      ) : (
        <div className="space-y-4">
          {grouped.map(({ tag, items }) => (
            <div key={tag}>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-400">{tag}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {items.map((medicine) => (
                  <Card key={medicine.id}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {medicine.name} <span className="text-gray-500">({medicine.dosage})</span>
                        </p>
                        <p className="mt-1 text-xs text-gray-400">{FREQUENCY_LABELS[medicine.frequency]}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemove(medicine.id)}
                        className="text-xs text-gray-400 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {parseTimesOfDay(medicine.timesOfDay).map((slot) => (
                        <span key={slot} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                          {TIME_OF_DAY_LABELS[slot]}
                        </span>
                      ))}
                    </div>
                    {medicine.notes && <p className="mt-2 text-xs text-gray-400">{medicine.notes}</p>}
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div>
        <h2 className="mb-3 text-base font-semibold text-gray-900">Last {ADHERENCE_DAYS} days adherence</h2>
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400">
                <th className="pb-2 pr-2 font-medium">Medicine</th>
                {days.map((day) => (
                  <th key={dayKey(day)} className="px-1 pb-2 text-center font-medium">
                    {format(day, "EEE d")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {medicines.map((medicine) => {
                const slots = parseTimesOfDay(medicine.timesOfDay);
                return (
                  <tr key={medicine.id} className="border-t border-gray-100">
                    <td className="py-2 pr-2 whitespace-nowrap text-gray-700">{medicine.name}</td>
                    {days.map((day) => {
                      const dayLogs = logs.filter(
                        (l) => l.medicineId === medicine.id && dayKey(new Date(l.scheduledFor)) === dayKey(day)
                      );
                      const takenCount = dayLogs.filter((l) => l.status === "TAKEN").length;
                      const total = slots.length;
                      const isPast = startOfDay(day) < today;

                      let display: string;
                      let classes: string;
                      if (total > 0 && takenCount === total) {
                        display = "✓";
                        classes = "bg-emerald-100 text-emerald-700";
                      } else if (takenCount === 0) {
                        if (isPast) {
                          display = "✗";
                          classes = "bg-red-50 text-red-500";
                        } else {
                          display = "–";
                          classes = "bg-gray-50 text-gray-300";
                        }
                      } else {
                        display = `${takenCount}/${total}`;
                        classes = "bg-amber-50 text-amber-700";
                      }

                      return (
                        <td key={dayKey(day)} className="px-1 py-2 text-center">
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${classes}`}
                          >
                            {display}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>

      {showForm && (
        <Modal title="Add medicine" onClose={() => setShowForm(false)}>
          <MedicineForm
            personId={selectedPerson.id}
            onSaved={() => {
              setShowForm(false);
              setRefreshKey((k) => k + 1);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
