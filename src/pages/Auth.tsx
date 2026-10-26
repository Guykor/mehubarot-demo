import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Mail, Lock, User, Users, ArrowLeft, Info, Calendar, Clock, KeyRound } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "react-router-dom";
import { signUpSchema, signInSchema } from "@/lib/validation";
import { aboutContent } from "./About";
import { useActiveCohort, useCohorts } from "@/hooks/useCohorts";
import { format } from "date-fns";
import { he } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useCommunity } from "@/contexts/CommunityContext";
import { useCommunityAssets } from "@/hooks/useCommunityAssets";

export default function Auth() {
  const [showIntro, setShowIntro] = useState(true);
  const [isLogin, setIsLogin] = useState(true);
  const [isPasswordReset, setIsPasswordReset] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  // Community-specific branding for the intro / welcome screen
  const { community, slug } = useCommunity();
  const { logo_url: communityLogoUrl, welcome_hero_url: communityHeroUrl } = useCommunityAssets(slug);

  // Check if registration is open (active cohort exists)
  const { data: activeCohort, isLoading: activeCohortLoading } = useActiveCohort();
  const { data: allCohorts = [] } = useCohorts();

  // Check for password recovery token in URL (hash/query)
  useEffect(() => {
    const handleRecoveryToken = () => {
      const hash = window.location.hash ?? "";
      const search = window.location.search ?? "";

      // Recovery links can arrive as:
      // - .../auth#access_token=...&type=recovery
      // - .../auth?code=...&type=recovery (PKCE)
      // - .../auth?token_hash=...&type=recovery
      const isRecovery =
        hash.includes("type=recovery") ||
        search.includes("type=recovery") ||
        hash.includes("access_token=") ||
        search.includes("code=") ||
        search.includes("token_hash=") ||
        search.includes("recovery=1");

      if (isRecovery) {
        setShowIntro(false);
        setIsPasswordReset(true);
      }
    };

    handleRecoveryToken();

    // Also listen for auth state changes (recovery session)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setShowIntro(false);
        setIsPasswordReset(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      toast({
        title: "שגיאה",
        description: "הסיסמאות אינן תואמות",
        variant: "destructive"
      });
      return;
    }
    
    if (password.length < 6) {
      toast({
        title: "שגיאה",
        description: "הסיסמה חייבת להכיל לפחות 6 תווים",
        variant: "destructive"
      });
      return;
    }
    
    setLoading(true);
    
    try {
      const { error } = await supabase.auth.updateUser({ password });
      
      if (error) {
        toast({
          title: "שגיאה",
          description: error.message,
          variant: "destructive"
        });
      } else {
        // Sign out the user so they must log in with new password
        await supabase.auth.signOut();
        
        toast({
          title: "הסיסמה עודכנה בהצלחה",
          description: "כעת תוכל להתחבר עם הסיסמה החדשה"
        });
        
        setIsPasswordReset(false);
        setIsLogin(true);
        setPassword("");
        setConfirmPassword("");
        
        // Clear the hash/query from URL and stay on auth page
        window.history.replaceState(null, "", window.location.pathname);
      }
    } catch (err) {
      toast({
        title: "שגיאה",
        description: "משהו השתבש, נסה שוב",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth`,
      });
      toast({
        title: "נשלח בהצלחה",
        description: "אם האימייל קיים במערכת, נשלח אליך קישור לאיפוס סיסמה",
      });
      setIsForgotPassword(false);
      setEmail("");
    } catch {
      toast({ title: "שגיאה", description: "משהו השתבש, נסה שוב", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const validationResult = signInSchema.safeParse({ email, password });
        if (!validationResult.success) {
          const firstError = validationResult.error.errors[0];
          toast({
            title: "שגיאה",
            description: firstError?.message || "נתונים לא תקינים",
            variant: "destructive"
          });
          setLoading(false);
          return;
        }

        const { error } = await signIn(email, password);
        if (error) {
          toast({
            title: "שגיאה בהתחברות",
            description: error.message === "Invalid login credentials" 
              ? "אימייל או סיסמה שגויים" 
              : error.message,
            variant: "destructive"
          });
        } else {
          navigate("/");
        }
      } else {
        const validationResult = signUpSchema.safeParse({ email, password, fullName, acceptedTerms });
        if (!validationResult.success) {
          const firstError = validationResult.error.errors[0];
          toast({
            title: "שגיאה",
            description: firstError?.message || "נתונים לא תקינים",
            variant: "destructive"
          });
          setLoading(false);
          return;
        }

        const { error } = await signUp(email, password, fullName.trim());
        if (error) {
          // Check if it's the registration closed error
          if (error.message?.includes("REGISTRATION_CLOSED")) {
            toast({
              title: "ההרשמה סגורה",
              description: "אין מחזור פעיל כרגע. נסה שוב בתקופת הרשמה פעילה.",
              variant: "destructive"
            });
          } else {
            toast({
              title: "שגיאה בהרשמה",
              description: error.message === "User already registered" 
                ? "משתמש כבר קיים במערכת" 
                : error.message,
              variant: "destructive"
            });
          }
        } else {
          // Record terms acceptance timestamp on the profile
          try {
            const { data: sess } = await supabase.auth.getUser();
            if (sess.user) {
              await supabase
                .from("profiles")
                .update({ terms_accepted_at: new Date().toISOString() })
                .eq("user_id", sess.user.id);
            }
          } catch (e) {
            console.warn("Could not record terms acceptance:", e);
          }
          toast({
            title: "נרשמת בהצלחה!",
            description: "ברוך הבא למחוברות"
          });
          navigate("/onboarding");
        }
      }
    } catch (err) {
      toast({
        title: "שגיאה",
        description: "משהו השתבש, נסה שוב",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Intro screen — uses community-specific welcome content when configured,
  // falling back to the generic aboutContent if a field is empty.
  if (showIntro) {
    const title = community?.welcome_title || community?.name || aboutContent.title;
    const subtitle = community?.welcome_subtitle || community?.description || null;
    const bodyText = community?.welcome_body?.trim();
    const paragraphs = bodyText
      ? bodyText.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
      : aboutContent.paragraphs;
    const ctaLabel = community?.welcome_cta_label || "המשך";
    const ctaUrl = community?.welcome_cta_url || null;

    return (
      <div className="min-h-screen flex items-center justify-center p-4 gradient-mesh relative overflow-hidden">
        <div className="absolute top-1/4 -right-20 w-80 h-80 rounded-full bg-gradient-to-br from-primary/30 to-accent/20 blur-3xl animate-float" />
        <div className="absolute bottom-1/4 -left-20 w-80 h-80 rounded-full bg-gradient-to-br from-sage/20 to-primary/20 blur-3xl animate-float" style={{ animationDelay: "-3s" }} />

        <Card className="w-full max-w-lg glass shadow-elevated animate-fade-in relative z-10 overflow-hidden">
          {communityHeroUrl && (
            <div className="relative h-40 w-full overflow-hidden">
              <img
                src={communityHeroUrl}
                alt={title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
            </div>
          )}
          <CardContent className="pt-8 pb-6 px-6">
            <div className="flex justify-center mb-6">
              {communityLogoUrl ? (
                <img
                  src={communityLogoUrl}
                  alt={title}
                  className="h-20 w-20 rounded-3xl object-cover shadow-glow-primary"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl gradient-primary shadow-glow-primary animate-pulse-glow">
                  <Users className="h-10 w-10 text-primary-foreground" />
                </div>
              )}
            </div>

            <h1 className="text-3xl font-bold text-gradient text-center mb-2">
              {title}
            </h1>
            {subtitle && (
              <p className="text-center text-muted-foreground mb-6">{subtitle}</p>
            )}

            <div className="space-y-4 text-center mt-4">
              {paragraphs.map((paragraph, index) => (
                <p key={index} className="text-muted-foreground leading-relaxed whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="mt-8 flex flex-col items-center gap-3">
              <Button
                onClick={() => setShowIntro(false)}
                className="h-12 px-8 gradient-primary shadow-glow-primary hover:shadow-glow text-base gap-2"
              >
                <ArrowLeft className="h-5 w-5" />
                {ctaLabel}
              </Button>
              {ctaUrl && (
                <a
                  href={ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline"
                >
                  מידע נוסף ←
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Find next upcoming cohort for display when registration is closed
  const nextCohort = allCohorts
    .filter(c => new Date(c.start_date) > new Date())
    .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())[0];

  const isRegistrationOpen = !!activeCohort;

  // Show registration closed message for signup when no active cohort
  const showRegistrationClosed = !isLogin && !activeCohortLoading && !isRegistrationOpen;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 gradient-mesh relative overflow-hidden">
      <div className="absolute top-1/4 -right-20 w-80 h-80 rounded-full bg-gradient-to-br from-primary/30 to-accent/20 blur-3xl animate-float" />
      <div className="absolute bottom-1/4 -left-20 w-80 h-80 rounded-full bg-gradient-to-br from-sage/20 to-primary/20 blur-3xl animate-float" style={{ animationDelay: "-3s" }} />
      
      {isForgotPassword ? (
        <Card className="w-full max-w-md glass shadow-elevated animate-fade-in relative z-10">
          <CardHeader className="text-center pb-2">
            <div className="flex justify-center mb-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl gradient-primary shadow-glow-primary animate-pulse-glow">
                <Mail className="h-10 w-10 text-primary-foreground" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold text-gradient">שכחתי סיסמה</CardTitle>
            <CardDescription className="text-base mt-2">
              הזן את כתובת האימייל שלך ונשלח לך קישור לאיפוס
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleForgotPassword} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="resetEmail" className="text-sm font-semibold">אימייל</Label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="resetEmail"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                    className="pr-11 h-12 rounded-xl border-2 focus:border-primary transition-colors"
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full h-12 gradient-primary shadow-glow-primary hover:shadow-glow text-base"
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                    טוען...
                  </div>
                ) : "שלח קישור לאיפוס"}
              </Button>
            </form>
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => { setIsForgotPassword(false); setEmail(""); }}
                className="text-sm font-medium text-primary hover:text-accent transition-colors"
              >
                חזרה להתחברות
              </button>
            </div>
          </CardContent>
        </Card>
      ) : isPasswordReset ? (
        <Card className="w-full max-w-md glass shadow-elevated animate-fade-in relative z-10">
          <CardHeader className="text-center pb-2">
            <div className="flex justify-center mb-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl gradient-primary shadow-glow-primary animate-pulse-glow">
                <KeyRound className="h-10 w-10 text-primary-foreground" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold text-gradient">איפוס סיסמה</CardTitle>
            <CardDescription className="text-base mt-2">
              הזן סיסמה חדשה
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handlePasswordReset} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="newPassword" className="text-sm font-semibold">סיסמה חדשה</Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="newPassword"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="pr-11 h-12 rounded-xl border-2 focus:border-primary transition-colors"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-sm font-semibold">אימות סיסמה</Label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={6}
                    className="pr-11 h-12 rounded-xl border-2 focus:border-primary transition-colors"
                  />
                </div>
              </div>
              <Button 
                type="submit" 
                className="w-full h-12 gradient-primary shadow-glow-primary hover:shadow-glow text-base" 
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                    טוען...
                  </div>
                ) : "עדכן סיסמה"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : showRegistrationClosed ? (
        <Card className="w-full max-w-md glass shadow-elevated animate-fade-in relative z-10">
          <CardContent className="pt-8 pb-6 px-6 text-center">
            <div className="flex justify-center mb-6">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-muted">
                <Clock className="h-10 w-10 text-muted-foreground" />
              </div>
            </div>
            
            <h2 className="text-2xl font-bold text-gradient mb-4">ההרשמה סגורה כרגע</h2>
            <p className="text-muted-foreground mb-6">
              אנא נסה שוב בתקופת הרשמה פעילה או פנה למנהל המערכת.
            </p>
            
            {nextCohort && (
              <div className="p-4 rounded-lg bg-primary/10 border border-primary/20 mb-6">
                <div className="flex items-center justify-center gap-2 text-primary font-medium mb-2">
                  <Calendar className="h-4 w-4" />
                  ההרשמה הבאה
                </div>
                <p className="text-sm text-muted-foreground">
                  {nextCohort.name} - {format(new Date(nextCohort.start_date), "d בMMMM yyyy", { locale: he })}
                </p>
              </div>
            )}
            
            <div className="space-y-3">
              <Button 
                variant="outline"
                onClick={() => setIsLogin(true)}
                className="w-full"
              >
                יש לי חשבון - התחברות
              </Button>
              <button
                type="button"
                onClick={() => setShowIntro(true)}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 mx-auto"
              >
                <Info className="h-3 w-3" />
                אודות
              </button>
            </div>
          </CardContent>
        </Card>
      ) : (
      <Card className="w-full max-w-md glass shadow-elevated animate-fade-in relative z-10">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-6">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl gradient-primary shadow-glow-primary animate-pulse-glow">
              <Sparkles className="h-10 w-10 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold text-gradient">מחוברות</CardTitle>
          <CardDescription className="text-base mt-2">
            {isLogin ? "התחבר לחשבון שלך" : "צור חשבון חדש"}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-sm font-semibold">שם מלא</Label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="ישראל ישראלי"
                    required={!isLogin}
                    className="pr-11 h-12 rounded-xl border-2 focus:border-primary transition-colors"
                  />
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold">אימייל</Label>
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  className="pr-11 h-12 rounded-xl border-2 focus:border-primary transition-colors"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-semibold">סיסמה</Label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="pr-11 h-12 rounded-xl border-2 focus:border-primary transition-colors"
                />
              </div>
            </div>
            {!isLogin && (
              <div className="flex items-start gap-2 pt-1">
                <Checkbox
                  id="acceptedTerms"
                  checked={acceptedTerms}
                  onCheckedChange={(v) => setAcceptedTerms(v === true)}
                  className="mt-1"
                />
                <Label htmlFor="acceptedTerms" className="text-xs font-normal leading-relaxed cursor-pointer">
                  אני מסכים/ה ל
                  <Link to="/terms" target="_blank" className="text-primary underline mx-1">תנאי השימוש</Link>
                  ול
                  <Link to="/privacy" target="_blank" className="text-primary underline mx-1">מדיניות הפרטיות</Link>
                  ומבין/ה שפרטי הפרופיל שלי עשויים להיות גלויים למשתתפים אחרים לאחר אישור חיבור.
                </Label>
              </div>
            )}
            <Button 
              type="submit" 
              className="w-full h-12 gradient-primary shadow-glow-primary hover:shadow-glow text-base" 
              disabled={loading || (!isLogin && !acceptedTerms)}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  טוען...
                </div>
              ) : isLogin ? "התחבר" : "הרשמה"}
            </Button>
          </form>
          <div className="mt-6 text-center space-y-3">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm font-medium text-primary hover:text-accent transition-colors"
            >
              {isLogin ? "אין לך חשבון? הירשם" : "יש לך חשבון? התחבר"}
            </button>
            {isLogin && (
              <div>
                <button
                  type="button"
                  onClick={() => { setIsForgotPassword(true); setPassword(""); }}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  שכחתי סיסמה
                </button>
              </div>
            )}
            <div>
              <button
                type="button"
                onClick={() => setShowIntro(true)}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 mx-auto"
              >
                <Info className="h-3 w-3" />
                אודות
              </button>
            </div>
            <div className="pt-2 text-xs text-muted-foreground flex gap-3 justify-center">
              <Link to="/terms" className="hover:text-foreground transition-colors">תנאי שימוש</Link>
              <span>•</span>
              <Link to="/privacy" className="hover:text-foreground transition-colors">מדיניות פרטיות</Link>
            </div>
          </div>
        </CardContent>
      </Card>
      )}
    </div>
  );
}
