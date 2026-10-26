import { describe, it, expect } from "vitest";
import { resolveSocialLink } from "./socialLinks";

describe("resolveSocialLink", () => {
  it("resolves @handle as Instagram", () => {
    const r = resolveSocialLink("@some_user");
    expect(r?.platform).toBe("Instagram");
    expect(r?.href).toBe("https://instagram.com/some_user");
    expect(r?.handle).toBe("some_user");
  });

  it("resolves bare instagram domain", () => {
    const r = resolveSocialLink("instagram.com/foo");
    expect(r?.platform).toBe("Instagram");
    expect(r?.href.startsWith("https://instagram.com/foo")).toBe(true);
  });

  it("resolves linkedin full URL", () => {
    const r = resolveSocialLink("https://www.linkedin.com/in/foo/");
    expect(r?.platform).toBe("LinkedIn");
    expect(r?.href).toContain("linkedin.com/in/foo");
  });

  it("resolves twitter/x", () => {
    expect(resolveSocialLink("https://x.com/foo")?.platform).toBe("X");
    expect(resolveSocialLink("https://twitter.com/foo")?.platform).toBe("X");
  });

  it("resolves tiktok, youtube, github, facebook", () => {
    expect(resolveSocialLink("https://tiktok.com/@foo")?.platform).toBe("TikTok");
    expect(resolveSocialLink("https://youtube.com/@foo")?.platform).toBe("YouTube");
    expect(resolveSocialLink("https://github.com/foo")?.platform).toBe("GitHub");
    expect(resolveSocialLink("https://facebook.com/foo")?.platform).toBe("Facebook");
  });

  it("falls back to generic web platform for unknown domain", () => {
    const r = resolveSocialLink("https://example.com/whatever");
    expect(r).not.toBeNull();
    expect(r?.href).toContain("example.com");
  });

  it("rejects unsafe schemes", () => {
    expect(resolveSocialLink("javascript:alert(1)")).toBeNull();
    expect(resolveSocialLink("data:text/html,x")).toBeNull();
  });

  it("returns null for empty/null", () => {
    expect(resolveSocialLink("")).toBeNull();
    expect(resolveSocialLink(null)).toBeNull();
    expect(resolveSocialLink(undefined)).toBeNull();
  });

  it("truncates very long handles", () => {
    const r = resolveSocialLink("https://example.com/" + "a".repeat(50));
    expect(r?.handle.endsWith("…")).toBe(true);
  });
});
