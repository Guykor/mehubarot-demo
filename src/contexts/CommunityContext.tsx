import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export const DEFAULT_COMMUNITY_SLUG = "mehubarot";

export interface Community {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  logo_path: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  welcome_title: string | null;
  welcome_subtitle: string | null;
  welcome_body: string | null;
  welcome_hero_path: string | null;
  welcome_cta_label: string | null;
  welcome_cta_url: string | null;
  is_active: boolean;
}

interface CommunityContextValue {
  slug: string;
  community: Community | null;
  communityId: string | null;
  loading: boolean;
  error: string | null;
}

const CommunityContext = createContext<CommunityContextValue | undefined>(undefined);

// Resolve slug from URL path /c/:slug/... or ?community=slug, fallback to default.
function resolveSlugFromLocation(pathname: string, search: string): string {
  const match = pathname.match(/^\/c\/([^\/]+)/);
  if (match) return match[1];
  const params = new URLSearchParams(search);
  const q = params.get("community");
  if (q) return q;
  return DEFAULT_COMMUNITY_SLUG;
}

export function CommunityProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const slug = useMemo(
    () => resolveSlugFromLocation(location.pathname, location.search),
    [location.pathname, location.search]
  );

  const [community, setCommunity] = useState<Community | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Inject header so RLS / current_community_id() see the right community on every request
  useEffect(() => {
    try {
      // @ts-expect-error – internal but stable: PostgREST headers
      supabase.rest.headers["x-community-slug"] = slug;
    } catch (e) {
      console.warn("Could not set x-community-slug header", e);
    }
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      const { data, error } = await supabase
        .from("communities")
        .select("id, slug, name, description, logo_url, logo_path, primary_color, secondary_color, welcome_title, welcome_subtitle, welcome_body, welcome_hero_path, welcome_cta_label, welcome_cta_url, is_active")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        setError(error.message);
        setCommunity(null);
      } else {
        setCommunity(data as Community | null);
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const value = useMemo<CommunityContextValue>(
    () => ({
      slug,
      community,
      communityId: community?.id ?? null,
      loading,
      error,
    }),
    [slug, community, loading, error]
  );

  return <CommunityContext.Provider value={value}>{children}</CommunityContext.Provider>;
}

export function useCommunity() {
  const ctx = useContext(CommunityContext);
  if (!ctx) throw new Error("useCommunity must be used within CommunityProvider");
  return ctx;
}
