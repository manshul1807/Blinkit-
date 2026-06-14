"use client";

import { useState } from "react";
import { Button } from "./ui/Button";
import { Modal } from "./ui/Modal";
import { MarkerReadingForm } from "./MarkerReadingForm";
import { DietEntryForm } from "./DietEntryForm";
import { MarkerType } from "@/types";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function QuickLogMenu({
  personId,
  markerTypes,
  onSaved,
}: {
  personId: string;
  markerTypes: MarkerType[];
  onSaved: () => void;
}) {
  const [open, setOpen] = useState<"reading" | "meal" | null>(null);

  function handleSaved() {
    setOpen(null);
    onSaved();
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setOpen("reading")}>Log a reading</Button>
        <Button variant="secondary" onClick={() => setOpen("meal")}>
          Log a meal
        </Button>
      </div>

      {open === "reading" && (
        <Modal title="Log a health reading" onClose={() => setOpen(null)}>
          <MarkerReadingForm personId={personId} markerTypes={markerTypes} onSaved={handleSaved} />
        </Modal>
      )}

      {open === "meal" && (
        <Modal title="Log a meal" onClose={() => setOpen(null)}>
          <DietEntryForm personId={personId} defaultDate={todayKey()} onSaved={handleSaved} />
        </Modal>
      )}
    </>
  );
}
