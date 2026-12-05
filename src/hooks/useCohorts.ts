import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProfile } from "./useProfile";
import { useCommunity } from "@/contexts/CommunityContext";
import { useDebug } from "./useDebug";
import { 
  mockCohorts, 
  getMockActiveCohort, 
  getMockUserCohorts, 
  getMockAvailableCohorts,
  getMockProfilesInCohort,
  getMockConnectionsInCohort,
  mockProfiles,
  mockProfileCohorts,
  MOCK_COMMUNITY_ID
} from "@/lib/mockData";
import { DEMO } from "@/lib/demo";

export interface Cohort {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
}

export interface UserCohort extends Cohort {
  is_initial: boolean;
  joined_at: string;
}

// Fetch all cohorts (for admin and selectors)
export function useCohorts() {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["cohorts", useMockData],
    queryFn: async () => {
      if (useMockData) {
        return mockCohorts;
      }
      const { data, error } = await supabase
        .from("cohorts")
        .select("*")
        .order("start_date");
      
      if (error) throw error;
      return data as Cohort[];
    }
  });
}

// Check if there's an active cohort for registration
export function useActiveCohort() {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["active-cohort", useMockData],
    queryFn: async () => {
      if (useMockData) {
        return getMockActiveCohort();
      }
      const { data, error } = await supabase.rpc("get_active_cohort");
      if (error) throw error;
      return data?.[0] as Cohort | null;
    }
  });
}

// Fetch cohorts the current user is a member of
export function useUserCohorts() {
  const { data: profile } = useCurrentProfile();
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["user-cohorts", profile?.id, useMockData],
    queryFn: async () => {
      if (useMockData) {
        // In mock mode, use first mock profile as current user
        const mockProfileId = DEMO.profileId;
        return getMockUserCohorts(mockProfileId);
      }
      if (!profile?.id) return [];
      const { data, error } = await supabase.rpc("get_user_cohorts", {
        p_profile_id: profile.id
      });
      if (error) throw error;
      return data as UserCohort[];
    },
    enabled: !!profile?.id || useMockData
  });
}

// Fetch cohorts the user can opt-in to (future cohorts)
export function useAvailableCohorts() {
  const { data: profile } = useCurrentProfile();
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["available-cohorts", profile?.id, useMockData],
    queryFn: async () => {
      if (useMockData) {
        const mockProfileId = DEMO.profileId;
        return getMockAvailableCohorts(mockProfileId);
      }
      if (!profile?.id) return [];
      const { data, error } = await supabase.rpc("get_available_cohorts_for_user", {
        p_profile_id: profile.id
      });
      if (error) throw error;
      return data as Cohort[];
    },
    enabled: !!profile?.id || useMockData
  });
}

// Join a cohort
export function useJoinCohort() {
  const queryClient = useQueryClient();
  const { data: profile } = useCurrentProfile();
  const { useMockData } = useDebug();

  return useMutation({
    mutationFn: async (cohortId: string) => {
      if (useMockData) {
        if (!mockProfileCohorts.some((pc) => pc.profile_id === DEMO.profileId && pc.cohort_id === cohortId)) {
          mockProfileCohorts.push({ profile_id: DEMO.profileId, cohort_id: cohortId, community_id: MOCK_COMMUNITY_ID, is_initial: false, joined_at: new Date().toISOString() });
        }
        return;
      }
      if (!profile?.id) throw new Error("Not authenticated");
      
      const { error } = await supabase
        .from("profile_cohorts")
        .insert({
          profile_id: profile.id,
          cohort_id: cohortId,
          is_initial: false,
          community_id: (profile as any).community_id,
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-cohorts"] });
      queryClient.invalidateQueries({ queryKey: ["available-cohorts"] });
      queryClient.invalidateQueries({ queryKey: ["profiles-in-cohort"] });
      queryClient.invalidateQueries({ queryKey: ["connections-in-cohort"] });
    }
  });
}

// Leave a cohort (only non-initial)
export function useLeaveCohort() {
  const queryClient = useQueryClient();
  const { data: profile } = useCurrentProfile();
  const { useMockData } = useDebug();

  return useMutation({
    mutationFn: async (cohortId: string) => {
      if (useMockData) {
        const i = mockProfileCohorts.findIndex((pc) => pc.profile_id === DEMO.profileId && pc.cohort_id === cohortId && !pc.is_initial);
        if (i >= 0) mockProfileCohorts.splice(i, 1);
        return;
      }
      if (!profile?.id) throw new Error("Not authenticated");
      
      const { error } = await supabase
        .from("profile_cohorts")
        .delete()
        .eq("profile_id", profile.id)
        .eq("cohort_id", cohortId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-cohorts"] });
      queryClient.invalidateQueries({ queryKey: ["available-cohorts"] });
      queryClient.invalidateQueries({ queryKey: ["profiles-in-cohort"] });
      queryClient.invalidateQueries({ queryKey: ["connections-in-cohort"] });
    }
  });
}

// Admin: Create a cohort
export function useCreateCohort() {
  const queryClient = useQueryClient();
  const { communityId } = useCommunity();

  return useMutation({
    mutationFn: async (cohort: { name: string; start_date: string; end_date: string }) => {
      if (!communityId) throw new Error("Community not loaded");
      const { data, error } = await supabase
        .from("cohorts")
        .insert({ ...cohort, community_id: communityId })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cohorts"] });
    }
  });
}

// Admin: Update a cohort
export function useUpdateCohort() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Cohort> & { id: string }) => {
      const { data, error } = await supabase
        .from("cohorts")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cohorts"] });
    }
  });
}

// Admin: Delete a cohort
export function useDeleteCohort() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("cohorts")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cohorts"] });
    }
  });
}

// Fetch profiles in a specific cohort
export function useProfilesInCohort(cohortId?: string | null) {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["profiles-in-cohort", cohortId, useMockData],
    queryFn: async () => {
      if (!cohortId) return [];
      if (useMockData) {
        return getMockProfilesInCohort(cohortId);
      }
      const { data, error } = await supabase.rpc("get_profiles_in_cohort", {
        p_cohort_id: cohortId
      });
      if (error) throw error;
      return data;
    },
    enabled: !!cohortId
  });
}

// Fetch connections in a specific cohort
export function useConnectionsInCohort(cohortId?: string | null) {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["connections-in-cohort", cohortId, useMockData],
    queryFn: async () => {
      if (!cohortId) return [];
      if (useMockData) {
        return getMockConnectionsInCohort(cohortId);
      }
      const { data, error } = await supabase.rpc("get_connections_in_cohort", {
        p_cohort_id: cohortId
      });
      if (error) throw error;
      return (data || []).map((connection) => ({
        ...connection,
        community_id: "",
        status: "approved" as const,
        responded_at: null,
        notes_author_id: connection.from_user_id,
      }));
    },
    enabled: !!cohortId
  });
}
