/**
 * Tests for CheckoutFooter.
 *
 * Covers:
 *  - renders copyright + PCI-DSS badge
 *  - renders 4 legal links (terms, privacy, payment guide, help center)
 *  - links point to correct hrefs
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { CheckoutFooter } from "./CheckoutFooter";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      copyright: "© 2026 Vibe Mart. All rights reserved.",
      pciBadge: "PCI-DSS COMPLIANT",
      terms: "Terms of service",
      privacy: "Privacy policy",
      paymentGuide: "Payment guide",
      helpCenter: "Help center",
    };
    return map[key] ?? key;
  },
}));

describe("CheckoutFooter", () => {
  it("renders copyright và PCI-DSS badge", () => {
    render(<CheckoutFooter />);
    expect(
      screen.getByText(/© 2026 Vibe Mart\. All rights reserved\./),
    ).toBeInTheDocument();
    expect(screen.getByText("PCI-DSS COMPLIANT")).toBeInTheDocument();
  });

  it("renders 3 working legal links and disables Payment guide (404)", () => {
    render(<CheckoutFooter />);
    const links = {
      terms: screen.getByRole("link", { name: /Terms of service/ }),
      privacy: screen.getByRole("link", { name: /Privacy policy/ }),
      helpCenter: screen.getByRole("link", { name: /Help center/ }),
    };
    expect(links.terms).toHaveAttribute("href", "/terms");
    expect(links.privacy).toHaveAttribute("href", "/privacy");
    expect(links.helpCenter).toHaveAttribute("href", "/support");

    expect(screen.queryByRole("link", { name: /Payment guide/ })).not.toBeInTheDocument();
    const guideEl = screen.getByText(/Payment guide/).closest("[aria-disabled='true']");
    expect(guideEl).toBeInTheDocument();
    expect(guideEl?.className).toContain("opacity-50");
  });

  it("renders <footer> semantic element with testid", () => {
    render(<CheckoutFooter />);
    const footer = screen.getByTestId("checkout-footer");
    expect(footer.tagName).toBe("FOOTER");
  });
});
