import { useEffect, useMemo, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const DEBUG_STORAGE_KEY = "lovable_debug_mode";
const MOCK_DATA_STORAGE_KEY = "lovable_use_mock_data";

function parseDebugParam(raw: string | null): boolean | null {
  if (raw === null) return null;
  const v = raw.toLowerCase();
  if (["true", "1", "yes", "on"].includes(v)) return true;
  if (["false", "0", "no", "off"].includes(v)) return false;
  return null;
}

export function useDebug() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [canUseDebug, setCanUseDebug] = useState(false);
  const [permissionsChecked, setPermissionsChecked] = useState(false);
  const [useMockData, setUseMockDataState] = useState(() => {
    try {
      const stored = localStorage.getItem(MOCK_DATA_STORAGE_KEY);
      // Default to true (mock data) if no preference is stored
      return stored === null ? true : stored === "1";
    } catch {
      return true; // default to mock in debug mode
    }
  });

  const debugFromQuery = useMemo(() => {
    return parseDebugParam(searchParams.get("debug"));
  }, [searchParams]);

  // Check user permissions (admin + debug access)
  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      setCanUseDebug(false);
      setPermissionsChecked(true);
      return;
    }

    const checkPermissions = async () => {
      try {
        // Check both in parallel
        const [adminResult, debugResult] = await Promise.all([
          supabase.rpc("is_admin"),
          supabase.rpc("can_use_debug")
        ]);

        setIsAdmin(adminResult.data === true);
        setCanUseDebug(debugResult.data === true);
      } catch (e) {
        console.error("Permission check failed:", e);
        setIsAdmin(false);
        setCanUseDebug(false);
      } finally {
        setPermissionsChecked(true);
      }
    };

    checkPermissions();
  }, [user]);

  // Persist debug mode once enabled
  useEffect(() => {
    if (debugFromQuery === null) return;
    try {
      localStorage.setItem(DEBUG_STORAGE_KEY, debugFromQuery ? "1" : "0");
    } catch {
      // ignore
    }
  }, [debugFromQuery]);

  // Persist mock data preference
  useEffect(() => {
    try {
      localStorage.setItem(MOCK_DATA_STORAGE_KEY, useMockData ? "1" : "0");
    } catch {
      // ignore
    }
  }, [useMockData]);

  const isDebugMode = useMemo(() => {
    // In development, allow debug mode for everyone
    if (import.meta.env.DEV) {
      if (debugFromQuery !== null) return debugFromQuery;
      try {
        return localStorage.getItem(DEBUG_STORAGE_KEY) === "1";
      } catch {
        return false;
      }
    }

    // In production, require any role (checked via can_use_debug)
    if (!permissionsChecked) return false;
    if (!canUseDebug) return false;

    if (debugFromQuery !== null) return debugFromQuery;
    try {
      return localStorage.getItem(DEBUG_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  }, [debugFromQuery, canUseDebug, permissionsChecked]);

  const toggleMockData = useCallback(() => {
    setUseMockDataState((prev) => !prev);
  }, []);

  const setUseMockData = useCallback((value: boolean) => {
    setUseMockDataState(value);
  }, []);

  return {
    isDebugMode,
    isAdmin,
    canUseDebug,
    permissionsChecked,
    useMockData: isDebugMode && useMockData,
    toggleMockData,
    setUseMockData,
  };
}
