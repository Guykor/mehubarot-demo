import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CommunityField } from "@/hooks/useCommunityFields";

interface Props {
  fields: CommunityField[];
  values: Record<string, any>;
  errors?: Record<string, string>;
  onChange: (fieldId: string, value: any) => void;
}

export function DynamicFieldsForm({ fields, values, errors = {}, onChange }: Props) {
  if (!fields.length) return null;

  return (
    <div className="space-y-4">
      {fields.map((f) => {
        const v = values[f.id];
        const err = errors[f.id];
        const id = `cf-${f.id}`;
        return (
          <div key={f.id} className="space-y-2">
            {f.field_type !== "checkbox" && (
              <Label htmlFor={id}>
                {f.label} {f.required && <span className="text-destructive">*</span>}
              </Label>
            )}

            {f.field_type === "short_text" && (
              <Input id={id} value={v ?? ""} onChange={(e) => onChange(f.id, e.target.value)} className={err ? "border-destructive" : ""} />
            )}
            {f.field_type === "long_text" && (
              <Textarea id={id} value={v ?? ""} rows={4} onChange={(e) => onChange(f.id, e.target.value)} className={err ? "border-destructive" : ""} />
            )}
            {f.field_type === "number" && (
              <Input id={id} type="number" value={v ?? ""} onChange={(e) => onChange(f.id, e.target.value === "" ? null : Number(e.target.value))} className={err ? "border-destructive" : ""} />
            )}
            {f.field_type === "date" && (
              <Input id={id} type="date" value={v ?? ""} onChange={(e) => onChange(f.id, e.target.value)} className={err ? "border-destructive" : ""} />
            )}
            {f.field_type === "phone" && (
              <Input id={id} type="tel" dir="ltr" value={v ?? ""} onChange={(e) => onChange(f.id, e.target.value)} className={err ? "border-destructive" : ""} />
            )}
            {f.field_type === "url" && (
              <Input id={id} type="url" dir="ltr" value={v ?? ""} onChange={(e) => onChange(f.id, e.target.value)} className={err ? "border-destructive" : ""} />
            )}
            {f.field_type === "checkbox" && (
              <div className="flex items-center gap-2">
                <Checkbox id={id} checked={!!v} onCheckedChange={(c) => onChange(f.id, !!c)} />
                <Label htmlFor={id} className="cursor-pointer">
                  {f.label} {f.required && <span className="text-destructive">*</span>}
                </Label>
              </div>
            )}
            {f.field_type === "select" && (
              <Select value={v ?? ""} onValueChange={(val) => onChange(f.id, val)}>
                <SelectTrigger className={err ? "border-destructive" : ""}>
                  <SelectValue placeholder="בחר..." />
                </SelectTrigger>
                <SelectContent>
                  {f.options.map((opt) => (
                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {f.field_type === "multi_select" && (
              <div className="flex flex-wrap gap-2">
                {f.options.map((opt) => {
                  const arr: string[] = Array.isArray(v) ? v : [];
                  const active = arr.includes(opt);
                  return (
                    <Badge
                      key={opt}
                      variant={active ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => {
                        const next = active ? arr.filter((x) => x !== opt) : [...arr, opt];
                        onChange(f.id, next);
                      }}
                    >
                      {opt}
                    </Badge>
                  );
                })}
              </div>
            )}

            {f.help_text && <p className="text-xs text-muted-foreground">{f.help_text}</p>}
            {err && <p className="text-xs text-destructive">{err}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function validateDynamicFields(
  fields: CommunityField[],
  values: Record<string, any>
): Record<string, string> {
  const errs: Record<string, string> = {};
  for (const f of fields) {
    const v = values[f.id];
    if (f.required) {
      const empty =
        v === null || v === undefined ||
        (typeof v === "string" && v.trim() === "") ||
        (Array.isArray(v) && v.length === 0) ||
        (f.field_type === "checkbox" && !v);
      if (empty) errs[f.id] = "שדה חובה";
    }
    if (v && f.field_type === "url" && typeof v === "string") {
      try { new URL(v); } catch { errs[f.id] = "כתובת לא תקינה"; }
    }
  }
  return errs;
}
