/**
 * Test cho FeaturedStoresSection ("SHOP NỔI BẬT CHÍNH HÃNG").
 *
 * Coverage:
 * - Render thẻ shop thật từ GET /api/v1/stores/featured (useFeaturedStores)
 * - Sao làm tròn 1 chữ số, lượt theo dõi, số sản phẩm, ảnh sản phẩm, link /stores/{id}
 * - Không hiển thị sản phẩm ngẫu nhiên thay cho shop
 * - Loading skeleton / empty state / "Xem tất cả" disabled
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { FeaturedStoresSection } from "./FeaturedStoresSection";
import viMessages from "../../../../messages/vi.json";
import type { FeaturedStoreResponse } from "@/features/homepage/api";

const messages = viMessages as unknown as Record<string, unknown>;

const mockStores: { value: FeaturedStoreResponse[] | undefined } = { value: undefined };
const featuredProductsSpy = vi.fn();

vi.mock("@/features/homepage/hooks", () => ({
  useFeaturedStores: () => ({
    data: mockStores.value,
    isLoading: mockStores.value === undefined,
    isError: false,
  }),
  useFeaturedProducts: (...args: unknown[]) => {
    featuredProductsSpy(...args);
    return { data: [], isLoading: false, isError: false };
  },
}));

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <NextIntlClientProvider locale="vi" messages={messages}>
        {ui}
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

function buildStore(id: number, overrides: Partial<FeaturedStoreResponse> = {}): FeaturedStoreResponse {
  return {
    id,
    name: `Mall Shop ${id}`,
    logoUrl: `https://example.com/logo${id}.jpg`,
    verified: true,
    rating: 4.26,
    totalRatings: 161,
    followers: 87,
    productThumbnails: [`https://example.com/p${id}a.jpg`, `https://example.com/p${id}b.jpg`],
    totalProducts: 34,
    createdAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

beforeEach(() => {
  mockStores.value = undefined;
  featuredProductsSpy.mockClear();
});

describe("FeaturedStoresSection", () => {
  it("renders section heading with mall badge", () => {
    mockStores.value = [];
    renderWithProviders(<FeaturedStoresSection />);
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.textContent).toMatch(/shop nổi bật/i);
  });

  it("renders one card per featured store linking to its shop page", () => {
    mockStores.value = [buildStore(1), buildStore(2)];
    renderWithProviders(<FeaturedStoresSection />);

    const cards = screen.getAllByTestId("featured-store-card");
    expect(cards).toHaveLength(2);
    expect(within(cards[0]).getByText("Mall Shop 1")).toBeInTheDocument();
    expect(within(cards[0]).getByRole("link", { name: /xem shop/i })).toHaveAttribute("href", "/stores/1");
  });

  it("shows real rating (1 decimal), followers, product count and product thumbnails", () => {
    mockStores.value = [buildStore(1)];
    renderWithProviders(<FeaturedStoresSection />);

    const card = screen.getByTestId("featured-store-card");
    expect(card.textContent).toContain("4.3");
    expect(card.textContent).toContain("87 theo dõi");
    expect(card.textContent).toContain("34 sản phẩm");
    expect(within(card).getAllByRole("img", { name: /mall shop 1/i }).length).toBeGreaterThanOrEqual(2);
  });

  it("hides the rating when the shop has no reviews yet", () => {
    mockStores.value = [buildStore(3, { rating: 0, totalRatings: 0 })];
    renderWithProviders(<FeaturedStoresSection />);

    expect(screen.getByTestId("featured-store-card").textContent).not.toContain("★");
  });

  it("caps at 4 stores", () => {
    mockStores.value = Array.from({ length: 6 }, (_, i) => buildStore(i + 1));
    renderWithProviders(<FeaturedStoresSection />);
    expect(screen.getAllByTestId("featured-store-card")).toHaveLength(4);
  });

  it("never falls back to random products under a 'shop' heading", () => {
    mockStores.value = [];
    const { container } = renderWithProviders(<FeaturedStoresSection />);
    expect(container.querySelectorAll('a[href^="/products/"]').length).toBe(0);
    expect(featuredProductsSpy).not.toHaveBeenCalled();
  });

  it("shows loading skeleton when isLoading", () => {
    mockStores.value = undefined;
    const { container } = renderWithProviders(<FeaturedStoresSection />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("shows empty state when API returns []", () => {
    mockStores.value = [];
    renderWithProviders(<FeaturedStoresSection />);
    expect(screen.getByText(/chưa có/i)).toBeInTheDocument();
  });

  it("disables 'Xem tất cả' link because /categories/authentic-stores does not exist", () => {
    mockStores.value = [];
    renderWithProviders(<FeaturedStoresSection />);
    const seeAll = screen.getByText(/xem tất cả/i).closest("[aria-disabled='true']");
    expect(seeAll).toBeInTheDocument();
    expect(seeAll?.className).toContain("opacity-50");
    expect(seeAll?.className).toContain("pointer-events-none");
  });
});
