import { describe, it, expect } from "vitest";
import { normalizeWhatsAppPhone, toWhatsAppUrl, isValidWhatsAppPhone } from "./whatsapp";

describe("normalizeWhatsAppPhone", () => {
  it("normalizes local IL format", () => {
    expect(normalizeWhatsAppPhone("0525743488")).toBe("972525743488");
  });
  it("normalizes +972 international format", () => {
    expect(normalizeWhatsAppPhone("+972-52-574-3488")).toBe("972525743488");
  });
  it("normalizes 972 with spaces", () => {
    expect(normalizeWhatsAppPhone("972 52 574 3488")).toBe("972525743488");
  });
  it("normalizes 00 prefix", () => {
    expect(normalizeWhatsAppPhone("00972525743488")).toBe("972525743488");
  });
  it("returns null for empty/invalid", () => {
    expect(normalizeWhatsAppPhone("")).toBeNull();
    expect(normalizeWhatsAppPhone(null)).toBeNull();
    expect(normalizeWhatsAppPhone("abc")).toBeNull();
    expect(normalizeWhatsAppPhone("12")).toBeNull();
  });
});

describe("toWhatsAppUrl", () => {
  it("builds a wa.me url without text", () => {
    expect(toWhatsAppUrl("0525743488")).toBe("https://wa.me/972525743488");
  });
  it("encodes hebrew prefill text exactly once", () => {
    const url = toWhatsAppUrl("0525743488", "היי שירה, מצאנו קשר");
    expect(url).toMatch(/^https:\/\/wa\.me\/972525743488\?text=/);
    // decoded roundtrip must match original (no double-encoding, no replacement char)
    const encoded = url!.split("?text=")[1];
    expect(decodeURIComponent(encoded)).toBe("היי שירה, מצאנו קשר");
    expect(encoded).not.toContain("%EF%BF%BD"); // U+FFFD replacement char
  });
  it("returns null for invalid phone", () => {
    expect(toWhatsAppUrl("")).toBeNull();
  });
});

describe("isValidWhatsAppPhone", () => {
  it("true for valid, false for junk", () => {
    expect(isValidWhatsAppPhone("0525743488")).toBe(true);
    expect(isValidWhatsAppPhone("nope")).toBe(false);
  });
});
