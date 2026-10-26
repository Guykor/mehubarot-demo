import { DEFAULT_COHORT_ID } from "@/lib/mockData";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SelectedCohortState {
  selectedCohortId: string | null;
  setSelectedCohortId: (id: string | null) => void;
}

export const useSelectedCohort = create<SelectedCohortState>()(
  persist(
    (set) => ({
      selectedCohortId: DEFAULT_COHORT_ID,
      setSelectedCohortId: (id) => set({ selectedCohortId: id }),
    }),
    {
      name: "demo-selected-cohort",
    }
  )
);
