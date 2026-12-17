/**
 * Test cho /cart page — Subplan B (2026-10-18) wire real cart.
 * Verify:
 *  - Render skeleton fallback khi chưa auth
 *  - Render empty state khi auth + cart trống
 *  - Render items khi auth + cart có data
 *  - Click qty + → gọi useUpdateCartItem
 *  - Click xoá → gọi useRemoveCartItem
 *  - Click "Tiến hành thanh toán" → navigate /checkout
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import GioHangPage from "./page";
import { TestWrapper } from "@/__tests__/test-wrapper";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { BackendCartResponse } from "@/features/cart";

// ── Mock hooks ──────────────────────────────────────────────────────────────
const mockUseCart = vi.fn();
const mockUpdateMut: {
  mutate: ReturnType<typeof vi.fn>;
  isPending: boolean;
  variables?: { itemId: number; quantity: number };
} = { mutate: vi.fn(), isPending: false };
const mockRemoveMut = { mutate: vi.fn(), isPending: false };
const mockClearMut = { mutate: vi.fn(), isPending: false };
const mockChangeVariantMut = { mutate: vi.fn(), isPending: false };
const mockUseProductDetailById = vi.fn();
vi.mock("@/features/products", () => ({
  useProductDetailById: (id: number | null) => mockUseProductDetailById(id),
}));
const mockPush = vi.fn();
let updateOpts: { onError?: (e: unknown) => void } | undefined;
const mockToastError = vi.fn();

vi.mock("sonner", () => ({
  toast: { error: (...a: unknown[]) => mockToastError(...a), success: vi.fn() },
}));

vi.mock("@/features/cart", async () => {
  const actual =
    await vi.importActual<typeof import("@/features/cart")>("@/features/cart");
  return {
    ...actual,
    useCart: () => mockUseCart(),
    useUpdateCartItem: (opts: typeof updateOpts) => {
      updateOpts = opts;
      return mockUpdateMut;
    },
    useRemoveCartItem: () => mockRemoveMut,
    useClearCart: () => mockClearMut,
    useChangeCartItemVariant: () => mockChangeVariantMut,
  };
});

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/cart",
  useSearchParams: () => new URLSearchParams(),
}));

// Mock useAuth để AuthGuard có thể test cả 2 trạng thái
const mockUseAuth = vi.fn();
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => mockUseAuth(),
}));

// ── Sample data ──────────────────────────────────────────────────────────────
const MOCK_CART: BackendCartResponse = {
  id: 100,
  userId: 1,
  storeGroups: [
    {
      storeId: 10,
      storeName: "UTC Fashion Official",
      storeBadge: "OfficialMall",
      estimatedDeliveryLabel: "Giao vào 19 Th12 - 21 Th12",
      shippingMethodLabel: "Tiêu chuẩn",
      shippingFee: 0,
      items: [
        {
          id: 501,
          productId: 3001,
          variantId: 2001,
          sku: "TUI-XACH-3-WHITE",
          storeId: 10,
          storeName: "UTC Fashion Official",
          productName: "Túi xách Mini #3",
          variantName: "Trắng Tinh Khôi / S",
          imageUrl: "https://example.com/img1.jpg",
          price: 1290000,
          stockQuantity: 50,
          quantity: 2,
          itemSubtotal: 2580000,
        },
      ],
      storeSubtotal: 2580000,
    },
  ],
  totalItems: 2,
  subtotal: 2580000,
  totalShippingFee: 0,
  totalAmount: 2580000,
  grandTotal: 2580000,
  vibeCareFeePerOrder: 15000,
};

/** Cart 2 shop: shop B chưa đủ freeship (phí 30k). */
const MOCK_CART_2_SHOPS: BackendCartResponse = {
  ...MOCK_CART,
  storeGroups: [
    MOCK_CART.storeGroups[0],
    {
      storeId: 20,
      storeName: "TechZone",
      storeBadge: "",
      estimatedDeliveryLabel: "Giao vào 20 Th12 - 22 Th12",
      shippingMethodLabel: "Tiêu chuẩn",
      shippingFee: 30000,
      items: [
        {
          ...MOCK_CART.storeGroups[0].items[0],
          id: 502,
          productId: 3002,
          variantId: 2002,
          storeId: 20,
          storeName: "TechZone",
          productName: "Ốp lưng",
          price: 100000,
          quantity: 1,
          itemSubtotal: 100000,
        },
      ],
      storeSubtotal: 100000,
    },
  ],
  totalItems: 3,
  subtotal: 2680000,
  totalShippingFee: 30000,
  totalAmount: 2710000,
  grandTotal: 2680000,
};

