import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type CommunityFieldType =
  | "short_text" | "long_text" | "select" | "multi_select"
  | "number" | "date" | "phone" | "url" | "checkbox";

export interface CommunityField {
  id: string;
  community_id: string;
  key: string;
  label: string;
  help_text: string | null;
  field_type: CommunityFieldType;
  options: string[];
  required: boolean;
  order_index: number;
  extract_tags: boolean;
  canonicalize: boolean;
  is_active: boolean;
}

export interface ProfileFieldValue {
  id: string;
  profile_id: string;
  field_id: string;
  value: any;
}

export function useCommunityFields(communityId?: string | null, includeInactive = false) {
  return useQuery({
    queryKey: ["community-fields", communityId, includeInactive],
    enabled: !!communityId,
    queryFn: async (): Promise<CommunityField[]> => {
      let q = supabase
        .from("community_fields" as any)
        .select("*")
        .eq("community_id", communityId!)
        .order("order_index", { ascending: true });
      if (!includeInactive) q = q.eq("is_active", true);
      const { data, error } = await q;
      if (error) throw error;
      return ((data as any[]) ?? []).map((r) => ({
        ...r,
        options: Array.isArray(r.options) ? r.options : [],
      })) as CommunityField[];
    },
  });
}

export function useProfileFieldValues(profileId?: string | null) {
  return useQuery({
    queryKey: ["profile-field-values", profileId],
    enabled: !!profileId,
    queryFn: async (): Promise<ProfileFieldValue[]> => {
      const { data, error } = await supabase
        .from("profile_field_values" as any)
        .select("*")
        .eq("profile_id", profileId!);
      if (error) throw error;
      return (data as any[]) as ProfileFieldValue[];
    },
  });
}

export function useSaveProfileFieldValues() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      profileId: string;
      communityId: string;
      values: { field_id: string; value: any }[];
    }) => {
      const rows = args.values.map((v) => ({
        profile_id: args.profileId,
        community_id: args.communityId,
        field_id: v.field_id,
        value: v.value,
      }));
      if (!rows.length) return;
      const { error } = await supabase
        .from("profile_field_values" as any)
        .upsert(rows, { onConflict: "profile_id,field_id" });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["profile-field-values", vars.profileId] });
    },
  });
}

export function useUpsertCommunityField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (field: Partial<CommunityField> & { community_id: string; key: string; label: string; field_type: CommunityFieldType }) => {
      const payload: any = { ...field, options: field.options ?? [] };
      const { error } = await supabase.from("community_fields" as any).upsert(payload, { onConflict: "community_id,key" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["community-fields"] }),
  });
}

export function useDeleteCommunityField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("community_fields" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["community-fields"] }),
  });
}

export function useCommunityTaxonomy(communityId?: string | null) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["community-taxonomy", communityId],
    enabled: !!communityId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_tag_taxonomy" as any)
        .select("*")
        .eq("community_id", communityId!)
        .order("tag");
      if (error) throw error;
      return data as any[];
    },
  });
  const add = useMutation({
    mutationFn: async (tag: string) => {
      const { error } = await supabase.from("community_tag_taxonomy" as any).insert({ community_id: communityId, tag, is_seed: true });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["community-taxonomy", communityId] }),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("community_tag_taxonomy" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["community-taxonomy", communityId] }),
  });
  return { ...query, add, remove };
}
