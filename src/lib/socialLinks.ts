import {
  ExternalLink,
  Facebook,
  Github,
  Instagram,
  Linkedin,
  Music2,
  Twitter,
  Youtube,
  type LucideIcon,
} from "lucide-react";

export interface ResolvedSocialLink {
  href: string;
  platform: string;
  handle: string;
  Icon: LucideIcon;
}

const UNSAFE_PROTOCOLS = new Set(["javascript:", "data:", "vbscript:", "file:"]);

function withHttps(raw: string) {
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

function resolveSocialHref(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;

  if (value.startsWith("@")) {
    return `https://instagram.com/${encodeURIComponent(value.slice(1))}`;
  }

  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(value)) {
    return withHttps(value);
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  if (/^[\w.-]+$/i.test(value)) {
    return `https://instagram.com/${encodeURIComponent(value.replace(/^@/, ""))}`;
  }

  return null;
}

function getPlatform(host: string): { platform: string; Icon: LucideIcon } {
  if (host.includes("instagram")) return { platform: "Instagram", Icon: Instagram };
  if (host.includes("linkedin")) return { platform: "LinkedIn", Icon: Linkedin };
  if (host.includes("facebook") || host === "fb.com") return { platform: "Facebook", Icon: Facebook };
  if (host === "x.com" || host.includes("twitter")) return { platform: "X", Icon: Twitter };
  if (host.includes("tiktok")) return { platform: "TikTok", Icon: Music2 };
  if (host.includes("youtube") || host === "youtu.be") return { platform: "YouTube", Icon: Youtube };
  if (host.includes("github")) return { platform: "GitHub", Icon: Github };
  return { platform: host || "קישור", Icon: ExternalLink };
}

export function resolveSocialLink(raw?: string | null): ResolvedSocialLink | null {
  const href = resolveSocialHref(raw ?? "");
  if (!href) return null;

  let parsed: URL;
  try {
    parsed = new URL(href);
  } catch {
    return null;
  }

  if (UNSAFE_PROTOCOLS.has(parsed.protocol)) return null;
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  const { platform, Icon } = getPlatform(host);
  const pathParts = parsed.pathname.split("/").filter(Boolean);
  let handle = pathParts[pathParts.length - 1] ?? "";

  if (!handle && raw?.trim().startsWith("@")) {
    handle = raw.trim().slice(1);
  }

  try {
    handle = decodeURIComponent(handle);
  } catch {
    // Keep the raw segment if decoding fails.
  }

  if (handle.length > 24) handle = `${handle.slice(0, 24)}…`;

  return {
    href: parsed.toString(),
    platform,
    handle,
    Icon,
  };
}