// ── Helpers ─────────────────────────────────────────────────────────────────
function withWrapper(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <TestWrapper>{ui}</TestWrapper>
    </QueryClientProvider>,
  );
}

function mockAuthAuthed() {
  mockUseAuth.mockReturnValue({
    isAuthenticated: true,
    isHydrated: true,
    user: { id: "1", email: "u@e.com", role: "BUYER" },
    role: "BUYER",
    setUser: vi.fn(),
    logout: vi.fn(),
    isBuyer: true,
    isSeller: false,
    isAdmin: false,
  });
}

// ── Tests ───────────────────────────────────────────────────────────────────
beforeEach(() => {
  mockUseAuth.mockReset();
  mockUseCart.mockReset();
  mockUpdateMut.mutate.mockReset();
  mockRemoveMut.mutate.mockReset();
  mockClearMut.mutate.mockReset();
  mockChangeVariantMut.mutate.mockReset();
  mockUseProductDetailById.mockReset();
  mockUseProductDetailById.mockReturnValue({ data: undefined, isLoading: false, isError: false });
  mockPush.mockReset();
  mockToastError.mockReset();
  updateOpts = undefined;
  mockUpdateMut.variables = undefined;
  mockUpdateMut.isPending = false;
  mockRemoveMut.isPending = false;
  mockClearMut.isPending = false;
});

