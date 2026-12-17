import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { TestWrapper } from "@/__tests__/test-wrapper";

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
}));

import { apiFetch } from "@/lib/api";
import { StorefrontShopView } from "./StorefrontShopView";

const mockedApiFetch = vi.mocked(apiFetch);

function storeDetail(id: number, tier: "NORMAL" | "PREFERRED" | "OFFICIAL_MALL") {
  return {
    id,
    userId: 100 + id,
    storeName: `Shop ${id}`,
    logoUrl: null,
    description: null,
    status: "APPROVED",
    tier,
    createdAt: "2026-01-01T00:00:00Z",
  };
}

function mockStore(id: number, tier: "NORMAL" | "PREFERRED" | "OFFICIAL_MALL") {
  mockedApiFetch.mockImplementation(async (path: string) => {
    if (path === `/api/v1/stores/${id}`) return storeDetail(id, tier);
    if (path === "/api/v1/products") return { items: [], totalElements: 34 };
    return [];
  });
}

describe("StorefrontShopView", () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  it("shows the MALL badge and 'Chính hãng' only for OFFICIAL_MALL shops", async () => {
    mockStore(101, "OFFICIAL_MALL");
    render(
      <TestWrapper>
        <StorefrontShopView storeId={101} />
      </TestWrapper>,
    );

    expect(await screen.findByRole("heading", { name: "Shop 101" })).toBeInTheDocument();
    expect(screen.getByText("Mall")).toBeInTheDocument();
    expect(screen.getByText("Chính hãng")).toBeInTheDocument();
  });

  it("does not show MALL nor 'Chính hãng' for a NORMAL shop", async () => {
    mockStore(102, "NORMAL");
    render(
      <TestWrapper>
        <StorefrontShopView storeId={102} />
      </TestWrapper>,
    );

    expect(await screen.findByRole("heading", { name: "Shop 102" })).toBeInTheDocument();
    expect(screen.queryByText(/^mall$/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Chính hãng")).not.toBeInTheDocument();
    expect(screen.getByText("Đang hoạt động", { selector: "p.text-base" })).toBeInTheDocument();
  });

  it("labels PREFERRED shops as 'Shop yêu thích' without the MALL badge", async () => {
    mockStore(103, "PREFERRED");
    render(
      <TestWrapper>
        <StorefrontShopView storeId={103} />
      </TestWrapper>,
    );

    expect(await screen.findByText("Shop yêu thích")).toBeInTheDocument();
    expect(screen.queryByText(/^mall$/i)).not.toBeInTheDocument();
  });

  it("requests only this shop's products and shows the shop's product count", async () => {
    mockStore(104, "NORMAL");
    render(
      <TestWrapper>
        <StorefrontShopView storeId={104} />
      </TestWrapper>,
    );

    await waitFor(() =>
      expect(mockedApiFetch).toHaveBeenCalledWith(
        "/api/v1/products",
        expect.objectContaining({ query: expect.objectContaining({ storeId: 104 }) }),
      ),
    );
    expect(await screen.findByText("34")).toBeInTheDocument();
  });
});
