// Demo build: sample-data mode is always on and no permission checks are made.
const value = {
  isDebugMode: true,
  isAdmin: false,
  canUseDebug: false,
  permissionsChecked: true,
  useMockData: true,
  toggleMockData: () => {},
  setUseMockData: (_v: boolean) => {},
};

export function useDebug() {
  return value;
}
