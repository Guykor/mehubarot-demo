import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProfile, Profile } from "./useProfile";
import { useAuth } from "./useAuth";
import { useDebug } from "./useDebug";
import { useCommunity } from "@/contexts/CommunityContext";
import { Tables, Enums } from "@/integrations/supabase/types";
import { mockConnections, mockProfiles } from "@/lib/mockData";
import { DEMO } from "@/lib/demo";
import { addConnectionSchema, updateConnectionNotesSchema, updateConnectionTypeSchema } from "@/lib/validation";

export type Connection = Tables<"connections">;
export type ConnectionType = Enums<"connection_type">;

export interface ConnectionWithProfile extends Connection {
  profile: Profile;
}

// Columns selected from `connections` (notes is excluded — protected at DB level,
// fetched via get_connection_notes() RPC for the author/admins only).
const CONNECTION_COLUMNS = "id,from_user_id,to_user_id,type,community_id,created_at,updated_at";
const PROFILE_JOIN_COLUMNS =
  "id,user_id,full_name,occupation,city,avatar_url,organization,social_account,looking_for,can_offer,role,community_id,hidden_from_directory";

export function useConnectedProfileIds() {
  const { user } = useAuth();
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["connected-profile-ids", user?.id, useMockData],
    queryFn: async () => {
      if (useMockData) {
        const mockCurrentId = DEMO.profileId;
        const ids = new Set<string>();
        mockConnections.forEach((c) => {
          if (c.from_user_id === mockCurrentId) ids.add(c.to_user_id);
          if (c.to_user_id === mockCurrentId) ids.add(c.from_user_id);
        });
        return Array.from(ids);
      }

      if (!user) return [];

      const { data, error } = await supabase.rpc("get_connected_profile_ids", { _user_id: user.id });
      if (error) throw error;
      return (data || []) as string[];
    },
    enabled: !!user || useMockData,
  });
}

export function useMyConnections() {
  const { data: currentProfile } = useCurrentProfile();
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["connections", currentProfile?.id, useMockData],
    queryFn: async () => {
      if (useMockData) {
        const mockCurrentId = DEMO.profileId;
        const connections: ConnectionWithProfile[] = mockConnections
          .filter((c) => c.from_user_id === mockCurrentId || c.to_user_id === mockCurrentId)
          .map((c) => {
            const connectedProfileId = c.from_user_id === mockCurrentId ? c.to_user_id : c.from_user_id;
            const profile = mockProfiles.find((p) => p.id === connectedProfileId)!;
            return { ...c, profile };
          });
        return connections;
      }

      if (!currentProfile) return [];

      const { data: outgoing, error: outError } = await supabase
        .from("connections")
        .select(`${CONNECTION_COLUMNS}, profile:profiles!connections_to_user_id_fkey(${PROFILE_JOIN_COLUMNS})`)
        .eq("from_user_id", currentProfile.id);

      if (outError) throw outError;

      const { data: incoming, error: inError } = await supabase
        .from("connections")
        .select(`${CONNECTION_COLUMNS}, profile:profiles!connections_from_user_id_fkey(${PROFILE_JOIN_COLUMNS})`)
        .eq("to_user_id", currentProfile.id);

      if (inError) throw inError;

      const connections: ConnectionWithProfile[] = [
        ...(outgoing || []).map((c: any) => ({ ...c, profile: c.profile })),
        ...(incoming || []).map((c: any) => ({ ...c, profile: c.profile }))
      ];

      return connections;
    },
    enabled: !!currentProfile || useMockData
  });
}

// Returns all connections in the current community via the notes-free
// `connections_graph` view (so the social graph is visible without leaking notes).
export function useAllConnections() {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["all-connections", useMockData],
    queryFn: async () => {
      if (useMockData) {
        return mockConnections.map((c) => {
          const fromProfile = mockProfiles.find((p) => p.id === c.from_user_id)!;
          const toProfile = mockProfiles.find((p) => p.id === c.to_user_id)!;
          return { ...c, fromProfile, toProfile };
        });
      }

      const { data, error } = await (supabase as any)
        .from("connections_graph")
        .select("*");

      if (error) throw error;
      return data || [];
    }
  });
}

// Author/admin-only: returns the notes string for a single connection.
export function useConnectionNotes(connectionId: string | undefined, enabled: boolean = true) {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["connection-notes", connectionId, useMockData],
    queryFn: async () => {
      if (useMockData) return mockConnections.find((c) => c.id === connectionId)?.notes ?? null;
      if (!connectionId) return null;
      const { data, error } = await supabase.rpc("get_connection_notes", { _connection_id: connectionId });
      if (error) return null;
      return (data as unknown as string) ?? null;
    },
    enabled: !!connectionId && enabled,
  });
}

