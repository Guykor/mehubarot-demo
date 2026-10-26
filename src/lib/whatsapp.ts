// Utilities for building WhatsApp deep-links (wa.me).
// Default country code is Israel (+972). Leading 0 is stripped, non-digits removed.

const DEFAULT_COUNTRY_CODE = "972";

/**
 * Normalize a phone string to a wa.me-compatible digits-only E.164 form (no leading +).
 * Returns null when the input can't be turned into a plausible mobile number.
 */
export function normalizeWhatsAppPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (!trimmed) return null;

  // Keep only digits and a leading +
  const hasPlus = trimmed.startsWith("+");
  let digits = trimmed.replace(/[^\d]/g, "");
  if (!digits) return null;

  if (hasPlus) {
    // Already international
    // ok
  } else if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0")) {
    // Local Israeli format: drop leading 0 and prepend country code
    digits = DEFAULT_COUNTRY_CODE + digits.slice(1);
  } else if (!digits.startsWith(DEFAULT_COUNTRY_CODE)) {
    // Bare number without country code — assume default
    digits = DEFAULT_COUNTRY_CODE + digits;
  }

  // wa.me expects 8-15 digits
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

export function isValidWhatsAppPhone(phone?: string | null): boolean {
  return normalizeWhatsAppPhone(phone) !== null;
}

export function toWhatsAppUrl(phone?: string | null, prefillText?: string): string | null {
  const digits = normalizeWhatsAppPhone(phone);
  if (!digits) return null;
  const base = `https://wa.me/${digits}`;
  if (prefillText && prefillText.trim()) {
    return `${base}?text=${encodeURIComponent(prefillText.trim())}`;
  }
  return base;
}
