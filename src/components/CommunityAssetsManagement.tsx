import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Image as ImageIcon, Loader2, Palette, Save, Upload, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CommunityRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  logo_path: string | null;
  welcome_title: string | null;
  welcome_subtitle: string | null;
  welcome_body: string | null;
  welcome_hero_path: string | null;
  welcome_cta_label: string | null;
  welcome_cta_url: string | null;
}

const FIELDS =
  "id, slug, name, description, primary_color, secondary_color, logo_path, welcome_title, welcome_subtitle, welcome_body, welcome_hero_path, welcome_cta_label, welcome_cta_url";

export function CommunityAssetsManagement() {
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [communities, setCommunities] = useState<CommunityRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CommunityRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc("has_role", {
        _user_id: (await supabase.auth.getUser()).data.user?.id,
        _role: "admin",
      });
      setIsAdmin(Boolean(data));
    })();
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("communities")
        .select(FIELDS)
        .order("name");
      if (error) toast({ title: "שגיאה בטעינת קהילות", description: error.message });
      const rows = (data ?? []) as CommunityRow[];
      setCommunities(rows);
      if (rows.length && !selectedId) setSelectedId(rows[0].id);
      setLoading(false);
    })();
  }, [isAdmin]);

  useEffect(() => {
    const row = communities.find((c) => c.id === selectedId) ?? null;
    setDraft(row);
  }, [selectedId, communities]);

  // Load signed previews for the selected community
  useEffect(() => {
    if (!draft) return;
    const paths = [draft.logo_path, draft.welcome_hero_path].filter(Boolean) as string[];
    if (paths.length === 0) {
      setPreviews({});
      return;
    }
    (async () => {
      const next: Record<string, string> = {};
      for (const p of paths) {
        const { data } = await supabase.storage
          .from("community-assets")
          .createSignedUrl(p, 60 * 30);
        if (data?.signedUrl) next[p] = data.signedUrl;
      }
      setPreviews(next);
    })();
  }, [draft?.logo_path, draft?.welcome_hero_path]);

  if (isAdmin === null) return null;
  if (!isAdmin) return null;

  const updateField = <K extends keyof CommunityRow>(key: K, value: CommunityRow[K]) => {
    if (!draft) return;
    setDraft({ ...draft, [key]: value });
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    const { id, slug, ...rest } = draft;
    const { error } = await supabase.from("communities").update(rest).eq("id", id);
    setSaving(false);
    if (error) {
      toast({ title: "שמירה נכשלה", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "נשמר בהצלחה" });
    setCommunities((prev) => prev.map((c) => (c.id === id ? draft : c)));
  };

  const handleUpload = async (
    file: File,
    kind: "logo_path" | "welcome_hero_path"
  ) => {
    if (!draft) return;
    const ext = file.name.split(".").pop() || "bin";
    const path = `${draft.slug}/${kind === "logo_path" ? "logo" : "welcome-hero"}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("community-assets")
      .upload(path, file, { upsert: true, contentType: file.type });
    if (error) {
      toast({ title: "העלאה נכשלה", description: error.message, variant: "destructive" });
      return;
    }
    // Remove the previous file (best-effort) so the bucket stays clean
    const previous = draft[kind];
    if (previous && previous !== path) {
      await supabase.storage.from("community-assets").remove([previous]);
    }
    const next = { ...draft, [kind]: path };
    setDraft(next);
    const { error: upErr } = await supabase
      .from("communities")
      .update({ [kind]: path })
      .eq("id", draft.id);
    if (upErr) {
      toast({ title: "עדכון נכסים נכשל", description: upErr.message, variant: "destructive" });
      return;
    }
    setCommunities((prev) => prev.map((c) => (c.id === draft.id ? next : c)));
    toast({ title: "הנכס הועלה" });
  };

  const handleRemoveAsset = async (kind: "logo_path" | "welcome_hero_path") => {
    if (!draft) return;
    const previous = draft[kind];
    if (previous) {
      await supabase.storage.from("community-assets").remove([previous]);
    }
    const next = { ...draft, [kind]: null };
    setDraft(next);
    await supabase.from("communities").update({ [kind]: null }).eq("id", draft.id);
    setCommunities((prev) => prev.map((c) => (c.id === draft.id ? next : c)));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-primary" />
          ניהול נכסי קהילה
          <Badge variant="secondary" className="mr-2">סופר-אדמין</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {loading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : communities.length === 0 ? (
          <p className="text-sm text-muted-foreground">לא נמצאו קהילות</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {communities.map((c) => (
                <Button
                  key={c.id}
                  size="sm"
                  variant={c.id === selectedId ? "default" : "outline"}
                  onClick={() => setSelectedId(c.id)}
                >
                  {c.name}
                </Button>
              ))}
            </div>

            {draft && (
              <div className="space-y-6">
                {/* ───────── Identity ───────── */}
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-muted-foreground">זהות בסיסית</h3>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>שם הקהילה</Label>
                      <Input
                        value={draft.name ?? ""}
                        onChange={(e) => updateField("name", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Slug (לא ניתן לשינוי)</Label>
                      <Input value={draft.slug} disabled />
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                      <Label>תיאור</Label>
                      <Textarea
                        rows={2}
                        value={draft.description ?? ""}
                        onChange={(e) => updateField("description", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>צבע ראשי (HSL או HEX)</Label>
                      <Input
                        value={draft.primary_color ?? ""}
                        placeholder="270 80% 60%"
                        onChange={(e) => updateField("primary_color", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>צבע משני</Label>
                      <Input
                        value={draft.secondary_color ?? ""}
                        placeholder="330 80% 60%"
                        onChange={(e) => updateField("secondary_color", e.target.value)}
                      />
                    </div>
                  </div>

                  <AssetUploader
                    label="לוגו"
                    preview={draft.logo_path ? previews[draft.logo_path] : undefined}
                    onUpload={(f) => handleUpload(f, "logo_path")}
                    onRemove={() => handleRemoveAsset("logo_path")}
                    hasAsset={Boolean(draft.logo_path)}
                  />
                </section>

                {/* ───────── Welcome page ───────── */}
                <section className="space-y-4 border-t pt-6">
                  <h3 className="text-sm font-semibold text-muted-foreground">דף Welcome / Landing</h3>
                  <div className="grid gap-3">
                    <div className="space-y-1.5">
                      <Label>כותרת ראשית</Label>
                      <Input
                        value={draft.welcome_title ?? ""}
                        onChange={(e) => updateField("welcome_title", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>כותרת משנה</Label>
                      <Input
                        value={draft.welcome_subtitle ?? ""}
                        onChange={(e) => updateField("welcome_subtitle", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>תוכן</Label>
                      <Textarea
                        rows={4}
                        value={draft.welcome_body ?? ""}
                        onChange={(e) => updateField("welcome_body", e.target.value)}
                      />
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>טקסט כפתור CTA</Label>
                        <Input
                          value={draft.welcome_cta_label ?? ""}
                          onChange={(e) => updateField("welcome_cta_label", e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>קישור כפתור CTA</Label>
                        <Input
                          dir="ltr"
                          value={draft.welcome_cta_url ?? ""}
                          onChange={(e) => updateField("welcome_cta_url", e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <AssetUploader
                    label="תמונת Hero לדף Welcome"
                    preview={draft.welcome_hero_path ? previews[draft.welcome_hero_path] : undefined}
                    onUpload={(f) => handleUpload(f, "welcome_hero_path")}
                    onRemove={() => handleRemoveAsset("welcome_hero_path")}
                    hasAsset={Boolean(draft.welcome_hero_path)}
                  />
                </section>

                <div className="flex justify-end">
                  <Button onClick={handleSave} disabled={saving}>
                    {saving ? (
                      <Loader2 className="h-4 w-4 ml-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 ml-2" />
                    )}
                    שמירה
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function AssetUploader({
  label,
  preview,
  onUpload,
  onRemove,
  hasAsset,
}: {
  label: string;
  preview?: string;
  onUpload: (file: File) => void;
  onRemove: () => void;
  hasAsset: boolean;
}) {
  return (
    <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm">{label}</Label>
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline">
            <label className="cursor-pointer">
              <Upload className="h-4 w-4 ml-2" />
              העלאה
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUpload(f);
                  e.target.value = "";
                }}
              />
            </label>
          </Button>
          {hasAsset && (
            <Button size="sm" variant="ghost" onClick={onRemove}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      <div className="flex h-32 items-center justify-center overflow-hidden rounded-md bg-background">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={label} className="max-h-full max-w-full object-contain" />
        ) : (
          <div className="flex flex-col items-center text-muted-foreground text-xs">
            <ImageIcon className="h-6 w-6 mb-1" />
            אין תמונה
          </div>
        )}
      </div>
    </div>
  );
}