export function useAddConnection() {
  const queryClient = useQueryClient();
  const { data: currentProfile } = useCurrentProfile();
  const { useMockData } = useDebug();
  const { communityId } = useCommunity();

  return useMutation({
    mutationFn: async ({ toUserId, type, notes }: { toUserId: string; type: ConnectionType; notes?: string }) => {
      const validationResult = addConnectionSchema.safeParse({ toUserId, type, notes });
      if (!validationResult.success) {
        const firstError = validationResult.error.errors[0];
        throw new Error(firstError?.message || "נתונים לא תקינים");
      }
      const validated = validationResult.data;

      if (useMockData) {
        // Demo: keep in memory only
        const now = new Date().toISOString();
        const conn = {
          id: `mock-conn-${Date.now()}`,
          from_user_id: DEMO.profileId,
          to_user_id: validated.toUserId,
          type: validated.type,
          notes: validated.notes || null,
          community_id: DEMO.communityId,
          created_at: now,
          updated_at: now,
        } as Connection;
        mockConnections.push(conn);
        return conn;
      }

      if (!currentProfile) throw new Error("Not authenticated");
      if (!communityId) throw new Error("Community not loaded");

      const { data, error } = await supabase
        .from("connections")
        .insert({
          from_user_id: currentProfile.id,
          to_user_id: validated.toUserId,
          type: validated.type,
          notes: validated.notes,
          community_id: communityId,
        })
        .select(CONNECTION_COLUMNS)
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["connections"] });
      queryClient.invalidateQueries({ queryKey: ["all-connections"] });
      queryClient.invalidateQueries({ queryKey: ["connections-in-cohort"] });
      queryClient.invalidateQueries({ queryKey: ["profile-full"] });
      queryClient.invalidateQueries({ queryKey: ["connected-profile-ids"] });
    }
  });
}

export function useRemoveConnection() {
  const queryClient = useQueryClient();
  const { useMockData } = useDebug();

  return useMutation({
    mutationFn: async (connectionId: string) => {
      if (useMockData) {
        const idx = mockConnections.findIndex((c) => c.id === connectionId);
        if (idx >= 0) mockConnections.splice(idx, 1);
        return;
      }

      const { error } = await supabase
        .from("connections")
        .delete()
        .eq("id", connectionId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["connections"] });
      queryClient.invalidateQueries({ queryKey: ["all-connections"] });
      queryClient.invalidateQueries({ queryKey: ["connections-in-cohort"] });
      queryClient.invalidateQueries({ queryKey: ["profile-full"] });
      queryClient.invalidateQueries({ queryKey: ["connected-profile-ids"] });
    }
  });
}

export function useUpdateConnectionNotes() {
  const queryClient = useQueryClient();
  const { useMockData } = useDebug();

  return useMutation({
    mutationFn: async ({ connectionId, notes }: { connectionId: string; notes?: string | null }) => {
      const validationResult = updateConnectionNotesSchema.safeParse({ connectionId, notes });
      if (!validationResult.success) {
        const firstError = validationResult.error.errors[0];
        throw new Error(firstError?.message || "נתונים לא תקינים");
      }
      const validated = validationResult.data;

      if (useMockData) {
        const c = mockConnections.find((x) => x.id === validated.connectionId);
        if (c) c.notes = validated.notes ?? null;
        return { id: validated.connectionId, notes: validated.notes };
      }

      const { error } = await supabase.rpc("set_connection_notes", {
        _connection_id: validated.connectionId,
        _notes: validated.notes ?? null,
      });
      if (error) throw error;
      return { id: validated.connectionId, notes: validated.notes ?? null };
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["connections"] });
      queryClient.invalidateQueries({ queryKey: ["all-connections"] });
      queryClient.invalidateQueries({ queryKey: ["connections-in-cohort"] });
      queryClient.invalidateQueries({ queryKey: ["connection-notes", variables.connectionId] });
    }
  });
}

export function useUpdateConnectionType() {
  const queryClient = useQueryClient();
  const { useMockData } = useDebug();

  return useMutation({
    mutationFn: async ({ connectionId, type }: { connectionId: string; type: ConnectionType }) => {
      const validationResult = updateConnectionTypeSchema.safeParse({ connectionId, type });
      if (!validationResult.success) {
        const firstError = validationResult.error.errors[0];
        throw new Error(firstError?.message || "נתונים לא תקינים");
      }
      const validated = validationResult.data;

      if (useMockData) {
        const c = mockConnections.find((x) => x.id === validated.connectionId);
        if (c) c.type = validated.type;
        return { id: validated.connectionId, type: validated.type };
      }

      const { data, error } = await supabase
        .from("connections")
        .update({ type: validated.type })
        .eq("id", validated.connectionId)
        .select(CONNECTION_COLUMNS)
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["connections"] });
      queryClient.invalidateQueries({ queryKey: ["all-connections"] });
      queryClient.invalidateQueries({ queryKey: ["connections-in-cohort"] });
    }
  });
}

export function useIsAdmin() {
  return useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => false,
  });
}

export function useIsConnectedToProfile() {
  const { data: currentProfile } = useCurrentProfile();
  const { data: connectedProfileIds = [] } = useConnectedProfileIds();

  const isConnectedToProfile = (profileId: string): boolean => {
    if (currentProfile?.id === profileId) return true;
    return connectedProfileIds.includes(profileId);
  };

  return { isConnectedToProfile, currentProfile };
}
