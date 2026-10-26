import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurrentProfile, useUpdateProfile, OccupationField } from '@/hooks/useProfile';
import { useCities } from '@/hooks/useCities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { occupationLabels } from '@/types';
import { ArrowLeft, Sparkles, User, MapPin, Gift, Link2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCommunity } from '@/contexts/CommunityContext';
import { useCommunityFields, useProfileFieldValues, useSaveProfileFieldValues } from '@/hooks/useCommunityFields';
import { DynamicFieldsForm, validateDynamicFields } from '@/components/DynamicFieldsForm';

export default function Onboarding() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { cities } = useCities();
  const { data: profile, isLoading } = useCurrentProfile();
  const updateProfile = useUpdateProfile();
  const { community } = useCommunity();
  const { data: customFields = [] } = useCommunityFields(community?.id);
  const { data: existingValues = [] } = useProfileFieldValues(profile?.id);
  const saveValues = useSaveProfileFieldValues();
  const [step, setStep] = useState(1);
  const [cityOpen, setCityOpen] = useState(false);
  const [customValues, setCustomValues] = useState<Record<string, any>>({});
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    social_account: '',
    city: '',
    occupation: '' as OccupationField | '',
    role: '',
    looking_for: '',
    can_offer: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [customErrors, setCustomErrors] = useState<Record<string, string>>({});

  // Pre-fill with existing profile data when loaded
  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        phone: profile.phone || '',
        social_account: (profile as any).social_account || '',
        city: profile.city || '',
        occupation: (profile.occupation as OccupationField) || '',
        role: (profile as any).role || '',
        looking_for: profile.looking_for || '',
        can_offer: profile.can_offer || '',
      });
    }
  }, [profile]);

  useEffect(() => {
    if (existingValues.length) {
      const map: Record<string, any> = {};
      for (const v of existingValues) map[v.field_id] = v.value;
      setCustomValues(map);
    }
  }, [existingValues]);

  const validateStep = (currentStep: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (currentStep === 1) {
      if (!formData.full_name.trim()) {
        newErrors.full_name = 'שם מלא הוא שדה חובה';
      }
      if (!formData.phone.trim()) {
        newErrors.phone = 'מספר טלפון הוא שדה חובה';
      } else if (!/^[\d\s+\-()]+$/.test(formData.phone)) {
        newErrors.phone = 'מספר טלפון לא תקין';
      }
      if (!formData.social_account.trim()) {
        newErrors.social_account = 'חשבון חברתי הוא שדה חובה';
      }
    }

    if (currentStep === 2) {
      if (!formData.city) {
        newErrors.city = 'עיר מגורים היא שדה חובה';
      }
      if (!formData.occupation) {
        newErrors.occupation = 'תחום עיסוק הוא שדה חובה';
      }
    }

    if (currentStep === 3) {
      const cErrs = validateDynamicFields(customFields, customValues);
      setCustomErrors(cErrs);
      if (Object.keys(cErrs).length) {
        setErrors(newErrors);
        return false;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = async () => {
    if (!validateStep(step)) {
      return;
    }

    if (step < 3) {
      setStep(step + 1);
    } else {
      try {
        await updateProfile.mutateAsync({
          full_name: formData.full_name,
          phone: formData.phone || null,
          social_account: formData.social_account || null,
          city: formData.city || null,
          occupation: formData.occupation || null,
          role: formData.role || null,
          looking_for: formData.looking_for || null,
          can_offer: formData.can_offer || null,
        } as any);

        if (profile?.id && community?.id && customFields.length) {
          const values = customFields
            .map((f) => ({ field_id: f.id, value: customValues[f.id] ?? null }))
            .filter((v) => v.value !== null && v.value !== undefined && v.value !== "");
          if (values.length) {
            await saveValues.mutateAsync({ profileId: profile.id, communityId: community.id, values });
          }
        }

        toast({
          title: "הפרופיל נשמר!",
          description: "ברוכים הבאים למחוברות"
        });
        navigate('/');
      } catch (error) {
        toast({
          title: "שגיאה",
          description: "לא ניתן לשמור את הפרופיל",
          variant: "destructive"
        });
      }
    }
  };


  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const stepIcons = [
    { icon: User, label: 'פרטים אישיים' },
    { icon: MapPin, label: 'מיקום ותחום' },
    { icon: Gift, label: 'מה אני מציע' },
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-soft animate-scale-in">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full gradient-primary">
            <Sparkles className="h-8 w-8 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">ברוכים הבאים למחוברות</CardTitle>
          <CardDescription>
            {step === 1 && 'נתחיל עם הפרטים הבסיסיים'}
            {step === 2 && 'איפה אתה נמצא ובמה אתה עוסק?'}
            {step === 3 && 'מה אתה יכול להציע לקהילה?'}
          </CardDescription>
          <div className="flex justify-center gap-2 mt-4">
            {stepIcons.map((s, index) => (
              <div
                key={index}
                className={cn(
                  "flex items-center gap-1 px-3 py-1.5 rounded-full text-xs transition-all",
                  index + 1 <= step 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted text-muted-foreground'
                )}
              >
                <s.icon className="h-3 w-3" />
                <span className="hidden sm:inline">{s.label}</span>
              </div>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-2">
                <Label htmlFor="fullName">שם מלא *</Label>
                <Input
                  id="fullName"
                  value={formData.full_name}
                  onChange={(e) => {
                    setFormData({ ...formData, full_name: e.target.value });
                    if (errors.full_name) setErrors({ ...errors, full_name: '' });
                  }}
                  placeholder="ישראל ישראלי"
                  className={errors.full_name ? 'border-destructive' : ''}
                />
                {errors.full_name && (
                  <p className="text-xs text-destructive">{errors.full_name}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">טלפון *</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData({ ...formData, phone: e.target.value });
                    if (errors.phone) setErrors({ ...errors, phone: '' });
                  }}
                  placeholder="050-1234567"
                  dir="ltr"
                  className={cn("text-left", errors.phone && 'border-destructive')}
                />
                {errors.phone && (
                  <p className="text-xs text-destructive">{errors.phone}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="social" className="flex items-center gap-2">
                  <Link2 className="h-4 w-4" />
                  חשבון חברתי (LinkedIn / Instagram) *
                </Label>
                <Input
                  id="social"
                  value={formData.social_account}
                  onChange={(e) => {
                    setFormData({ ...formData, social_account: e.target.value });
                    if (errors.social_account) setErrors({ ...errors, social_account: '' });
                  }}
                  placeholder="linkedin.com/in/username או @instagram_handle"
                  dir="ltr"
                  className={cn("text-left", errors.social_account && 'border-destructive')}
                />
                {errors.social_account && (
                  <p className="text-xs text-destructive">{errors.social_account}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  הכנס קישור או שם משתמש
                </p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-2">
                <Label>עיר מגורים *</Label>
                <Popover open={cityOpen} onOpenChange={setCityOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={cityOpen}
                      className={cn(
                        "w-full justify-between",
                        errors.city && 'border-destructive'
                      )}
                    >
                      {formData.city || "בחר עיר..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0 bg-popover" align="start">
                    <Command>
                      <CommandInput placeholder="חפש עיר..." />
                      <CommandList>
                        <CommandEmpty>לא נמצאה עיר</CommandEmpty>
                        <CommandGroup>
                          {cities.map((city) => (
                            <CommandItem
                              key={city}
                              value={city}
                              onSelect={() => {
                                setFormData({ ...formData, city });
                                if (errors.city) setErrors({ ...errors, city: '' });
                                setCityOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.city === city ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {city}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {errors.city && (
                  <p className="text-xs text-destructive">{errors.city}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>תחום עיסוק *</Label>
                <Select
                  value={formData.occupation}
                  onValueChange={(value) => {
                    setFormData({ ...formData, occupation: value as OccupationField });
                    if (errors.occupation) setErrors({ ...errors, occupation: '' });
                  }}
                >
                  <SelectTrigger className={errors.occupation ? 'border-destructive' : ''}>
                    <SelectValue placeholder="בחר תחום" />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(occupationLabels) as OccupationField[]).map((key) => (
                      <SelectItem key={key} value={key}>
                        {occupationLabels[key]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.occupation && (
                  <p className="text-xs text-destructive">{errors.occupation}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">תפקיד</Label>
                <Input
                  id="role"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  placeholder="לדוגמה: מנכ״ל, מעצבת, יועץ אסטרטגי..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lookingFor">מה את/ה מחפש/ת?</Label>
                <Textarea
                  id="lookingFor"
                  value={formData.looking_for}
                  onChange={(e) => setFormData({ ...formData, looking_for: e.target.value })}
                  placeholder="מה את/ה מחפש/ת מהאירוע ומהקהילה?

דוגמאות:
• להכיר אנשים חדשים מהתחום שלי
• למצוא שותפים לפרויקט או יוזמה
• לקבל ייעוץ, מנטורינג או השראה
• ללמוד על נושאים חדשים"
                  rows={4}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
                <div className="flex items-start gap-3">
                  <Gift className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">מה אתה יכול להציע?</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      השדה הזה יוצג לחברי הקהילה ויעזור להם להבין למה כדאי לפנות אליך
                    </p>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="canOffer">מה אני יכול ללמד / להציע לאחרים</Label>
                <Textarea
                  id="canOffer"
                  value={formData.can_offer}
                  onChange={(e) => setFormData({ ...formData, can_offer: e.target.value })}
                  placeholder="תאר בקצרה מה אתה יכול לתרום לאחרים...

דוגמאות:
• ייעוץ בנושא גיוס כספים
• סדנאות אמנות לילדים
• הכרויות בעולם ההייטק"
                  rows={5}
                  className="resize-none"
                />
              </div>

              {customFields.length > 0 && (
                <div className="pt-2 border-t space-y-3">
                  <p className="text-sm font-medium">שדות נוספים</p>
                  <DynamicFieldsForm
                    fields={customFields}
                    values={customValues}
                    errors={customErrors}
                    onChange={(id, val) => {
                      setCustomValues((prev) => ({ ...prev, [id]: val }));
                      if (customErrors[id]) setCustomErrors((p) => ({ ...p, [id]: '' }));
                    }}
                  />
                </div>
              )}
            </div>
          )}


          <div className="flex gap-3 pt-4">
            {step > 1 && (
              <Button
                variant="outline"
                onClick={() => setStep(step - 1)}
                className="flex-1"
              >
                חזרה
              </Button>
            )}
            <Button
              onClick={handleNext}
              disabled={updateProfile.isPending}
              className="flex-1 gradient-primary text-primary-foreground"
            >
              {updateProfile.isPending ? 'שומר...' : step === 3 ? 'סיום' : 'המשך'}
              <ArrowLeft className="mr-2 h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
