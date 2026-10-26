import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useCurrentProfile, useUpdateProfile, OccupationField } from "@/hooks/useProfile";
import { useAuth } from "@/hooks/useAuth";
import { useCities } from "@/hooks/useCities";
import { occupationLabels } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { User, LogOut, KeyRound, EyeOff, Trash2 } from "lucide-react";
import { AvatarUpload } from "@/components/AvatarUpload";
import { CohortOptIn } from "@/components/CohortOptIn";
import { supabase } from "@/integrations/supabase/client";

function ChangePasswordSection() {
  const { toast } = useToast();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changing, setChanging] = useState(false);

  const handleChangePassword = async () => {
    if (newPassword.length < 6) {
      toast({ title: "הסיסמה חייבת להכיל לפחות 6 תווים", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "הסיסמאות אינן תואמות", variant: "destructive" });
      return;
    }
    setChanging(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast({ title: "הסיסמה שונתה בהצלחה" });
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      toast({ title: "שגיאה בשינוי הסיסמה", variant: "destructive" });
    } finally {
      setChanging(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-primary" />
          שינוי סיסמה
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>סיסמה חדשה</Label>
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="לפחות 6 תווים"
            dir="ltr"
          />
        </div>
        <div className="space-y-2">
          <Label>אימות סיסמה</Label>
          <Input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="הזן שוב את הסיסמה"
            dir="ltr"
          />
        </div>
        <Button
          onClick={handleChangePassword}
          disabled={changing || !newPassword || !confirmPassword}
          className="w-full"
        >
          {changing ? "משנה..." : "שנה סיסמה"}
        </Button>
      </CardContent>
    </Card>
  );
}

function PrivacySection({ initialHidden, userId }: { initialHidden: boolean; userId: string | undefined }) {
  const { toast } = useToast();
  const [hidden, setHidden] = useState(initialHidden);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setHidden(initialHidden); }, [initialHidden]);

  const toggle = async (next: boolean) => {
    if (!userId) return;
    setSaving(true);
    const prev = hidden;
    setHidden(next);
    const { error } = await supabase
      .from("profiles")
      .update({ hidden_from_directory: next })
      .eq("user_id", userId);
    setSaving(false);
    if (error) {
      setHidden(prev);
      toast({ title: "שגיאה בשמירת ההעדפה", variant: "destructive" });
    } else {
      toast({ title: next ? "הפרופיל מוסתר משאר המשתתפים" : "הפרופיל גלוי שוב" });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <EyeOff className="h-5 w-5 text-primary" />
          פרטיות הפרופיל
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Label className="text-base">הסתר את הפרופיל שלי</Label>
            <p className="text-sm text-muted-foreground">
              כשמופעל, שאר המשתתפים לא יראו את הפרופיל שלך. חיבורים קיימים יישמרו.
            </p>
          </div>
          <Switch checked={hidden} onCheckedChange={toggle} disabled={saving} />
        </div>
      </CardContent>
    </Card>
  );
}

