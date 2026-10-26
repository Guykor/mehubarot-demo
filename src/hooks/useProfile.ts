import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { useDebug } from "./useDebug";
import { Tables, TablesUpdate, Enums } from "@/integrations/supabase/types";
import { mockProfiles, mockProfilesDirectory, mockConnections } from "@/lib/mockData";
import { DEMO } from "@/lib/demo";

// Demo privacy rule: email/phone only for self and direct connections.
export function demoCanSeeContact(profileId: string): boolean {
  if (profileId === DEMO.profileId) return true;
  return mockConnections.some(
    (c) =>
      (c.from_user_id === DEMO.profileId && c.to_user_id === profileId) ||
      (c.to_user_id === DEMO.profileId && c.from_user_id === profileId)
  );
}
function withDemoPrivacy(p: Profile): Profile {
  return demoCanSeeContact(p.id) ? { ...p } : { ...p, email: null as any, phone: null };
}
const demoSelf = () => mockProfiles.find((p) => p.id === DEMO.profileId)!;
import { profileUpdateSchema } from "@/lib/validation";

export type Profile = Tables<"profiles">;
export type ProfileDirectory = {
  id: string;
  full_name: string;
  occupation: Enums<"occupation_field"> | null;
  city: string | null;
  looking_for: string | null;
  can_offer: string | null;
  avatar_url: string | null;
  organization: string | null;
};
export type OccupationField = Enums<"occupation_field">;

// Columns the app may SELECT directly from `profiles`.
// email/phone are intentionally excluded — they are revoked at the column level
// and must be fetched through the get_profile_contact() RPC.
export const PROFILE_PUBLIC_COLUMNS =
  "id,user_id,community_id,full_name,occupation,city,looking_for,can_offer,role,organization,role_canonical,organization_canonical,avatar_url,social_account,hidden_from_directory,terms_accepted_at,created_at,updated_at";

async function fetchContact(profileId: string): Promise<{ email: string | null; phone: string | null }> {
  const { data, error } = await supabase.rpc("get_profile_contact", { _profile_id: profileId });
  if (error || !data || data.length === 0) return { email: null, phone: null };
  return { email: data[0].email ?? null, phone: data[0].phone ?? null };
}

export function useCurrentProfile() {
  const { user } = useAuth();
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["profile", user?.id, useMockData],
    queryFn: async () => {
      if (useMockData) {
        return { ...demoSelf() };
      }
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select(PROFILE_PUBLIC_COLUMNS)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;
      const contact = await fetchContact((data as any).id);
      return { ...(data as any), email: contact.email, phone: contact.phone } as Profile;
    },
    enabled: !!user || useMockData
  });
}

// Fetches only non-sensitive profile data for browsing/discovery (no email/phone).
export function useProfilesDirectory() {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["profiles-directory", useMockData],
    queryFn: async () => {
      if (useMockData) {
        return mockProfilesDirectory;
      }
      const { data, error } = await supabase.rpc("get_profiles_directory");

      if (error) throw error;
      return data;
    }
  });
}

// Lists profiles without contact info (email/phone). Use useFullProfile to fetch
// contact for a specific profile via the RPC.
export function useProfiles() {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["profiles", useMockData],
    queryFn: async () => {
      if (useMockData) {
        return mockProfiles.map(withDemoPrivacy);
      }
      const { data, error } = await supabase
        .from("profiles")
        .select(PROFILE_PUBLIC_COLUMNS)
        .order("full_name");

      if (error) throw error;
      return data as unknown as Profile[];
    }
  });
}

// Fetches a profile by id (excluding email/phone via column grants), then
// enriches with contact info via get_profile_contact() — which only returns
// values for self / direct connections / admins.
export function useFullProfile(profileId: string | undefined, enabled: boolean = true) {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["profile-full", profileId, useMockData],
    queryFn: async () => {
      if (useMockData) {
        const p = mockProfiles.find(p => p.id === profileId);
        return p ? withDemoPrivacy(p) : null;
      }
      if (!profileId) return null;

      const { data, error } = await supabase
        .from("profiles")
        .select(PROFILE_PUBLIC_COLUMNS)
        .eq("id", profileId)
        .maybeSingle();

      if (error) {
        console.log("Could not fetch profile:", error.message);
        return null;
      }
      if (!data) return null;
      const contact = await fetchContact(profileId);
      return { ...(data as any), email: contact.email, phone: contact.phone } as Profile;
    },
    enabled: !!profileId && enabled
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { useMockData } = useDebug();

  return useMutation({
    mutationFn: async (updates: TablesUpdate<"profiles">) => {
      const validationResult = profileUpdateSchema.safeParse(updates);
      if (!validationResult.success) {
        const firstError = validationResult.error.errors[0];
        throw new Error(firstError?.message || "נתונים לא תקינים");
      }
      const validated = validationResult.data;

      if (useMockData) {
        Object.assign(demoSelf(), validated, { updated_at: new Date().toISOString() });
        return { ...demoSelf() };
      }
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("profiles")
        .update(validated)
        .eq("user_id", user.id)
        .select(PROFILE_PUBLIC_COLUMNS)
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
      queryClient.invalidateQueries({ queryKey: ["profile-full"] });
    }
  });
}
