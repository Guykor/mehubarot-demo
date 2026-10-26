// Returns short-lived signed URLs for assets in the private `community-assets` bucket.
// Public-readable per community: anyone (even anonymous) can request signed URLs for a
// given community slug — the bucket itself stays private so files can't be enumerated.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-community-slug",
};

const SIGN_TTL = 60 * 60; // 1 hour

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    const url = new URL(req.url);
    const slug = url.searchParams.get("slug");
    if (!slug) {
      return new Response(JSON.stringify({ error: "slug required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: community, error: cErr } = await admin
      .from("communities")
      .select("id, logo_path, welcome_hero_path")
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (cErr) throw cErr;
    if (!community) {
      return new Response(JSON.stringify({ error: "not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const paths = [community.logo_path, community.welcome_hero_path].filter(
      (p): p is string => typeof p === "string" && p.length > 0
    );

    const signed: Record<string, string> = {};
    for (const p of paths) {
      const { data, error } = await admin.storage
        .from("community-assets")
        .createSignedUrl(p, SIGN_TTL);
      if (!error && data?.signedUrl) signed[p] = data.signedUrl;
    }

    return new Response(
      JSON.stringify({
        logo_url: community.logo_path ? signed[community.logo_path] ?? null : null,
        welcome_hero_url: community.welcome_hero_path
          ? signed[community.welcome_hero_path] ?? null
          : null,
        expires_in: SIGN_TTL,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e?.message ?? e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
