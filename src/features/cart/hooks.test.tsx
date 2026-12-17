import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { act } from "@testing-library/react";
import { useCart, useCartCount, useChangeCartItemVariant, cartKeys } from "./hooks";
import type { BackendCartResponse } from "./api";

// Mock useAuth – trả về state tùy biến qua mockUseAuth.
const mockUseAuth = vi.fn<() => { isAuthenticated: boolean }>(() => ({
  isAuthenticated: true,
}));
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => mockUseAuth(),
}));

// Mock api layer
const mockGetCart = vi.fn();
const mockAddToCart = vi.fn();
const mockRemoveCartItem = vi.fn();

vi.mock("./api", () => ({
  getCart: () => mockGetCart(),
  addToCart: (...a: unknown[]) => mockAddToCart(...a),
  removeCartItem: (...a: unknown[]) => mockRemoveCartItem(...a),
}));

function withQueryClient() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { wrapper, qc };
}

beforeEach(() => {
  mockGetCart.mockReset();
  mockAddToCart.mockReset();
  mockRemoveCartItem.mockReset();
});

describe("cartKeys", () => {
  it("builds canonical key shape", () => {
    expect(cartKeys.all).toEqual(["cart"]);
    expect(cartKeys.items()).toEqual(["cart", "items"]);
    expect(cartKeys.summary()).toEqual(["cart", "summary"]);
  });
});

describe("useCart", () => {
  it("fetches cart and exposes data", async () => {
    const cart: BackendCartResponse = {
      id: 1,
      userId: 5,
      storeGroups: [],
      totalItems: 0,
      subtotal: 0,
      totalShippingFee: 0,
      totalAmount: 0,
      grandTotal: 0,
      vibeCareFeePerOrder: 0,
    };
    mockGetCart.mockResolvedValue(cart);

    const { wrapper } = withQueryClient();
    const { result } = renderHook(() => useCart(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(cart);
    expect(mockGetCart).toHaveBeenCalledTimes(1);
  });

  it("does not fetch when disabled", () => {
    const { wrapper } = withQueryClient();
    const { result } = renderHook(() => useCart(false), { wrapper });
    expect(result.current.isFetching).toBe(false);
    expect(mockGetCart).not.toHaveBeenCalled();
  });
});

// ── Guest guard: cart hooks KHÔNG gọi API khi user chưa login ────────
describe("useCart – guest guard", () => {
  it("does NOT fetch when user is NOT authenticated (guest)", () => {
    // Guest user mở trang chủ → header gọi useCartCount → nếu vẫn fire
    // query sẽ nhận 401 từ BE (cart là protected endpoint). Hook phải
    // skip hoàn toàn và return count=0 để UI không hiển thị badge.
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
    mockGetCart.mockClear();

    const { wrapper } = withQueryClient();
    const { result } = renderHook(() => useCart(), { wrapper });

    expect(result.current.isFetching).toBe(false);
    expect(mockGetCart).not.toHaveBeenCalled();
  });

  it("fetches cart when user IS authenticated", async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    const cart: BackendCartResponse = {
      id: 1,
      userId: 5,
      storeGroups: [],
      totalItems: 2,
      subtotal: 1000,
      totalShippingFee: 0,
      totalAmount: 1000,
      grandTotal: 1000,
      vibeCareFeePerOrder: 0,
    };
    mockGetCart.mockResolvedValue(cart);

    const { wrapper } = withQueryClient();
    const { result } = renderHook(() => useCart(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(cart);
    expect(mockGetCart).toHaveBeenCalledTimes(1);
  });
});

describe("useCartCount – guest guard", () => {
  it("returns 0 when user is NOT authenticated (no fetch)", () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false });
    mockGetCart.mockClear();

    const { wrapper } = withQueryClient();
    const { result } = renderHook(() => useCartCount(), { wrapper });

    expect(result.current.data).toBe(0);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFetching).toBe(false);
    expect(mockGetCart).not.toHaveBeenCalled();
  });

  it("fetches count when user IS authenticated", async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    const cart: BackendCartResponse = {
      id: 1,
      userId: 5,
      storeGroups: [],
      totalItems: 5,
      subtotal: 5000,
      totalShippingFee: 0,
      totalAmount: 5000,
      grandTotal: 5000,
      vibeCareFeePerOrder: 0,
    };
    mockGetCart.mockResolvedValue(cart);

    const { wrapper } = withQueryClient();
    const { result } = renderHook(() => useCartCount(), { wrapper });

    await waitFor(() => expect(result.current.data).toBe(5));
    expect(mockGetCart).toHaveBeenCalledTimes(1);
  });
});

// ── 2026-12-17: đổi phân loại (BE chưa có API đổi variant) ───────────────
describe("useChangeCartItemVariant", () => {
  it("thêm variant mới TRƯỚC rồi mới xoá dòng cũ", async () => {
    const calls: string[] = [];
    mockAddToCart.mockImplementation(async () => {
      calls.push("add");
    });
    mockRemoveCartItem.mockImplementation(async () => {
      calls.push("remove");
    });
    const { wrapper } = withQueryClient();
    const { result } = renderHook(() => useChangeCartItemVariant(), { wrapper });

    await act(() =>
      result.current.mutateAsync({ itemId: 7, variantId: 52, quantity: 2 }),
    );

    expect(mockAddToCart).toHaveBeenCalledWith({ variantId: 52, quantity: 2 });
    expect(mockRemoveCartItem).toHaveBeenCalledWith(7);
    expect(calls).toEqual(["add", "remove"]);
  });

  it("thêm variant mới lỗi (vd hết hàng) -> KHÔNG xoá dòng cũ, báo onError", async () => {
    mockAddToCart.mockRejectedValue(new Error("CART_400_1"));
    const onError = vi.fn();
    const { wrapper } = withQueryClient();
    const { result } = renderHook(() => useChangeCartItemVariant({ onError }), {
      wrapper,
    });

    await act(async () => {
      await result.current
        .mutateAsync({ itemId: 7, variantId: 52, quantity: 2 })
        .catch(() => undefined);
    });

    expect(mockRemoveCartItem).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalled();
  });
});