describe("GioHangPage", () => {
  it("renders skeleton fallback when not hydrated", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isHydrated: false,
      user: null,
      role: undefined,
      setUser: vi.fn(),
      logout: vi.fn(),
      isBuyer: false,
      isSeller: false,
      isAdmin: false,
    });
    withWrapper(<GioHangPage />);
    // Fallback skeleton có class animate-pulse – không có text content
    expect(screen.queryByText("Giỏ hàng của tôi")).not.toBeInTheDocument();
  });

  it("renders EmptyState với title khi authenticated + cart trống", () => {
    mockAuthAuthed();
    mockUseCart.mockReturnValue({
      data: { ...MOCK_CART, storeGroups: [], totalItems: 0, grandTotal: 0 },
      isLoading: false,
      isError: false,
    });
    withWrapper(<GioHangPage />);
    expect(screen.getByText("Giỏ hàng của tôi")).toBeInTheDocument();
    expect(screen.getByText("Giỏ hàng của bạn đang trống")).toBeInTheDocument();
  });

  // ── Subplan B (2026-10-18) — real cart UI ─────────────────────────────
  it("renders cart items khi có data", () => {
    mockAuthAuthed();
    mockUseCart.mockReturnValue({
      data: MOCK_CART,
      isLoading: false,
      isError: false,
    });
    withWrapper(<GioHangPage />);
    // Tên sản phẩm
    expect(screen.getByText("Túi xách Mini #3")).toBeInTheDocument();
    // Tên shop
    expect(screen.getAllByText("UTC Fashion Official").length).toBeGreaterThan(0);
    // Grand total xuất hiện trong summary (dùng data-testid để tránh multiple match).
    expect(screen.getByTestId("cart-summary-total").textContent).toMatch(/2\.580\.000/);
  });

  it("click qty + gọi useUpdateCartItem với {itemId, quantity: 3}", async () => {
    mockAuthAuthed();
    mockUseCart.mockReturnValue({
      data: MOCK_CART,
      isLoading: false,
      isError: false,
    });

    const user = userEvent.setup();
    withWrapper(<GioHangPage />);
    // aria-label là "Tăng số lượng" cho nút +.
    const incBtn = screen.getByRole("button", { name: /Tăng số lượng/ });
    await user.click(incBtn);

    expect(mockUpdateMut.mutate).toHaveBeenCalledWith({
      itemId: 501,
      quantity: 3,
    });
  });

  it("click qty - gọi useUpdateCartItem với {itemId, quantity: 1}", async () => {
    mockAuthAuthed();
    mockUseCart.mockReturnValue({
      data: MOCK_CART,
      isLoading: false,
      isError: false,
    });

    const user = userEvent.setup();
    withWrapper(<GioHangPage />);
    const decBtn = screen.getByRole("button", { name: /Giảm số lượng/ });
    await user.click(decBtn);

    expect(mockUpdateMut.mutate).toHaveBeenCalledWith({
      itemId: 501,
      quantity: 1,
    });
  });

  it("vô hiệu hoá nút giảm khi số lượng bằng 1", () => {
    mockAuthAuthed();
    const cartWithQty1 = {
      ...MOCK_CART,
      storeGroups: [
        {
          ...MOCK_CART.storeGroups[0],
          items: [{ ...MOCK_CART.storeGroups[0].items[0], quantity: 1 }],
        },
      ],
    };
    mockUseCart.mockReturnValue({
      data: cartWithQty1,
      isLoading: false,
      isError: false,
    });

    withWrapper(<GioHangPage />);
    const decBtn = screen.getByRole("button", { name: /Giảm số lượng/ });
    expect(decBtn).toBeDisabled();
  });

  it("nhập số lượng mới trực tiếp (ví dụ 4) gọi useUpdateCartItem", async () => {
    mockAuthAuthed();
    mockUseCart.mockReturnValue({
      data: MOCK_CART,
      isLoading: false,
      isError: false,
    });

    const user = userEvent.setup();
    withWrapper(<GioHangPage />);
    const qtyInput = screen.getByTestId("cart-item-qty");

    await user.clear(qtyInput);
    await user.type(qtyInput, "4{Enter}");

    expect(mockUpdateMut.mutate).toHaveBeenCalledWith({
      itemId: 501,
      quantity: 4,
    });
  });

  it("nhập 0 vào ô số lượng gọi useRemoveCartItem để xoá khỏi giỏ hàng", async () => {
    mockAuthAuthed();
    mockUseCart.mockReturnValue({
      data: MOCK_CART,
      isLoading: false,
      isError: false,
    });

    const user = userEvent.setup();
    withWrapper(<GioHangPage />);
    const qtyInput = screen.getByTestId("cart-item-qty");

    await user.clear(qtyInput);
    await user.type(qtyInput, "0{Enter}");

    expect(mockRemoveMut.mutate).toHaveBeenCalledWith({
      itemId: 501,
    });
    // Chỉ DELETE 1 lần — lần 2 BE trả 404 CART_ITEM_404.
    expect(mockRemoveMut.mutate).toHaveBeenCalledTimes(1);
  });

  it("click nút xoá gọi useRemoveCartItem", async () => {
    mockAuthAuthed();
    mockUseCart.mockReturnValue({
      data: MOCK_CART,
      isLoading: false,
      isError: false,
    });

    const user = userEvent.setup();
    withWrapper(<GioHangPage />);
    // aria-label là "Xoá" cho nút xoá.
    const delBtn = screen.getByRole("button", { name: /^(Xoá|Xóa|Delete)$/ });
    await user.click(delBtn);

    expect(mockRemoveMut.mutate).toHaveBeenCalledWith({ itemId: 501 });
  });

  it("click 'Tiến hành thanh toán' navigate /checkout", async () => {
    mockAuthAuthed();
    mockUseCart.mockReturnValue({
      data: MOCK_CART,
      isLoading: false,
      isError: false,
    });

    const user = userEvent.setup();
    withWrapper(<GioHangPage />);
    // Desktop sticky summary có data-testid="cart-checkout-button".
    const checkoutBtn = screen.getByTestId("cart-checkout-button");
    await user.click(checkoutBtn);

    expect(mockPush).toHaveBeenCalledWith("/checkout");
  });

  // ── 2026-12-17: fix logic + bổ sung UI theo CartResponse BE ─────────────
  function mockCart(data: BackendCartResponse | undefined, extra = {}) {
    mockUseCart.mockReturnValue({
      data,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      ...extra,
    });
  }

  it("đang tải giỏ hàng -> hiện skeleton, KHÔNG hiện empty state", () => {
    mockAuthAuthed();
    mockCart(undefined, { isLoading: true });
    withWrapper(<GioHangPage />);
    expect(screen.getByTestId("cart-skeleton")).toBeInTheDocument();
    expect(screen.queryByText("Giỏ hàng của bạn đang trống")).not.toBeInTheDocument();
  });

  it("empty state: bấm 'Tiếp tục mua sắm' điều hướng về trang chủ", async () => {
    mockAuthAuthed();
    mockCart({ ...MOCK_CART, storeGroups: [], totalItems: 0, grandTotal: 0, subtotal: 0, totalAmount: 0 });
    const user = userEvent.setup();
    withWrapper(<GioHangPage />);
    await user.click(screen.getByRole("button", { name: "Tiếp tục mua sắm" }));
    expect(mockPush).toHaveBeenCalledWith("/");
  });

  it("tiêu đề hiển thị số sản phẩm trong giỏ", () => {
    mockAuthAuthed();
    mockCart(MOCK_CART_2_SHOPS);
    withWrapper(<GioHangPage />);
    expect(screen.getByTestId("cart-title-count").textContent).toMatch(/3 sản phẩm/);
  });

  it("summary: tạm tính + phí vận chuyển + tổng = totalAmount (có ship)", () => {
    mockAuthAuthed();
    mockCart(MOCK_CART_2_SHOPS);
    withWrapper(<GioHangPage />);
    expect(screen.getByTestId("cart-summary-subtotal").textContent).toMatch(/2\.680\.000/);
    expect(screen.getByTestId("cart-summary-shipping").textContent).toMatch(/30\.000/);
    expect(screen.getByTestId("cart-summary-total").textContent).toMatch(/2\.710\.000/);
    expect(screen.getByTestId("cart-mobile-total").textContent).toMatch(/2\.710\.000/);
  });

  it("store group hiển thị badge Mall, ngày giao dự kiến và phí ship của shop", () => {
    mockAuthAuthed();
    mockCart(MOCK_CART_2_SHOPS);
    withWrapper(<GioHangPage />);
    const groups = screen.getAllByTestId("cart-store-group");
    expect(groups[0].textContent).toMatch(/Mall/);
    expect(groups[0].textContent).toMatch(/Giao vào 19 Th12 - 21 Th12/);
    expect(groups[0].textContent).toMatch(/Miễn phí vận chuyển/);
    expect(groups[1].textContent).toMatch(/30\.000/);
  });

  it("lỗi cập nhật số lượng -> toast message BE (code BE là số HTTP)", async () => {
    mockAuthAuthed();
    mockCart(MOCK_CART);
    withWrapper(<GioHangPage />);
    const { ApiError } = await import("@/lib/api/client");
    updateOpts?.onError?.(
      new ApiError({ status: 400, code: 400 as unknown as string, message: "Số lượng tồn kho sản phẩm không đủ" }),
    );
    expect(mockToastError).toHaveBeenCalledWith("Số lượng tồn kho sản phẩm không đủ");
  });

  it("lỗi có mã CART_* đã dịch -> toast bản dịch FE", async () => {
    mockAuthAuthed();
    mockCart(MOCK_CART);
    withWrapper(<GioHangPage />);
    const { ApiError } = await import("@/lib/api/client");
    updateOpts?.onError?.(new ApiError({ status: 400, code: "CART_400_1", message: "x" }));
    expect(mockToastError).toHaveBeenCalledWith("Số lượng tồn kho không đủ");
  });

  it("đang cập nhật 1 item -> chỉ item đó bị khoá, item khác vẫn thao tác được", () => {
    mockAuthAuthed();
    mockCart(MOCK_CART_2_SHOPS);
    mockUpdateMut.isPending = true;
    mockUpdateMut.variables = { itemId: 501, quantity: 3 };
    withWrapper(<GioHangPage />);
    const inc = screen.getAllByRole("button", { name: /Tăng số lượng/ });
    expect(inc[0]).toBeDisabled();
    expect(inc[1]).not.toBeDisabled();
  });

  it("bấm 'Xoá tất cả' + xác nhận -> gọi useClearCart", async () => {
    mockAuthAuthed();
    mockCart(MOCK_CART_2_SHOPS);
    const user = userEvent.setup();
    withWrapper(<GioHangPage />);
    await user.click(screen.getByRole("button", { name: /Xoá tất cả/ }));
    expect(mockClearMut.mutate).not.toHaveBeenCalled();
    await user.click(await screen.findByRole("button", { name: /^Xoá$/ }));
    expect(mockClearMut.mutate).toHaveBeenCalledTimes(1);
  });

  // ── 2026-12-17: chọn sản phẩm để thanh toán (checkbox) ─────────────────
  describe("chọn sản phẩm", () => {
    it("mặc định chọn tất cả -> checkout đi /checkout (không kèm items)", async () => {
      mockAuthAuthed();
      mockCart(MOCK_CART_2_SHOPS);
      const user = userEvent.setup();
      withWrapper(<GioHangPage />);
      expect(screen.getByRole("checkbox", { name: /Chọn tất cả \(2\/2\)/ })).toBeChecked();
      await user.click(screen.getByTestId("cart-checkout-button"));
      expect(mockPush).toHaveBeenCalledWith("/checkout");
    });

    it("bỏ chọn 1 item -> summary tính lại + checkout kèm ?items= các item đã chọn", async () => {
      mockAuthAuthed();
      mockCart(MOCK_CART_2_SHOPS);
      const user = userEvent.setup();
      withWrapper(<GioHangPage />);
      await user.click(screen.getByRole("checkbox", { name: "Chọn Ốp lưng" }));

      expect(screen.getByRole("checkbox", { name: /Chọn tất cả \(1\/2\)/ })).not.toBeChecked();
      expect(screen.getByTestId("cart-summary-subtotal").textContent).toMatch(/2\.580\.000/);
      expect(screen.getByTestId("cart-summary-shipping").textContent).toMatch(/Miễn phí/);
      expect(screen.getByTestId("cart-summary-total").textContent).toMatch(/2\.580\.000/);
      expect(screen.getByTestId("cart-mobile-total").textContent).toMatch(/2\.580\.000/);

      await user.click(screen.getByTestId("cart-checkout-button"));
      expect(mockPush).toHaveBeenCalledWith("/checkout?items=501");
    });

    it("bỏ chọn cả shop qua checkbox shop", async () => {
      mockAuthAuthed();
      mockCart(MOCK_CART_2_SHOPS);
      const user = userEvent.setup();
      withWrapper(<GioHangPage />);
      await user.click(
        screen.getByRole("checkbox", { name: "Chọn tất cả sản phẩm của UTC Fashion Official" }),
      );
      expect(screen.getByRole("checkbox", { name: "Chọn Túi xách Mini #3" })).not.toBeChecked();
      expect(screen.getByTestId("cart-summary-total").textContent).toMatch(/130\.000/);
      await user.click(screen.getByTestId("cart-checkout-button"));
      expect(mockPush).toHaveBeenCalledWith("/checkout?items=502");
    });

    it("bỏ chọn tất cả -> nút thanh toán bị khoá, tổng 0; chọn lại tất cả -> đủ", async () => {
      mockAuthAuthed();
      mockCart(MOCK_CART_2_SHOPS);
      const user = userEvent.setup();
      withWrapper(<GioHangPage />);
      const selectAll = screen.getByRole("checkbox", { name: /Chọn tất cả \(2\/2\)/ });
      await user.click(selectAll);
      expect(screen.getByTestId("cart-checkout-button")).toBeDisabled();
      expect(screen.getByTestId("cart-summary-total").textContent).toMatch(/^0/);
      // Chưa chọn gì -> phí ship 0₫, KHÔNG ghi "Miễn phí vận chuyển" gây hiểu nhầm.
      expect(screen.getByTestId("cart-summary-shipping").textContent).toBe("0₫");
      expect(screen.getByText("Vui lòng chọn sản phẩm để thanh toán")).toBeInTheDocument();

      await user.click(screen.getByRole("checkbox", { name: /Chọn tất cả \(0\/2\)/ }));
      expect(screen.getByRole("checkbox", { name: /Chọn tất cả \(2\/2\)/ })).toBeChecked();
      expect(screen.getByTestId("cart-checkout-button")).not.toBeDisabled();
    });
  });

  // ── 2026-12-17: đổi phân loại ngay trong giỏ ───────────────────────────
  it("đổi phân loại: mở picker từ tên phân loại -> chọn -> gọi mutation đổi variant", async () => {
    mockAuthAuthed();
    mockCart(MOCK_CART);
    mockUseProductDetailById.mockReturnValue({
      data: {
        id: 3001,
        variants: [
          { id: 2001, variantName: "Trắng Tinh Khôi / S", originalPrice: 1290000, stockQuantity: 50, status: "ACTIVE" },
          { id: 2002, variantName: "Đen Huyền Bí / M", originalPrice: 1290000, stockQuantity: 50, status: "ACTIVE" },
        ],
      },
      isLoading: false,
      isError: false,
    });
    const user = userEvent.setup();
    withWrapper(<GioHangPage />);

    await user.click(screen.getByRole("button", { name: /Đổi phân loại: Trắng Tinh Khôi \/ S/ }));
    await user.click(await screen.findByRole("radio", { name: /Đen Huyền Bí \/ M/ }));
    await user.click(screen.getByRole("button", { name: "Xác nhận" }));

    expect(mockChangeVariantMut.mutate).toHaveBeenCalledWith(
      { itemId: 501, variantId: 2002, quantity: 2 },
      expect.anything(),
    );
  });
});
