import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Gift, Search, Building2, Mail, Phone, Link2, UserX, Copy, Check, LockKeyhole } from "lucide-react";
import { occupationLabels, OccupationField } from "@/types";
import { useState } from "react";
import { toast } from "sonner";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { resolveSocialLink } from "@/lib/socialLinks";

function SocialAccountLink({ url, size = "md" }: { url: string; size?: "sm" | "md" }) {
  const [copied, setCopied] = useState(false);
  const socialLink = resolveSocialLink(url);
  if (!socialLink) return null;

  const { href, platform, handle, Icon } = socialLink;

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      toast.success("הקישור הועתק");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("שגיאה בהעתקה");
    }
  };

  const handleOpen = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
  };

  const iconSize = size === "sm" ? "h-3 w-3" : "h-4 w-4";
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  return (
    <div className={`flex items-center gap-2 ${textSize}`}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleOpen}
        aria-label={`${platform}${handle ? ` — ${handle}` : ""}`}
        className="text-primary hover:opacity-80 truncate inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
        dir="ltr"
        title={href}
      >
        <Icon className={iconSize} />
        {handle && <span className="truncate">{handle}</span>}
      </a>
      <Button
        variant="ghost"
        size="icon"
        className={size === "sm" ? "h-5 w-5" : "h-6 w-6"}
        onClick={handleCopy}
        aria-label="העתקת קישור"
      >
        {copied ? (
          <Check className={`${iconSize} text-emerald-500`} />
        ) : (
          <Copy className={`${iconSize} text-muted-foreground`} />
        )}
      </Button>
    </div>
  );
}
type ConnectionStatus = "connected" | "not_connected" | "self" | undefined;

