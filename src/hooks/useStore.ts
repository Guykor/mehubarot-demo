import { create } from 'zustand';

// Minimal store - main data now uses database hooks
interface AppState {
  isOnboardingComplete: boolean;
  completeOnboarding: () => void;
}

export const useStore = create<AppState>()((set) => ({
  isOnboardingComplete: false,
  completeOnboarding: () => set({ isOnboardingComplete: true }),
}));
