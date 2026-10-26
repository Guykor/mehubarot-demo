import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SelectedCohortState {
  selectedCohortId: string | null;
  setSelectedCohortId: (id: string | null) => void;
}

export const useSelectedCohort = create<SelectedCohortState>()(
  persist(
    (set) => ({
      selectedCohortId: null,
      setSelectedCohortId: (id) => set({ selectedCohortId: id }),
    }),
    {
      name: "selected-cohort-storage",
    }
  )
);
