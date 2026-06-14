"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { format, subDays } from "date-fns";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from "recharts";
import { usePersonContext } from "@/components/PersonContext";
import { Card } from "@/components/ui/Card";
import { DietEntryList } from "@/components/DietEntryList";
import { DietEntryForm } from "@/components/DietEntryForm";
import { DietEntry } from "@/types";

const WEEK_DAYS = 7;

function dayKey(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export default function DietPage() {
  const { selectedPerson, loading: personLoading } = usePersonContext();
  const [date, setDate] = useState(dayKey(new Date()));
  const [entries, setEntries] = useState<DietEntry[]>([]);
  const [weekEntries, setWeekEntries] = useState<DietEntry[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(() => {
    if (!selectedPerson) return;
    fetch(`/api/diet?personId=${selectedPerson.id}&date=${date}`)
      .then((r) => r.json())
      .then(setEntries);
    fetch(`/api/diet?personId=${selectedPerson.id}&rangeDays=${WEEK_DAYS}`)
      .then((r) => r.json())
      .then(setWeekEntries);
  }, [selectedPerson, date]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  if (personLoading || !selectedPerson) {
    return <div className="h-40 animate-pulse rounded-lg bg-gray-100" />;
  }

  const days = Array.from({ length: WEEK_DAYS }, (_, i) => subDays(new Date(), WEEK_DAYS - 1 - i));
  const chartData = days.map((day) => {
    const dayEntries = weekEntries.filter((e) => dayKey(new Date(e.date)) === dayKey(day));
    return {
      date: format(day, "EEE d"),
      "High-protein": dayEntries.filter((e) => e.isHighProtein).length,
      "Other meals": dayEntries.filter((e) => !e.isHighProtein).length,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Diet</h1>
          <p className="mt-1 text-sm text-gray-500">{selectedPerson.displayName}&apos;s meals.</p>
        </div>
        <Link href="/diet/protein-reference" className="text-sm font-medium text-emerald-700 hover:underline">
          Protein reference table →
        </Link>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Meals</h2>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <DietEntryList entries={entries} />
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold text-gray-900">Log a meal</h2>
        <DietEntryForm personId={selectedPerson.id} defaultDate={date} onSaved={() => setRefreshKey((k) => k + 1)} />
      </Card>

      <div>
        <h2 className="mb-3 text-base font-semibold text-gray-900">Past {WEEK_DAYS} days: protein tracking</h2>
        <Card>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="High-protein" stackId="a" fill="#059669" />
              <Bar dataKey="Other meals" stackId="a" fill="#d1d5db" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