interface ProfileCardProps {
  profile: {
    id?: string;
    full_name: string;
    avatar_url?: string | null;
    occupation?: string | null;
    organization?: string | null;
    role?: string | null;
    city?: string | null;
    email?: string | null;
    phone?: string | null;
    social_account?: string | null;
    can_offer?: string | null;
    looking_for?: string | null;
  };
  variant?: "dialog" | "card" | "compact";
  showContactInfo?: boolean;
  className?: string;
  actionButton?: React.ReactNode;
  connectionStatus?: ConnectionStatus;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function ConnectionStatusBadge({ status }: { status: ConnectionStatus }) {
  if (!status || status === "self") return null;

  if (status === "connected") {
    return (
      <Badge variant="outline" className="text-xs border-emerald-500/50 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
        <Link2 className="h-3 w-3 ml-1" />
        מחוברים
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="text-xs border-muted-foreground/30 text-muted-foreground bg-muted/50">
      <UserX className="h-3 w-3 ml-1" />
      לא מחוברים
    </Badge>
  );
}

export function ProfileCard({ 
  profile, 
  variant = "dialog", 
  showContactInfo = true,
  className = "",
  actionButton,
  connectionStatus
}: ProfileCardProps) {
  const initials = getInitials(profile.full_name);

  if (variant === "compact") {
    return (
      <div className={`p-4 rounded-lg bg-background/50 border border-border/50 ${className}`}>
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="h-12 w-12">
            <AvatarImage src={profile.avatar_url || undefined} alt={profile.full_name} />
            <AvatarFallback className="bg-primary/20 text-primary text-sm font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-semibold">{profile.full_name}</h4>
              <ConnectionStatusBadge status={connectionStatus} />
            </div>
            {profile.role && (
              <div className="text-sm text-muted-foreground">
                {profile.role}
              </div>
            )}
            {profile.organization && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <Building2 className="h-3 w-3" />
                <span>{profile.organization}</span>
              </div>
            )}
            {profile.occupation && (
              <Badge variant="secondary" className="text-xs mt-1">
                {occupationLabels[profile.occupation as OccupationField] || profile.occupation}
              </Badge>
            )}
          </div>
        </div>
        <div className="space-y-2 text-sm">
          {profile.city && (
            <div className="flex items-center gap-2">
              <MapPin className="h-3 w-3 text-muted-foreground" />
              <span>{profile.city}</span>
            </div>
          )}
          {!showContactInfo && connectionStatus !== "self" && (
            <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-muted/40 p-3 text-xs text-muted-foreground">
              <LockKeyhole className="h-4 w-4 shrink-0" />
              <span>פרטי הקשר נפתחים לאחר אישור חיבור</span>
            </div>
          )}
          {showContactInfo && (
            <>
              {profile.email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-3 w-3 text-muted-foreground" />
                  <a href={`mailto:${profile.email}`} className="text-primary hover:underline text-xs" dir="ltr">
                    {profile.email}
                  </a>
                </div>
              )}
              {profile.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-3 w-3 text-muted-foreground" />
                  <a href={`tel:${profile.phone}`} className="text-primary hover:underline text-xs" dir="ltr">
                    {profile.phone}
                  </a>
                  <WhatsAppButton
                    phone={profile.phone}
                    recipientName={profile.full_name}
                    variant="icon"
                    size="sm"
                  />
                </div>
              )}
              {profile.social_account && (
                <SocialAccountLink url={profile.social_account} size="sm" />
              )}
            </>
          )}
          {profile.can_offer && (
            <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20 mt-2">
              <div className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-1">
                <Gift className="h-3 w-3" />
                יכול להציע
              </div>
              <p className="text-xs break-words whitespace-pre-wrap">{profile.can_offer}</p>
            </div>
          )}
          {profile.looking_for && (
            <div className="p-2 rounded bg-primary/10 border border-primary/20 mt-2">
              <div className="flex items-center gap-1 text-xs font-medium text-primary mb-1">
                <Search className="h-3 w-3" />
                מחפש
              </div>
              <p className="text-xs break-words whitespace-pre-wrap">{profile.looking_for}</p>
            </div>
          )}
          {actionButton && (
            <div className="mt-3">
              {actionButton}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Dialog and Card variants share similar layout
  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center gap-4">
        <Avatar className={variant === "dialog" ? "h-16 w-16" : "h-14 w-14"}>
          <AvatarImage src={profile.avatar_url || undefined} alt={profile.full_name} />
          <AvatarFallback className="bg-primary/20 text-primary text-xl font-bold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className={variant === "dialog" ? "text-xl font-semibold" : "text-lg font-semibold"}>
              {profile.full_name}
            </h3>
            <ConnectionStatusBadge status={connectionStatus} />
          </div>
          {profile.role && (
            <div className="text-sm text-muted-foreground">
              {profile.role}
            </div>
          )}
          {profile.organization && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-0.5">
              <Building2 className="h-3.5 w-3.5" />
              <span>{profile.organization}</span>
            </div>
          )}
          {profile.occupation && (
            <Badge variant="secondary" className="mt-1.5">
              {occupationLabels[profile.occupation as OccupationField] || profile.occupation}
            </Badge>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {profile.city && (
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">עיר:</span>
            <span>{profile.city}</span>
          </div>
        )}

        {!showContactInfo && connectionStatus !== "self" && (
          <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-muted/40 p-3 text-sm text-muted-foreground">
            <LockKeyhole className="h-4 w-4 shrink-0" />
            <span>פרטי הקשר נפתחים לאחר אישור חיבור</span>
          </div>
        )}
        {showContactInfo && (
          <>
            {profile.email && (
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">אימייל:</span>
                <a href={`mailto:${profile.email}`} className="text-primary hover:underline" dir="ltr">
                  {profile.email}
                </a>
              </div>
            )}
            {profile.phone && (
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">טלפון:</span>
                <a href={`tel:${profile.phone}`} className="text-primary hover:underline" dir="ltr">
                  {profile.phone}
                </a>
                <WhatsAppButton
                  phone={profile.phone}
                  recipientName={profile.full_name}
                  variant="icon"
                  size="md"
                />
              </div>
            )}
            {profile.social_account && (
              <SocialAccountLink url={profile.social_account} size="md" />
            )}
          </>
        )}

        {profile.can_offer && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400 mb-1">
              <Gift className="h-4 w-4" />
              יכול להציע
            </div>
            <p className="text-sm break-words whitespace-pre-wrap">{profile.can_offer}</p>
          </div>
        )}

        {profile.looking_for && (
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
            <div className="flex items-center gap-2 text-sm font-medium text-primary mb-1">
              <Search className="h-4 w-4" />
              מחפש
            </div>
            <p className="text-sm break-words whitespace-pre-wrap">{profile.looking_for}</p>
          </div>
        )}

        {actionButton && (
          <div className="pt-2">
            {actionButton}
          </div>
        )}
      </div>
    </div>
  );
}
