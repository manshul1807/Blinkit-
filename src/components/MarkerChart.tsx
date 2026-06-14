"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { format } from "date-fns";
import { HealthReading, MarkerType } from "@/types";

const LINE_COLORS = ["#059669", "#dc2626", "#2563eb", "#d97706"];

function buildChartData(readings: HealthReading[], markerType: MarkerType) {
  if (markerType.key === "blood_sugar") {
    return readings.map((r) => {
      const label = r.context === "fasting" ? "Fasting" : r.context === "post-meal" ? "Post-meal" : "Other";
      return {
        date: format(new Date(r.recordedAt), "MMM d"),
        [label]: r.value,
      };
    });
  }

  return readings.map((r) => ({
    date: format(new Date(r.recordedAt), "MMM d"),
    [markerType.label]: r.value,
    ...(markerType.hasSecondaryValue && r.secondaryValue != null
      ? { [markerType.secondaryLabel ?? "Secondary"]: r.secondaryValue }
      : {}),
  }));
}

export function MarkerChart({ readings, markerType }: { readings: HealthReading[]; markerType: MarkerType }) {
  if (readings.length === 0) {
    return <p className="py-8 text-center text-sm text-gray-500">No readings logged yet for this marker.</p>;
  }

  const data = buildChartData(readings, markerType);

  // Collect all series keys present across the data (handles sparse blood_sugar series).
  const seriesKeys = Array.from(
    new Set(data.flatMap((d) => Object.keys(d).filter((k) => k !== "date")))
  );

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} domain={["auto", "auto"]} />
        <Tooltip />
        <Legend />
        {markerType.normalRangeLow != null && (
          <ReferenceLine y={markerType.normalRangeLow} stroke="#9ca3af" strokeDasharray="4 4" />
        )}
        {markerType.normalRangeHigh != null && (
          <ReferenceLine y={markerType.normalRangeHigh} stroke="#9ca3af" strokeDasharray="4 4" />
        )}
        {seriesKeys.map((key, i) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            stroke={LINE_COLORS[i % LINE_COLORS.length]}
            connectNulls
            dot={{ r: 3 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
