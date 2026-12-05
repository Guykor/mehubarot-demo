import { useQuery, useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProfile, type Profile } from "./useProfile";
import { useAuth } from "./useAuth";
import { useDebug } from "./useDebug";
import { useCommunity } from "@/contexts/CommunityContext";
import type { Tables, Enums } from "@/integrations/supabase/types";
import {
  mockConnections,
  mockProfiles,
  getMockConnectionsForUser,
  getMockPendingRequests,
  getMockConnectionNotes,
  createMockConnectionRequest,
  respondToMockConnection,
  updateMockConnectionNotes,
  isMockConnectionApproved,
  isMockConnectionVisible,
} from "@/lib/mockData";
import type { Connection, ConnectionStatus, MockPendingRequest } from "@/lib/mockData";
import { DEMO } from "@/lib/demo";
import { addConnectionSchema, updateConnectionNotesSchema, updateConnectionTypeSchema } from "@/lib/validation";

export type { Connection, ConnectionStatus } from "@/lib/mockData";
export type ConnectionType = Enums<"connection_type">;

export interface ConnectionWithProfile extends Connection {
  profile: Profile;
}

// Columns selected from `connections` (notes is excluded — protected at DB level,
// fetched via get_connection_notes() RPC for the author/admins only).
const CONNECTION_COLUMNS = "id,from_user_id,to_user_id,type,community_id,created_at,updated_at";
const PROFILE_JOIN_COLUMNS =
  "id,user_id,full_name,occupation,city,avatar_url,organization,social_account,looking_for,can_offer,role,community_id,hidden_from_directory";

function withLegacyStatus(
  connection: Omit<Tables<"connections">, "notes"> & { notes?: string | null },
): Connection {
  const legacy = connection as typeof connection & Partial<Connection>;
  return {
    ...connection,
    notes: legacy.notes ?? null,
    status: legacy.status ?? "approved",
    responded_at: legacy.responded_at ?? null,
    notes_author_id: legacy.notes_author_id ?? connection.from_user_id,
  };
}

function invalidateConnectionQueries(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ["connections"] });
  queryClient.invalidateQueries({ queryKey: ["all-connections"] });
  queryClient.invalidateQueries({ queryKey: ["connections-in-cohort"] });
  queryClient.invalidateQueries({ queryKey: ["profile-full"] });
  queryClient.invalidateQueries({ queryKey: ["profiles"] });
  queryClient.invalidateQueries({ queryKey: ["connected-profile-ids"] });
  queryClient.invalidateQueries({ queryKey: ["pending-requests"] });
}

export function useConnectedProfileIds() {
  const { user } = useAuth();
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["connected-profile-ids", user?.id, useMockData],
    queryFn: async () => {
      if (useMockData) {
        const ids = new Set<string>();
        getMockConnectionsForUser(DEMO.profileId)
          .filter(isMockConnectionApproved)
          .forEach((connection) => {
            ids.add(connection.from_user_id === DEMO.profileId ? connection.to_user_id : connection.from_user_id);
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
        return getMockConnectionsForUser(DEMO.profileId).map((connection) => {
          const connectedProfileId = connection.from_user_id === DEMO.profileId
            ? connection.to_user_id
            : connection.from_user_id;
          const profile = mockProfiles.find((item) => item.id === connectedProfileId)!;
          const isNoteAuthor = (connection.notes_author_id || connection.from_user_id) === DEMO.profileId;
          return { ...connection, notes: isNoteAuthor ? connection.notes : null, profile };
        });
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
        ...(outgoing || []).map((connection: any) => ({ ...withLegacyStatus(connection), profile: connection.profile })),
        ...(incoming || []).map((connection: any) => ({ ...withLegacyStatus(connection), profile: connection.profile })),
      ];
      return connections;
    },
    enabled: !!currentProfile || useMockData,
  });
}

