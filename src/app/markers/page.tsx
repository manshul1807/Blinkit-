"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { usePersonContext } from "@/components/PersonContext";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { MarkerChart } from "@/components/MarkerChart";
import { MarkerReadingForm } from "@/components/MarkerReadingForm";
import { HealthReading, MarkerType } from "@/types";
import { MARKER_CATEGORY_LABELS } from "@/lib/constants";
import { DateRange } from "@/lib/dates";

const RANGE_OPTIONS: { value: DateRange; label: string }[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "all", label: "All time" },
];

export default function MarkersPage() {
  const { selectedPerson, loading: personLoading } = usePersonContext();
  const [markerTypes, setMarkerTypes] = useState<MarkerType[]>([]);
  const [markerTypeId, setMarkerTypeId] = useState("");
  const [range, setRange] = useState<DateRange>("30d");
  const [readings, setReadings] = useState<HealthReading[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetch("/api/markers")
      .then((r) => r.json())
      .then((data: MarkerType[]) => {
        setMarkerTypes(data);
        setMarkerTypeId((current) => current || data[0]?.id || "");
      });
  }, []);

  const loadReadings = useCallback(() => {
    if (!selectedPerson || !markerTypeId) return;
    fetch(`/api/readings?personId=${selectedPerson.id}&markerTypeId=${markerTypeId}&range=${range}`)
      .then((r) => r.json())
      .then(setReadings);
  }, [selectedPerson, markerTypeId, range]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings, refreshKey]);

  if (personLoading || !selectedPerson) {
    return <div className="h-40 animate-pulse rounded-lg bg-gray-100" />;
  }

  const markerType = markerTypes.find((m) => m.id === markerTypeId);

  const groupedMarkerTypes = markerTypes.reduce<Record<string, MarkerType[]>>((acc, m) => {
    (acc[m.category] ??= []).push(m);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Health Markers</h1>
        <p className="mt-1 text-sm text-gray-500">Trends and history for {selectedPerson.displayName}.</p>
      </div>

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Select value={markerTypeId} onChange={(e) => setMarkerTypeId(e.target.value)} className="w-full sm:w-64">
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

          <div className="flex gap-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setRange(opt.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  range === opt.value ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {markerType && (
          <div className="mt-4">
            <MarkerChart readings={readings} markerType={markerType} />
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-base font-semibold text-gray-900">Log new reading</h2>
          <MarkerReadingForm
            personId={selectedPerson.id}
            markerTypes={markerTypes}
            defaultMarkerTypeId={markerTypeId}
            onSaved={() => setRefreshKey((k) => k + 1)}
          />
        </Card>

        <Card>
          <h2 className="mb-3 text-base font-semibold text-gray-900">Recent readings</h2>
          {readings.length === 0 ? (
            <p className="text-sm text-gray-500">No readings logged yet for this marker.</p>
          ) : (
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-400">
                    <th className="pb-2 font-medium">Date</th>
                    <th className="pb-2 font-medium">Value</th>
                    <th className="pb-2 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {[...readings].reverse().map((reading) => (
                    <tr key={reading.id} className="border-t border-gray-100">
                      <td className="py-1.5 whitespace-nowrap text-gray-500">
                        {format(new Date(reading.recordedAt), "MMM d, h:mm a")}
                      </td>
                      <td className="py-1.5 font-medium text-gray-900">
                        {reading.value}
                        {reading.secondaryValue != null && `/${reading.secondaryValue}`}
                        <span className="ml-1 text-xs font-normal text-gray-400">{markerType?.unit}</span>
                      </td>
                      <td className="py-1.5 text-gray-500">
                        {reading.context && <span className="capitalize">{reading.context}</span>}
                        {reading.note && (
                          <span>
                            {reading.context ? " · " : ""}
                            {reading.note}
                          </span>
                        )}
                        {reading.source === "WHATSAPP" && (
                          <span className="ml-1 rounded-full bg-blue-100 px-1.5 py-0.5 text-xs font-medium text-blue-700">
                            WhatsApp
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
