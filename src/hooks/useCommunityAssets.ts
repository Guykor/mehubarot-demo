import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface CommunityAssets {
  logo_url: string | null;
  welcome_hero_url: string | null;
}

/**
 * Fetches short-lived signed URLs for a community's assets (logo + welcome hero)
 * via the `community-asset-sign` edge function. The bucket is private; URLs expire.
 */
export function useCommunityAssets(slug: string | null | undefined) {
  const [assets, setAssets] = useState<CommunityAssets>({
    logo_url: null,
    welcome_hero_url: null,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke(
          `community-asset-sign?slug=${encodeURIComponent(slug)}`,
          { method: "GET" }
        );
        if (cancelled) return;
        if (!error && data) {
          setAssets({
            logo_url: data.logo_url ?? null,
            welcome_hero_url: data.welcome_hero_url ?? null,
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return { ...assets, loading };
}