function DeleteAccountSection() {
  const { toast } = useToast();
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const { error } = await supabase.functions.invoke("delete-account");
      if (error) throw error;
      toast({ title: "החשבון נמחק" });
      await supabase.auth.signOut();
      window.location.href = "/auth";
    } catch (e) {
      console.error(e);
      toast({ title: "שגיאה במחיקת החשבון", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <Trash2 className="h-5 w-5" />
          מחיקת חשבון
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          פעולה זו מוחקת לצמיתות את הפרופיל, החיבורים, ההתראות וההרשמה שלך. לא ניתן לבטל.
        </p>
        <AlertDialog onOpenChange={() => setConfirmText("")}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="w-full">מחק את החשבון שלי</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>מחיקת חשבון לצמיתות</AlertDialogTitle>
              <AlertDialogDescription>
                כדי לאשר, הקלד <b>מחיקה</b> בשדה למטה ולחץ "מחק". פעולה זו אינה הפיכה.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="מחיקה"
            />
            <AlertDialogFooter>
              <AlertDialogCancel>ביטול</AlertDialogCancel>
              <AlertDialogAction
                disabled={confirmText !== "מחיקה" || deleting}
                onClick={handleDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? "מוחק..." : "מחק"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}



export default function Profile() {
  const { toast } = useToast();
  const { signOut, user } = useAuth();
  const { cities } = useCities();
  const { data: profile, isLoading } = useCurrentProfile();
  const updateProfile = useUpdateProfile();

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    city: "",
    occupation: "" as OccupationField | "",
    role: "",
    social_account: "",
    looking_for: "",
    can_offer: "",
    avatar_url: null as string | null,
    organization: "",
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || "",
        phone: profile.phone || "",
        city: profile.city || "",
        occupation: (profile.occupation as OccupationField) || "",
        role: (profile as any).role || "",
        social_account: profile.social_account || "",
        looking_for: profile.looking_for || "",
        can_offer: profile.can_offer || "",
        avatar_url: profile.avatar_url || null,
        organization: profile.organization || "",
      });
    }
  }, [profile]);

  const handleAvatarChange = async (url: string | null) => {
    setFormData({ ...formData, avatar_url: url });
    
    // Auto-save avatar to database immediately
    try {
      await updateProfile.mutateAsync({ avatar_url: url, full_name: formData.full_name });
      toast({ title: "תמונת הפרופיל עודכנה" });
    } catch {
      toast({ title: "שגיאה בשמירת התמונה", variant: "destructive" });
    }
  };

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({
        full_name: formData.full_name,
        phone: formData.phone || null,
        city: formData.city || null,
        occupation: formData.occupation || null,
        role: formData.role || null,
        social_account: formData.social_account || null,
        looking_for: formData.looking_for || null,
        can_offer: formData.can_offer || null,
        avatar_url: formData.avatar_url,
        organization: formData.organization || null,
      } as any);
      toast({ title: "הפרופיל נשמר בהצלחה" });
    } catch {
      toast({ title: "שגיאה", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 pb-20 md:pb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <User className="h-6 w-6 text-primary" />
          הפרופיל שלי
        </h1>

        <Card>
          <CardHeader>
            <CardTitle>פרטים אישיים</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Avatar Upload */}
            <div className="flex justify-center">
              <AvatarUpload
                currentAvatarUrl={formData.avatar_url}
                fullName={formData.full_name || "User"}
                onAvatarChange={handleAvatarChange}
              />
            </div>

            <div className="space-y-2">
              <Label>אימייל</Label>
              <Input value={profile?.email || ""} disabled className="bg-muted" dir="ltr" />
            </div>
            <div className="space-y-2">
              <Label>שם מלא</Label>
              <Input
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>שם ארגון (אופציונלי)</Label>
              <Input
                value={formData.organization}
                onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                placeholder="שם הארגון או החברה"
              />
            </div>
            <div className="space-y-2">
              <Label>טלפון</Label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>עיר</Label>
              <Select value={formData.city} onValueChange={(v) => setFormData({ ...formData, city: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="בחר עיר" />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>תחום</Label>
              <Select
                value={formData.occupation}
                onValueChange={(v) => setFormData({ ...formData, occupation: v as OccupationField })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="בחר תחום" />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(occupationLabels) as OccupationField[]).map((k) => (
                    <SelectItem key={k} value={k}>
                      {occupationLabels[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>תפקיד</Label>
              <Input
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                placeholder="לדוגמה: מנכ״ל, מעצבת, יועץ..."
              />
            </div>
            <div className="space-y-2">
              <Label>חשבון חברתי (LinkedIn / Instagram)</Label>
              <Input
                value={formData.social_account}
                onChange={(e) => setFormData({ ...formData, social_account: e.target.value })}
                placeholder="קישור או שם משתמש"
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label>מה אתה מחפש?</Label>
              <Textarea
                value={formData.looking_for}
                onChange={(e) => setFormData({ ...formData, looking_for: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>מה אתה יכול להציע?</Label>
              <Textarea
                value={formData.can_offer}
                onChange={(e) => setFormData({ ...formData, can_offer: e.target.value })}
              />
            </div>
            <Button
              onClick={handleSave}
              disabled={updateProfile.isPending}
              className="w-full gradient-primary text-primary-foreground"
            >
              {updateProfile.isPending ? "שומר..." : "שמירה"}
            </Button>
          </CardContent>
        </Card>

        {/* Cohort Management */}
        <CohortOptIn />

        {/* Change Password */}
        {/* Change password hidden in demo */}

        {/* Privacy / hide profile */}
        <PrivacySection
          initialHidden={(profile as any)?.hidden_from_directory ?? false}
          userId={user?.id}
        />

        {/* Delete account */}
        {/* Delete account hidden in demo */}

        <Button variant="outline" className="w-full" onClick={signOut}>
          <LogOut className="h-4 w-4 ml-2" />
          התנתקות
        </Button>
      </div>
    </Layout>
  );
}
