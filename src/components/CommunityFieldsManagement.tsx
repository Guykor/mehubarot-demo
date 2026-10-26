import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  useCommunityFields,
  useUpsertCommunityField,
  useDeleteCommunityField,
  useCommunityTaxonomy,
  CommunityFieldType,
} from "@/hooks/useCommunityFields";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, Sparkles, Tags } from "lucide-react";

const TYPE_LABELS: Record<CommunityFieldType, string> = {
  short_text: "טקסט קצר",
  long_text: "טקסט ארוך",
  select: "בחירה",
  multi_select: "בחירה מרובה",
  number: "מספר",
  date: "תאריך",
  phone: "טלפון",
  url: "URL",
  checkbox: "כן/לא",
};

export function CommunityFieldsManagement() {
  const { data: communities = [] } = useQuery({
    queryKey: ["all-communities-admin"],
    queryFn: async () => {
      const { data, error } = await supabase.from("communities").select("id, name, slug").order("name");
      if (error) throw error;
      return data;
    },
  });

  const [communityId, setCommunityId] = useState<string>("");
  useEffect(() => { if (!communityId && communities[0]) setCommunityId(communities[0].id); }, [communities, communityId]);

  const { data: fields = [], refetch } = useCommunityFields(communityId || null, true);
  const upsert = useUpsertCommunityField();
  const del = useDeleteCommunityField();
  const taxonomy = useCommunityTaxonomy(communityId || null);

  const [draft, setDraft] = useState({
    key: "", label: "", field_type: "short_text" as CommunityFieldType,
    options: "", required: false, extract_tags: false, canonicalize: false, help_text: "",
  });
  const [newTag, setNewTag] = useState("");

  const proposedTags = useQuery({
    queryKey: ["proposed-tags", communityId],
    enabled: !!communityId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profile_tags" as any)
        .select("tag")
        .eq("community_id", communityId)
        .eq("is_seed", false);
      if (error) throw error;
      const counts = new Map<string, number>();
      for (const r of (data as any[]) ?? []) counts.set(r.tag, (counts.get(r.tag) ?? 0) + 1);
      const seedSet = new Set((taxonomy.data ?? []).map((t: any) => t.tag));
      return [...counts.entries()]
        .filter(([t]) => !seedSet.has(t))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 30);
    },
  });

  const addField = async () => {
    if (!communityId || !draft.key.trim() || !draft.label.trim()) {
      toast({ title: "חסרים שדות", variant: "destructive" });
      return;
    }
    const options = ["select", "multi_select"].includes(draft.field_type)
      ? draft.options.split(",").map((s) => s.trim()).filter(Boolean)
      : [];
    await upsert.mutateAsync({
      community_id: communityId,
      key: draft.key.trim(),
      label: draft.label.trim(),
      help_text: draft.help_text || null,
      field_type: draft.field_type,
      options,
      required: draft.required,
      extract_tags: draft.extract_tags,
      canonicalize: draft.canonicalize,
      is_active: true,
      order_index: fields.length,
    });
    setDraft({ key: "", label: "", field_type: "short_text", options: "", required: false, extract_tags: false, canonicalize: false, help_text: "" });
    refetch();
    toast({ title: "השדה נוסף" });
  };

  const toggleActive = async (f: any) => {
    await upsert.mutateAsync({ ...f, is_active: !f.is_active });
    refetch();
  };
  const toggleExtract = async (f: any) => {
    await upsert.mutateAsync({ ...f, extract_tags: !f.extract_tags });
    refetch();
  };
  const toggleCanonicalize = async (f: any) => {
    await upsert.mutateAsync({ ...f, canonicalize: !f.canonicalize });
    refetch();
  };
  const removeField = async (id: string) => {
    if (!confirm("למחוק את השדה? כל התשובות שלו יימחקו.")) return;
    await del.mutateAsync(id);
    refetch();
  };

  const reExtractAll = async () => {
    if (!communityId) return;
    const { data: profs } = await supabase.from("profiles").select("id").eq("community_id", communityId);
    if (!profs?.length) { toast({ title: "אין פרופילים" }); return; }
    toast({ title: `מפעיל חילוץ מחדש על ${profs.length} פרופילים...` });
    for (const p of profs) {
      supabase.functions.invoke("extract-profile-tags", { body: { profile_id: p.id } }).catch(() => {});
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          שדות הרשמה ותגיות
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label>קהילה</Label>
          <Select value={communityId} onValueChange={setCommunityId}>
            <SelectTrigger><SelectValue placeholder="בחר קהילה" /></SelectTrigger>
            <SelectContent>
              {communities.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Fields list */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">שדות מותאמים אישית</h3>
            <Badge variant="outline">{fields.length}</Badge>
          </div>

          <div className="space-y-2">
            {fields.map((f) => (
              <div key={f.id} className="flex flex-wrap items-center gap-2 p-3 rounded-lg border bg-muted/30">
                <div className="flex-1 min-w-[180px]">
                  <div className="font-medium">{f.label}</div>
                  <div className="text-xs text-muted-foreground">{f.key} · {TYPE_LABELS[f.field_type]}{f.required ? " · חובה" : ""}</div>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <Switch checked={f.is_active} onCheckedChange={() => toggleActive(f)} />
                  <span>פעיל</span>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <Switch checked={f.extract_tags} onCheckedChange={() => toggleExtract(f)} />
                  <span>חילוץ תגיות</span>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <Switch checked={f.canonicalize} onCheckedChange={() => toggleCanonicalize(f)} />
                  <span>נירמול AI</span>
                </div>
                <Button size="icon" variant="ghost" onClick={() => removeField(f.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>

          {/* Add new */}
          <div className="grid gap-2 md:grid-cols-2 p-3 rounded-lg border border-dashed">
            <Input placeholder="מפתח (אנגלית, ללא רווחים)" value={draft.key} onChange={(e) => setDraft({ ...draft, key: e.target.value })} dir="ltr" />
            <Input placeholder="כותרת בעברית" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
            <Select value={draft.field_type} onValueChange={(v) => setDraft({ ...draft, field_type: v as CommunityFieldType })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(TYPE_LABELS) as CommunityFieldType[]).map((k) => (
                  <SelectItem key={k} value={k}>{TYPE_LABELS[k]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input placeholder="אפשרויות (מופרדות בפסיק)" value={draft.options} onChange={(e) => setDraft({ ...draft, options: e.target.value })} disabled={!["select","multi_select"].includes(draft.field_type)} />
            <Input placeholder="טקסט עזרה (אופציונלי)" value={draft.help_text} onChange={(e) => setDraft({ ...draft, help_text: e.target.value })} className="md:col-span-2" />
            <div className="flex items-center gap-4 md:col-span-2">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={draft.required} onCheckedChange={(c) => setDraft({ ...draft, required: !!c })} /> חובה
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={draft.extract_tags} onCheckedChange={(c) => setDraft({ ...draft, extract_tags: !!c })} /> חילוץ תגיות AI
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={draft.canonicalize} onCheckedChange={(c) => setDraft({ ...draft, canonicalize: !!c })} /> נירמול AI
              </label>
              <Button className="ms-auto" onClick={addField} disabled={upsert.isPending}>
                <Plus className="h-4 w-4 ml-1" /> הוסף שדה
              </Button>
            </div>
          </div>
        </div>

        {/* Taxonomy */}
        <div className="space-y-3 pt-4 border-t">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2"><Tags className="h-4 w-4" /> מילון תגיות</h3>
            <Button size="sm" variant="outline" onClick={reExtractAll}>הרץ חילוץ על כולם</Button>
          </div>
          <div className="flex gap-2">
            <Input placeholder="תגית חדשה" value={newTag} onChange={(e) => setNewTag(e.target.value)} />
            <Button onClick={async () => { if (newTag.trim()) { await taxonomy.add.mutateAsync(newTag.trim()); setNewTag(""); } }}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(taxonomy.data ?? []).map((t: any) => (
              <Badge key={t.id} variant="secondary" className="gap-1">
                {t.tag}
                <button onClick={() => taxonomy.remove.mutate(t.id)} className="hover:text-destructive">×</button>
              </Badge>
            ))}
            {(taxonomy.data ?? []).length === 0 && <p className="text-xs text-muted-foreground">אין תגיות seed - ה-AI יציע חדשות</p>}
          </div>

          {!!(proposedTags.data ?? []).length && (
            <div className="pt-2">
              <p className="text-xs text-muted-foreground mb-2">תגיות שה-AI הציע (לחץ להוסיף ל-seed):</p>
              <div className="flex flex-wrap gap-2">
                {proposedTags.data!.map(([tag, count]) => (
                  <Badge
                    key={tag}
                    variant="outline"
                    className="cursor-pointer"
                    onClick={() => taxonomy.add.mutate(tag)}
                  >
                    {tag} <span className="text-muted-foreground mr-1">×{count}</span>
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
