"use client";

import { usePersonContext } from "./PersonContext";

export function PersonSwitcher() {
  const { persons, selectedPersonId, setSelectedPersonId, loading } = usePersonContext();

  if (loading || persons.length === 0) {
    return <div className="h-9 w-32 animate-pulse rounded-lg bg-gray-200" />;
  }

  return (
    <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1">
      {persons.map((person) => (
        <button
          key={person.id}
          onClick={() => setSelectedPersonId(person.id)}
          className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
            selectedPersonId === person.id
              ? "bg-emerald-600 text-white shadow-sm"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          {person.displayName}
        </button>
      ))}
    </div>
  );
}