// All non-declined connections for graph/list display. Counts and analytics
// deliberately filter to approved connections at the point of use.
export function useAllConnections() {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["all-connections", useMockData],
    queryFn: async () => {
      if (useMockData) {
        return mockConnections.filter(isMockConnectionVisible).map((connection) => {
          const fromProfile = mockProfiles.find((profile) => profile.id === connection.from_user_id)!;
          const toProfile = mockProfiles.find((profile) => profile.id === connection.to_user_id)!;
          const isNoteAuthor = (connection.notes_author_id || connection.from_user_id) === DEMO.profileId;
          return { ...connection, notes: isNoteAuthor ? connection.notes : null, fromProfile, toProfile };
        });
      }

      const { data, error } = await (supabase as any).from("connections_graph").select("*");
      if (error) throw error;
      return (data || []).map(withLegacyStatus);
    },
  });
}

export function usePendingRequests() {
  const { data: currentProfile } = useCurrentProfile();
  const { useMockData } = useDebug();

  return useQuery<{ received: MockPendingRequest[]; sent: MockPendingRequest[] }>({
    queryKey: ["pending-requests", currentProfile?.id, useMockData],
    queryFn: async () => {
      if (!useMockData || !currentProfile) return { received: [], sent: [] };
      return getMockPendingRequests(currentProfile.id);
    },
    enabled: !!currentProfile || useMockData,
  });
}

export function useRespondToConnection() {
  const queryClient = useQueryClient();
  const { useMockData } = useDebug();

  return useMutation({
    mutationFn: async ({ connectionId, action }: { connectionId: string; action: "approve" | "decline" }) => {
      if (!useMockData) throw new Error("מענה לבקשות זמין בגרסת הדמו בלבד");
      return respondToMockConnection(connectionId, DEMO.profileId, action);
    },
    onSuccess: () => {
      invalidateConnectionQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

// Author/admin-only: returns the notes string for a single connection.
export function useConnectionNotes(connectionId: string | undefined, enabled: boolean = true) {
  const { useMockData } = useDebug();

  return useQuery({
    queryKey: ["connection-notes", connectionId, useMockData],
    queryFn: async () => {
      if (useMockData) return connectionId ? getMockConnectionNotes(connectionId, DEMO.profileId) : null;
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
        return createMockConnectionRequest(validated.toUserId, validated.type, validated.notes || undefined);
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
      return withLegacyStatus(data);
    },
    onSuccess: () => invalidateConnectionQueries(queryClient),
  });
}

export function useRemoveConnection() {
  const queryClient = useQueryClient();
  const { useMockData } = useDebug();

  return useMutation({
    mutationFn: async (connectionId: string) => {
      if (useMockData) {
        const index = mockConnections.findIndex((connection) => connection.id === connectionId);
        if (index >= 0) mockConnections.splice(index, 1);
        return;
      }
      const { error } = await supabase.from("connections").delete().eq("id", connectionId);
      if (error) throw error;
    },
    onSuccess: () => invalidateConnectionQueries(queryClient),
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
        updateMockConnectionNotes(validated.connectionId, DEMO.profileId, validated.notes ?? null);
        return { id: validated.connectionId, notes: validated.notes ?? null };
      }
      const { error } = await supabase.rpc("set_connection_notes", {
        _connection_id: validated.connectionId,
        _notes: validated.notes ?? null,
      });
      if (error) throw error;
      return { id: validated.connectionId, notes: validated.notes ?? null };
    },
    onSuccess: (_data, variables) => {
      invalidateConnectionQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ["connection-notes", variables.connectionId] });
    },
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
        const connection = mockConnections.find((item) => item.id === validated.connectionId);
        if (connection) connection.type = validated.type;
        return { id: validated.connectionId, type: validated.type };
      }
      const { data, error } = await supabase
        .from("connections")
        .update({ type: validated.type })
        .eq("id", validated.connectionId)
        .select(CONNECTION_COLUMNS)
        .single();
      if (error) throw error;
      return withLegacyStatus(data);
    },
    onSuccess: () => invalidateConnectionQueries(queryClient),
  });
}

export function useIsAdmin() {
  return useQuery({ queryKey: ["is-admin"], queryFn: async () => false });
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
