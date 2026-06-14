"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export interface Person {
  id: string;
  name: "MOM" | "DAD";
  displayName: string;
  dateOfBirth: string | null;
  heightCm: number | null;
  targetWeightKg: number | null;
  notes: string | null;
  whatsappNumber: string | null;
}

interface PersonContextValue {
  persons: Person[];
  selectedPersonId: string | null;
  setSelectedPersonId: (id: string) => void;
  selectedPerson: Person | null;
  loading: boolean;
  refresh: () => void;
}

const PersonContext = createContext<PersonContextValue | null>(null);

const STORAGE_KEY = "health-dashboard:selectedPersonId";

export function PersonProvider({ children }: { children: ReactNode }) {
  const [persons, setPersons] = useState<Person[]>([]);
  const [selectedPersonId, setSelectedPersonIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    fetch("/api/persons")
      .then((res) => res.json())
      .then((data: Person[]) => {
        setPersons(data);
        const stored = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
        const valid = data.find((p) => p.id === stored);
        setSelectedPersonIdState(valid ? valid.id : data[0]?.id ?? null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const setSelectedPersonId = (id: string) => {
    setSelectedPersonIdState(id);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, id);
    }
  };

  const selectedPerson = persons.find((p) => p.id === selectedPersonId) ?? null;

  return (
    <PersonContext.Provider
      value={{ persons, selectedPersonId, setSelectedPersonId, selectedPerson, loading, refresh: load }}
    >
      {children}
    </PersonContext.Provider>
  );
}

export function usePersonContext() {
  const ctx = useContext(PersonContext);
  if (!ctx) throw new Error("usePersonContext must be used within PersonProvider");
  return ctx;
}
