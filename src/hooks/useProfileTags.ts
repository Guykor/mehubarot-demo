import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ProfileTag {
  profile_id: string;
  tag: string;
  is_seed: boolean;
  confidence: number | null;
}

/**
 * Fetches all profile_tags for a set of profile IDs (one round-trip).
 * Returns a Map<profile_id, ProfileTag[]> for fast overlap lookups.
 */
export function useProfileTagsMap(profileIds: string[]) {
  const key = [...profileIds].sort().join(",");
  return useQuery({
    queryKey: ["profile-tags-map", key],
    enabled: profileIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profile_tags")
        .select("profile_id, tag, is_seed, confidence")
        .in("profile_id", profileIds);
      if (error) throw error;
      const map = new Map<string, ProfileTag[]>();
      for (const row of (data ?? []) as ProfileTag[]) {
        const arr = map.get(row.profile_id) ?? [];
        arr.push(row);
        map.set(row.profile_id, arr);
      }
      return map;
    },
    staleTime: 60_000,
  });
}
