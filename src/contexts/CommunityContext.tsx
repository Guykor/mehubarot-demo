import { createContext, useContext, ReactNode } from "react";
import { DEMO } from "@/lib/demo";

export const DEFAULT_COMMUNITY_SLUG = DEMO.communitySlug;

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

// Demo: one static community, never fetched.
const demoCommunity: Community = {
  id: DEMO.communityId,
  slug: DEMO.communitySlug,
  name: "מחוברות",
  description: "רשת קהילת ״תרבות בונה מקום״",
  logo_url: null,
  logo_path: null,
  primary_color: null,
  secondary_color: null,
  welcome_title: null,
  welcome_subtitle: null,
  welcome_body: null,
  welcome_hero_path: null,
  welcome_cta_label: null,
  welcome_cta_url: null,
  is_active: true,
};

const value: CommunityContextValue = {
  slug: demoCommunity.slug,
  community: demoCommunity,
  communityId: demoCommunity.id,
  loading: false,
  error: null,
};

const CommunityContext = createContext<CommunityContextValue>(value);

export function CommunityProvider({ children }: { children: ReactNode }) {
  return <CommunityContext.Provider value={value}>{children}</CommunityContext.Provider>;
}

export function useCommunity() {
  return useContext(CommunityContext);
}
