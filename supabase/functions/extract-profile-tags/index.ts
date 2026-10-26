import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LOVABLE_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const MODEL_VERSION = "gemini-3-flash-preview/v1";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { profile_id } = await req.json();
    if (!profile_id) {
      return new Response(JSON.stringify({ error: "profile_id required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

    // Mark running
    await supabase.from("tag_extraction_jobs")
      .upsert({ profile_id, community_id: "00000000-0000-0000-0000-000000000000", status: "running" }, { onConflict: "profile_id" })
      .select();

    const { data: profile, error: pErr } = await supabase
      .from("profiles")
      .select("id, community_id, looking_for, can_offer, role, organization, occupation, city")
      .eq("id", profile_id)
      .maybeSingle();
    if (pErr || !profile) throw pErr ?? new Error("profile not found");

    const { data: fields } = await supabase
      .from("community_fields")
      .select("id, key, label, field_type, extract_tags, canonicalize")
      .eq("community_id", profile.community_id)
      .or("extract_tags.eq.true,canonicalize.eq.true");

    const { data: values } = await supabase
      .from("profile_field_values")
      .select("field_id, value")
      .eq("profile_id", profile_id);

    const { data: taxonomy } = await supabase
      .from("community_tag_taxonomy")
      .select("tag, category")
      .eq("community_id", profile.community_id);

    const seedTags: string[] = (taxonomy ?? []).filter((t: any) => !t.category || t.category === "tag").map((t: any) => t.tag);
    const canonicalOrgs: string[] = (taxonomy ?? []).filter((t: any) => t.category === "organization").map((t: any) => t.tag);
    const canonicalRoles: string[] = (taxonomy ?? []).filter((t: any) => t.category === "role").map((t: any) => t.tag);
    const canonicalsByField: Record<string, string[]> = {};
    for (const t of (taxonomy ?? []) as any[]) {
      if (typeof t.category === "string" && t.category.startsWith("field:")) {
        const k = t.category.slice("field:".length);
        (canonicalsByField[k] ||= []).push(t.tag);
      }
    }

    type Source = { key: string; field_id: string | null; label: string; text: string; extract: boolean; canonicalize: boolean };
    const sources: Source[] = [];
    const push = (key: string, field_id: string | null, label: string, text: any, extract: boolean, canonicalize: boolean) => {
      if (typeof text === "string" && text.trim()) sources.push({ key, field_id, label, text: text.trim(), extract, canonicalize });
    };
    // Built-in profile fields keep their historical behavior
    push("looking_for", null, "מה אני מחפש", profile.looking_for, true, false);
    push("can_offer", null, "מה אני מציע", profile.can_offer, true, false);
    push("role", null, "תפקיד", profile.role, true, true);
    push("organization", null, "ארגון", profile.organization, true, true);

    const valByField = new Map<string, any>();
    for (const v of values ?? []) valByField.set(v.field_id, v.value);
    for (const f of fields ?? []) {
      const raw = valByField.get(f.id);
      const txt = typeof raw === "string" ? raw : Array.isArray(raw) ? raw.join(", ") : (raw?.value ?? "");
      push(f.key, f.id, f.label, txt, !!f.extract_tags, !!f.canonicalize);
    }

    if (sources.length === 0) {
      await supabase.from("profile_tags").delete().eq("profile_id", profile_id);
      await supabase.from("tag_extraction_jobs").update({ status: "done", processed_at: new Date().toISOString() }).eq("profile_id", profile_id);
      return new Response(JSON.stringify({ ok: true, tags: [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const extractSources = sources.filter(s => s.extract);
    const canonSources = sources.filter(s => s.canonicalize);

    const perFieldCanonBlock = canonSources.map(s => {
      const existing = s.field_id ? (canonicalsByField[s.key] ?? []) : [];
      return `- [${s.key}] ${s.label} — ערכים קנוניים קיימים: ${existing.length ? existing.join(", ") : "(אין)"}`;
    }).join("\n");

    const prompt = `אתה עוזר שמחלץ תגיות נושאיות + מנרמל ערכי שדות מטקסטים בעברית, כדי להניע מערכת המלצות לחיבורים בין אנשים.

מילון תגיות מועדף (seed) של הקהילה - העדף תגיות מהרשימה הזו כשמתאים:
${seedTags.length ? seedTags.map(t => "- " + t).join("\n") : "(ריק)"}

רשימת ארגונים קנוניים קיימים בקהילה:
${canonicalOrgs.length ? canonicalOrgs.map(t => "- " + t).join("\n") : "(ריק)"}

רשימת תפקידים קנוניים קיימים בקהילה:
${canonicalRoles.length ? canonicalRoles.map(t => "- " + t).join("\n") : "(ריק)"}

שדות מותאמים שדורשים נירמול (לכל אחד יש רשימת ערכים קנוניים קיימים - העדף אותם אם תואמים):
${perFieldCanonBlock || "(אין)"}

הנחיות:
- "tags": עד 5 תגיות בלבד, הכי משמעותיות וייחודיות, בעברית (1-3 מילים). דרג לפי חשיבות. הסק רק מהשדות המסומנים [extract] למטה. אם המושג כבר קיים ב-seed - השתמש בו בדיוק ('matched_seed': true).
- "organization_canonical" / "role_canonical": רק אם רלוונטי. צורה קנונית (ללא "עמותת"/"בע"מ"/"ע"ר", לשון זכר יחיד). אם תואם רשימה קיימת - השם בדיוק. אם אין - null.
- "field_canonicals": אובייקט {field_key: canonical_value} עבור כל שדה מותאם שדורש נירמול. ערך קנוני נקי וקצר. אם תואם רשימה קיימת לאותו שדה - השם בדיוק. אם אין ערך - השמט את המפתח.
- השב רק JSON תקין במבנה הבא, ללא טקסט נוסף:
{"tags":[{"tag":"...","source_field_key":"...","matched_seed":true,"confidence":0.0}],"organization_canonical":"...","role_canonical":"...","field_canonicals":{"<key>":"..."}}

הטקסטים של המשתמש:
${sources.map(s => {
  const flags = [s.extract ? "extract" : null, s.canonicalize ? "canonicalize" : null].filter(Boolean).join(",");
  return `[${s.key}] (${flags}) ${s.label}: ${s.text}`;
}).join("\n\n")}`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${LOVABLE_KEY}` },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiResp.ok) {
      const txt = await aiResp.text();
      await supabase.from("tag_extraction_jobs").update({ status: "error", processed_at: new Date().toISOString() }).eq("profile_id", profile_id);
      return new Response(JSON.stringify({ error: "ai_error", status: aiResp.status, detail: txt }), {
        status: aiResp.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiJson = await aiResp.json();
    const content = aiJson?.choices?.[0]?.message?.content ?? "{}";
    let parsed: any = {};
    try { parsed = JSON.parse(content); } catch { parsed = {}; }
    const tags: any[] = Array.isArray(parsed.tags) ? parsed.tags : [];

    const sourceKeyToField = new Map(sources.map(s => [s.key, s.field_id]));
    const seedSet = new Set(seedTags);

    const rows = tags
      .filter(t => typeof t?.tag === "string" && t.tag.trim())
      .slice(0, 5)
      .map(t => ({
        profile_id,
        community_id: profile.community_id,
        tag: String(t.tag).trim(),
        source_field_id: sourceKeyToField.get(t.source_field_key) ?? null,
        source_field_key: t.source_field_key ?? null,
        confidence: Math.max(0, Math.min(1, Number(t.confidence) || 0.8)),
        is_seed: seedSet.has(String(t.tag).trim()) || !!t.matched_seed,
        model_version: MODEL_VERSION,
      }));

    // Replace
    await supabase.from("profile_tags").delete().eq("profile_id", profile_id);
    if (rows.length) {
      const { error: insErr } = await supabase.from("profile_tags").insert(rows);
      if (insErr) throw insErr;
    }

    // Canonicalize org/role on the profile + register in taxonomy
    const orgCanon = typeof parsed.organization_canonical === "string" ? parsed.organization_canonical.trim() : null;
    const roleCanon = typeof parsed.role_canonical === "string" ? parsed.role_canonical.trim() : null;
    const profileUpdate: Record<string, any> = {};
    if (orgCanon !== null) profileUpdate.organization_canonical = orgCanon || null;
    if (roleCanon !== null) profileUpdate.role_canonical = roleCanon || null;
    if (Object.keys(profileUpdate).length) {
      await supabase.from("profiles").update(profileUpdate).eq("id", profile_id);
    }

    const taxonomyRows: any[] = [];
    if (orgCanon) taxonomyRows.push({ community_id: profile.community_id, tag: orgCanon, category: "organization", is_seed: false });
    if (roleCanon) taxonomyRows.push({ community_id: profile.community_id, tag: roleCanon, category: "role", is_seed: false });
    if (taxonomyRows.length) {
      await supabase.from("community_tag_taxonomy").upsert(taxonomyRows, { onConflict: "community_id,category,tag", ignoreDuplicates: true });
    }

    // Per-field canonicals
    const fieldCanonicals = (parsed && typeof parsed.field_canonicals === "object" && parsed.field_canonicals) || {};
    const fieldCanonRows: any[] = [];
    const fieldTaxRows: any[] = [];
    for (const s of canonSources) {
      if (!s.field_id) continue;
      const raw = fieldCanonicals[s.key];
      if (typeof raw !== "string") continue;
      const canon = raw.trim();
      if (!canon) continue;
      fieldCanonRows.push({
        profile_id,
        community_id: profile.community_id,
        field_id: s.field_id,
        value_canonical: canon,
      });
      fieldTaxRows.push({ community_id: profile.community_id, tag: canon, category: `field:${s.key}`, is_seed: false });
    }
    if (fieldCanonRows.length) {
      await supabase.from("profile_field_values").upsert(fieldCanonRows, { onConflict: "profile_id,field_id" });
    }
    if (fieldTaxRows.length) {
      await supabase.from("community_tag_taxonomy").upsert(fieldTaxRows, { onConflict: "community_id,category,tag", ignoreDuplicates: true });
    }

    await supabase.from("tag_extraction_jobs")
      .update({ status: "done", processed_at: new Date().toISOString() })
      .eq("profile_id", profile_id);

    return new Response(JSON.stringify({ ok: true, count: rows.length, tags: rows }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("extract-profile-tags error", e);
    return new Response(JSON.stringify({ error: String(e?.message ?? e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
