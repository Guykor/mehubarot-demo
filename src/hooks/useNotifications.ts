import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useDebug } from "@/hooks/useDebug";
import { useEffect } from "react";
import { mockNotifications, mockProfiles } from "@/lib/mockData";
import { DEMO } from "@/lib/demo";

export interface Notification {
  id: string;
  user_id: string;
  type: "connection_added" | "connection_removed" | "connection_updated";
  actor_profile_id: string | null;
  connection_id: string | null;
  message: string;
  read: boolean;
  created_at: string;
  actor_profile?: {
    id: string;
    full_name: string;
    avatar_url: string | null;
  } | null;
}

// Transform mock notifications to include actor_profile
function getMockNotificationsWithProfiles(): Notification[] {
  return mockNotifications
    .filter((notification) => notification.user_id === DEMO.userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((n) => {
    const actorProfile = mockProfiles.find((p) => p.id === n.actor_profile_id);
    return {
      ...n,
      read: n.read ?? false,
      actor_profile: actorProfile
        ? {
            id: actorProfile.id,
            full_name: actorProfile.full_name,
            avatar_url: actorProfile.avatar_url,
          }
        : null,
    };
  });
}

export function useNotifications() {
  const { user } = useAuth();
  const { useMockData } = useDebug();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["notifications", user?.id, useMockData],
    queryFn: async () => {
      if (useMockData) {
        return getMockNotificationsWithProfiles();
      }

      if (!user) return [];

      const { data, error } = await supabase
        .from("notifications")
        .select(`
          *,
          actor_profile:profiles!actor_profile_id (
            id,
            full_name,
            avatar_url
          )
        `)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as Notification[];
    },
    enabled: !!user || useMockData,
  });

  // Subscribe to realtime updates (only when not using mock data)
  useEffect(() => {
    if (!user || useMockData) return;

    const channel = supabase
      .channel("notifications-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["notifications", user.id, useMockData] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, useMockData, queryClient]);

  return query;
}

export function useUnreadCount() {
  const { data: notifications } = useNotifications();
  return notifications?.filter((n) => !n.read).length ?? 0;
}

export function useMarkAsRead() {
  const { user } = useAuth();
  const { useMockData } = useDebug();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      if (useMockData) {
        const n = mockNotifications.find((x) => x.id === notificationId);
        if (n) n.read = true;
        return;
      }

      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", notificationId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", user?.id, useMockData] });
    },
  });
}

export function useMarkAllAsRead() {
  const { user } = useAuth();
  const { useMockData } = useDebug();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (useMockData) {
        mockNotifications
          .filter((notification) => notification.user_id === DEMO.userId)
          .forEach((notification) => { notification.read = true; });
        return;
      }

      if (!user) return;

      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("user_id", user.id)
        .eq("read", false);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", user?.id, useMockData] });
    },
  });
}
