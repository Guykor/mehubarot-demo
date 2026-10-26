import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toWhatsAppUrl } from "@/lib/whatsapp";
import { useCommunity } from "@/contexts/CommunityContext";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface WhatsAppButtonProps {
  phone?: string | null;
  /** Recipient's full name — used to build the default prefill greeting */
  recipientName?: string | null;
  /** Overrides the default greeting */
  prefillText?: string;
  variant?: "icon" | "full";
  size?: "sm" | "md";
  className?: string;
}

const WHATSAPP_GREEN = "#25D366";

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="currentColor"
    >
      <path d="M16.02 3.2c-7.05 0-12.79 5.72-12.79 12.76 0 2.25.59 4.45 1.71 6.39L3.1 29.04l6.86-1.8a12.74 12.74 0 0 0 6.06 1.54h.01c7.05 0 12.79-5.72 12.79-12.76S23.08 3.2 16.02 3.2Zm0 23.42h-.01c-1.9 0-3.77-.51-5.4-1.47l-.39-.23-4.07 1.07 1.08-3.96-.26-.41a10.57 10.57 0 0 1-1.62-5.66c0-5.86 4.79-10.63 10.68-10.63 2.85 0 5.53 1.11 7.54 3.12a10.55 10.55 0 0 1 3.13 7.51c0 5.86-4.79 10.66-10.68 10.66Zm5.86-7.98c-.32-.16-1.9-.94-2.19-1.05-.29-.11-.51-.16-.72.16-.21.32-.83 1.05-1.01 1.26-.19.21-.37.24-.69.08-.32-.16-1.36-.5-2.59-1.6-.96-.85-1.61-1.91-1.8-2.23-.19-.32-.02-.5.14-.66.15-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.36-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.1-1.12 2.68 0 1.58 1.15 3.1 1.31 3.32.16.21 2.27 3.46 5.49 4.85.77.33 1.37.53 1.84.68.77.24 1.47.21 2.02.13.62-.09 1.9-.78 2.17-1.53.27-.75.27-1.39.19-1.53-.08-.13-.29-.21-.61-.37Z" />
    </svg>
  );
}

function buildDefaultPrefill(recipientName?: string | null, communityName?: string | null) {
  const firstName = (recipientName || "").trim().split(/\s+/)[0] || "";
  const greeting = firstName ? `היי ${firstName}` : "היי";
  if (communityName) {
    return `${greeting}, מצאנו קשר דרך ${communityName} בחיבורימות`;
  }
  return `${greeting}, מצאנו קשר בחיבורימות`;
}

export function WhatsAppButton({
  phone,
  recipientName,
  prefillText,
  variant = "icon",
  size = "sm",
  className,
}: WhatsAppButtonProps) {
  const [copied, setCopied] = useState(false);
  const { community } = useCommunity();
  const text = prefillText ?? buildDefaultPrefill(recipientName, community?.name ?? null);
  const url = toWhatsAppUrl(phone, text);
  if (!url) return null;

  const ariaLabel = "פתיחת צ׳אט בוואטסאפ";

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
  };

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("קישור הוואטסאפ הועתק");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("שגיאה בהעתקת הקישור");
    }
  };

  if (variant === "icon") {
    const dim = size === "sm" ? "h-7 w-7" : "h-9 w-9";
    const iconSize = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
    return (
      <span className={cn("inline-flex items-center gap-1", className)}>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ariaLabel}
          onClick={handleClick}
          title={ariaLabel}
          className={cn(
            "inline-flex items-center justify-center rounded-full text-primary-foreground shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            dim,
          )}
          style={{ backgroundColor: WHATSAPP_GREEN }}
        >
          <WhatsAppGlyph className={iconSize} />
        </a>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={size === "sm" ? "h-5 w-5" : "h-6 w-6"}
          onClick={handleCopy}
          aria-label="העתקת קישור וואטסאפ"
          title="העתקת קישור וואטסאפ"
        >
          {copied ? <Check className={iconSize} /> : <Copy className={iconSize} />}
        </Button>
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <Button
        asChild
        size={size === "sm" ? "sm" : "default"}
        className="text-primary-foreground border-0 hover:opacity-90"
        style={{ backgroundColor: WHATSAPP_GREEN }}
        aria-label={ariaLabel}
      >
        <a href={url} target="_blank" rel="noopener noreferrer" onClick={handleClick}>
          <WhatsAppGlyph className="h-4 w-4 ml-2" />
          שלח הודעה בוואטסאפ
        </a>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={handleCopy}
        aria-label="העתקת קישור וואטסאפ"
        title="העתקת קישור וואטסאפ"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </Button>
    </span>
  );
}
