"use client";

import { useCallback, useEffect, useState } from "react";
import { format, differenceInYears } from "date-fns";
import { usePersonContext } from "@/components/PersonContext";
import { Card } from "@/components/ui/Card";
import { MedicineAdherenceChecklist } from "@/components/MedicineAdherenceChecklist";
import { QuickLogMenu } from "@/components/QuickLogMenu";
import { HealthReading, MarkerType } from "@/types";
import { calculateBmi, bmiCategory } from "@/lib/bmi";

const OVERVIEW_KEYS = ["blood_pressure", "blood_sugar", "weight", "spo2"];

interface LatestReadingEntry {
  markerType: MarkerType;
  reading: HealthReading | null;
  previous: HealthReading | null;
}

export default function OverviewPage() {
  const { selectedPerson, loading: personLoading } = usePersonContext();
  const [markerTypes, setMarkerTypes] = useState<MarkerType[]>([]);
  const [latest, setLatest] = useState<LatestReadingEntry[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetch("/api/markers")
      .then((r) => r.json())
      .then(setMarkerTypes);
  }, []);

  const loadLatest = useCallback(() => {
    if (!selectedPerson) return;
    fetch(`/api/readings?personId=${selectedPerson.id}&latest=true&keys=${OVERVIEW_KEYS.join(",")}`)
      .then((r) => r.json())
      .then(setLatest);
  }, [selectedPerson]);

  useEffect(() => {
    loadLatest();
  }, [loadLatest, refreshKey]);

  if (personLoading || !selectedPerson) {
    return <div className="h-40 animate-pulse rounded-lg bg-gray-100" />;
  }

  const weightEntry = latest.find((l) => l.markerType.key === "weight");
  const latestWeight = weightEntry?.reading?.value ?? null;
  const bmi = latestWeight && selectedPerson.heightCm ? calculateBmi(latestWeight, selectedPerson.heightCm) : null;
  const age = selectedPerson.dateOfBirth ? differenceInYears(new Date(), new Date(selectedPerson.dateOfBirth)) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">{selectedPerson.displayName}&apos;s Overview</h1>
        <p className="mt-1 text-sm text-gray-500">
          {age != null && <>{age} years old. </>}
          {bmi != null && (
            <>
              BMI {bmi.toFixed(1)} ({bmiCategory(bmi)}).{" "}
            </>
          )}
          {selectedPerson.targetWeightKg != null && <>Target weight: {selectedPerson.targetWeightKg} kg.</>}
        </p>
        {selectedPerson.notes && <p className="mt-1 text-sm text-gray-500">{selectedPerson.notes}</p>}
      </div>

      <Card>
        <h2 className="mb-3 text-base font-semibold text-gray-900">Today&apos;s medicines</h2>
        <MedicineAdherenceChecklist key={`${selectedPerson.id}-${refreshKey}`} personId={selectedPerson.id} />
      </Card>

      <div>
        <h2 className="mb-3 text-base font-semibold text-gray-900">Latest readings</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {latest.map(({ markerType, reading, previous }) => {
            const outOfRange =
              reading &&
              ((markerType.normalRangeLow != null && reading.value < markerType.normalRangeLow) ||
                (markerType.normalRangeHigh != null && reading.value > markerType.normalRangeHigh));

            const delta = reading && previous ? reading.value - previous.value : null;

            return (
              <Card key={markerType.id}>
                <p className="text-xs font-medium text-gray-500">{markerType.label}</p>
                {reading ? (
                  <>
                    <p className={`mt-1 text-xl font-semibold ${outOfRange ? "text-amber-600" : "text-gray-900"}`}>
                      {reading.value}
                      {reading.secondaryValue != null && `/${reading.secondaryValue}`}
                      <span className="ml-1 text-xs font-normal text-gray-400">{markerType.unit}</span>
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {format(new Date(reading.recordedAt), "MMM d, h:mm a")}
                      {delta != null && delta !== 0 && (
                        <span className={delta > 0 ? "text-red-500" : "text-emerald-600"}>
                          {" "}
                          {delta > 0 ? "▲" : "▼"} {Math.abs(delta)}
                        </span>
                      )}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-sm text-gray-400">No data yet</p>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-base font-semibold text-gray-900">Log something</h2>
        <QuickLogMenu
          personId={selectedPerson.id}
          markerTypes={markerTypes}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      </div>
    </div>
  );
}
