import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { WhatsAppButton } from "./WhatsAppButton";

vi.mock("@/contexts/CommunityContext", () => ({
  useCommunity: () => ({ community: { name: "אירוע בדיקה" } }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

describe("WhatsAppButton", () => {
  const writeText = vi.fn(() => Promise.resolve());
  beforeEach(() => {
    writeText.mockClear();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      writable: true,
      configurable: true,
    });
  });

  it("renders as null for invalid phone", () => {
    const { container } = render(<WhatsAppButton phone="" />);
    expect(container.firstChild).toBeNull();
  });

  it("renders anchor with correct href, target, rel", () => {
    render(<WhatsAppButton phone="0525743488" recipientName="שירה" />);
    const link = screen.getByRole("link", { name: /וואטסאפ/ });
    expect(link.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/972525743488\?text=/);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("uses inline WhatsApp SVG (not lucide MessageCircle)", () => {
    const { container } = render(<WhatsAppButton phone="0525743488" />);
    const svg = container.querySelector("a svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("viewBox")).toBe("0 0 32 32");
  });

  it("copy button writes url to clipboard", async () => {
    render(<WhatsAppButton phone="0525743488" recipientName="שירה" />);
    const copyBtn = screen.getByRole("button", { name: /העתקת קישור/ });
    fireEvent.click(copyBtn);
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        expect.stringMatching(/^https:\/\/wa\.me\/972525743488\?text=/),
      ),
    );
  });
});
