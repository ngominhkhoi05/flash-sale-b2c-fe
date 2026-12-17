/**
 * Test cho CheckoutPageContent — Subplan C (2026-10-18).
 *
 * Verify:
 *  - useMockData=false (default) calls real useCheckout.
 *  - Render empty state + back-to-shopping button khi cart rỗng.
 *  - Render error state + retry button khi useCheckout lỗi.
 *  - Render normal checkout UI khi useCheckout có data.
 */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CheckoutPageContent } from "./CheckoutPageContent";
import { TestWrapper } from "@/__tests__/test-wrapper";
import type { CheckoutData } from "@/features/checkout";
import { mockCheckoutData, CodConfirmationError } from "@/features/checkout";
import { ApiError } from "@/lib/api/client";

// ── Mock hooks ──────────────────────────────────────────────────────────────
const mockUseCheckout = vi.fn();
const mockUseApplyVoucher = { mutateAsync: vi.fn() };
const mockUseSubmitOrder = { mutateAsync: vi.fn(), isPending: false };
const mockUseAvailableVouchers = vi.fn();
const mockPush = vi.fn();

vi.mock("@/features/checkout", async () => {
  const actual =
    await vi.importActual<typeof import("@/features/checkout")>(
      "@/features/checkout",
    );
  return {
    ...actual,
    useCheckout: (...args: unknown[]) => mockUseCheckout(...args),
    useApplyVoucherMutation: () => mockUseApplyVoucher,
    useSubmitOrderMutation: () => mockUseSubmitOrder,
    useAvailableVouchers: (...args: unknown[]) => mockUseAvailableVouchers(...args),
  };
});

const mockToastError = vi.fn();
vi.mock("sonner", () => ({
  toast: { error: (...a: unknown[]) => mockToastError(...a), success: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/checkout",
  useSearchParams: () => new URLSearchParams(),
}));

// ── Sample data ──────────────────────────────────────────────────────────────
const EMPTY_CART: CheckoutData = {
  ...mockCheckoutData,
  shopGroups: [],
  totalItems: 0,
  totalOrders: 0,
  grandTotal: 0,
};

const HAS_ITEMS: CheckoutData = mockCheckoutData;

// ── Helpers ─────────────────────────────────────────────────────────────────
function withWrapper(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <TestWrapper>{ui}</TestWrapper>
    </QueryClientProvider>,
  );
}

// ── Tests ───────────────────────────────────────────────────────────────────
beforeEach(() => {
  mockUseCheckout.mockReset();
  mockUseAvailableVouchers.mockReset();
  mockUseApplyVoucher.mutateAsync.mockReset();
  mockUseSubmitOrder.mutateAsync.mockReset();
  mockUseSubmitOrder.isPending = false;
  mockPush.mockReset();
  mockToastError.mockReset();
  // Default: cart has items + no vouchers
  mockUseAvailableVouchers.mockReturnValue({ data: [] });
});

describe("CheckoutPageContent (Subplan C 2026-10-18)", () => {
  it("render normal checkout UI khi useCheckout có data", () => {
    mockUseCheckout.mockReturnValue({
      data: HAS_ITEMS,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    withWrapper(<CheckoutPageContent />);
    // Tổng tiền hiện trong summary (1+ lần tuỳ UI)
    expect(screen.getByTestId("checkout-page")).toBeInTheDocument();
  });

  it("render empty state với 'Quay lại mua sắm' khi cart rỗng", () => {
    mockUseCheckout.mockReturnValue({
      data: EMPTY_CART,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    withWrapper(<CheckoutPageContent />);
    // Empty state copy (i18n key) — fallback cho 'en'
    const emptyBtn = screen.getByRole("button", {
      name: /Quay lại giỏ hàng|Back to cart/,
    });
    expect(emptyBtn).toBeInTheDocument();
  });

  it("click 'Quay lại mua sắm' navigate khi cart rỗng", async () => {
    mockUseCheckout.mockReturnValue({
      data: EMPTY_CART,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    const user = userEvent.setup();
    withWrapper(<CheckoutPageContent />);
    const emptyBtn = screen.getByRole("button", {
      name: /Quay lại giỏ hàng|Back to cart/,
    });
    await user.click(emptyBtn);
    // Có thể push('/') hoặc push('/cart') — tuỳ implementation. Cứ check có push.
    expect(mockPush).toHaveBeenCalled();
  });

  // Batch C-extra (2026-12-16): địa chỉ phải lấy từ API, không chốt mock lúc đang tải.
  it("hiển thị địa chỉ từ API sau khi tải xong (không giữ địa chỉ mock)", () => {
    const apiAddress = {
      id: 99,
      recipientName: "Lê Thị API",
      phone: "0911000111",
      street: "1 Đường API",
      ward: "Phường 1",
      district: "Quận 1",
      city: "TP. Hồ Chí Minh",
      isDefault: true,
    };
    mockUseCheckout.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const view = render(
      <QueryClientProvider client={qc}>
        <TestWrapper>
          <CheckoutPageContent />
        </TestWrapper>
      </QueryClientProvider>,
    );

    mockUseCheckout.mockReturnValue({
      data: {
        ...mockCheckoutData,
        selectedAddress: apiAddress,
        addresses: [apiAddress],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    view.rerender(
      <QueryClientProvider client={qc}>
        <TestWrapper>
          <CheckoutPageContent />
        </TestWrapper>
      </QueryClientProvider>,
    );

    expect(screen.getByText(/Lê Thị API/)).toBeInTheDocument();
    expect(screen.queryByText(/Nguyễn Văn An/)).not.toBeInTheDocument();
  });

  it("render error state với retry button khi useCheckout lỗi", () => {
    const mockRefetch = vi.fn();
    mockUseCheckout.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
    });
    withWrapper(<CheckoutPageContent />);
    // ErrorState component có button "Thử lại" / "Retry"
    const retryBtn = screen.getByRole("button", { name: /Thử lại|Retry/ });
    expect(retryBtn).toBeInTheDocument();
  });

  it("không cho dùng VibeCare / lời nhắn shop khi tính năng chưa phát hành (cờ tắt → ẩn)", () => {
    // Merge dev (e25d8bd khoá 2 tính năng này) với Batch D: cờ NEXT_PUBLIC_CHECKOUT_*
    // tắt thì không render, nên người mua không thao tác được.
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_VIBECARE", "false");
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_BUYER_NOTE", "false");
    mockUseCheckout.mockReturnValue({
      data: HAS_ITEMS,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    withWrapper(<CheckoutPageContent />);
    expect(screen.queryByTestId("vibecare-toggle")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(`buyer-note-${HAS_ITEMS.shopGroups[0].storeId}`),
    ).not.toBeInTheDocument();
    vi.unstubAllEnvs();
  });
});

// ── Batch D (2026-12-16) ────────────────────────────────────────────────────
// Tổng FE == tổng BE thu; khoản BE chưa nhận (voucher sàn, VibeCare, ghi chú)
// ẩn sau cờ NEXT_PUBLIC_CHECKOUT_*; không dùng mock; COD/idempotency/toast.
describe("CheckoutPageContent — Batch D", () => {
  const ADDRESS = {
    id: 7,
    recipientName: "Trần Thị B",
    phone: "0900000000",
    street: "12 Lê Lợi",
    ward: "Phường 1",
    district: "Quận 1",
    city: "TP. Hồ Chí Minh",
    isDefault: true,
  };

  const group = (storeId: number, shopSubtotal: number) => ({
    storeId,
    storeName: `Shop ${storeId}`,
    estimatedDeliveryLabel: "Ngày mai",
    shippingMethodLabel: "Tiêu chuẩn",
    shippingFee: 0,
    shopSubtotal,
    items: [
      {
        id: storeId * 10,
        variantId: storeId * 100,
        productName: `SP ${storeId}`,
        variantName: "Mặc định",
        imageUrl: "https://example.com/a.jpg",
        price: shopSubtotal,
        quantity: 1,
        itemSubtotal: shopSubtotal,
      },
    ],
  });

  const DATA: CheckoutData = {
    id: "1",
    userId: 1,
    selectedAddress: ADDRESS,
    addresses: [ADDRESS],
    shopGroups: [group(1, 500_000), group(2, 300_000)],
    goodsSubtotal: 800_000,
    shippingFee: 0,
    totalDiscount: 0,
    grandTotal: 800_000,
    appliedPlatformVoucher: null,
    paymentMethod: "ZALOPAY",
    totalItems: 2,
    totalOrders: 2,
    vibeCareFeePerOrder: 15_000,
  };

  const SHOP_VOUCHER = {
    id: 55,
    code: "SHOP1",
    label: "Giảm 20K",
    scope: "SHOP" as const,
    discountAmount: 20_000,
    status: "ACTIVE" as const,
  };

  const submitted = (paymentMethod: "COD" | "ZALOPAY") => ({
    orderCode: "ORD-1,ORD-2",
    status: "PENDING_PAYMENT",
    orderIds: [1, 2],
    orders: [],
    paymentMethod,
  });

  beforeEach(() => {
    mockUseCheckout.mockReturnValue({
      data: DATA,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    mockUseAvailableVouchers.mockImplementation(
      (scope: string, storeId?: number) => ({
        data: scope === "SHOP" && storeId === 1 ? [SHOP_VOUCHER] : [],
      }),
    );
  });

  afterEach(() => vi.unstubAllEnvs());

  const grandTotalText = () => screen.getByTestId("grand-total").textContent ?? "";
  const lastPayload = () => mockUseSubmitOrder.mutateAsync.mock.calls.at(-1)?.[0];

  it("cờ tắt: ẩn VibeCare, voucher sàn, ô ghi chú; tổng = tiền hàng (khớp BE)", () => {
    withWrapper(<CheckoutPageContent />);

    expect(screen.queryByTestId("checkout-vibecare-banner")).not.toBeInTheDocument();
    expect(screen.queryByTestId("checkout-vibemart-voucher-card")).not.toBeInTheDocument();
    expect(screen.queryByTestId("buyer-note-1")).not.toBeInTheDocument();
    expect(grandTotalText()).toMatch(/800\.000/);
  });

  it("cờ bật: hiện VibeCare (phí từ BE), voucher sàn, ô ghi chú", async () => {
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_PLATFORM_VOUCHER", "true");
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_BUYER_NOTE", "true");
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_VIBECARE", "true");
    const user = userEvent.setup();
    withWrapper(<CheckoutPageContent />);

    expect(screen.getByTestId("checkout-vibemart-voucher-card")).toBeInTheDocument();
    expect(screen.getByTestId("buyer-note-1")).toBeInTheDocument();
    await user.click(screen.getByTestId("vibecare-toggle"));
    // 800.000 + 2 đơn × 15.000
    expect(grandTotalText()).toMatch(/830\.000/);
  });

  it("cờ VibeCare bật nhưng BE chưa trả phí → vẫn ẩn", () => {
    vi.stubEnv("NEXT_PUBLIC_CHECKOUT_VIBECARE", "true");
    mockUseCheckout.mockReturnValue({
      data: { ...DATA, vibeCareFeePerOrder: 0 },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    withWrapper(<CheckoutPageContent />);
    expect(screen.queryByTestId("checkout-vibecare-banner")).not.toBeInTheDocument();
  });

  it("#24 áp voucher shop qua BE (storeId) → trừ vào tổng + gửi storeOrders voucher", async () => {
    mockUseApplyVoucher.mutateAsync.mockResolvedValue({
      applied: true,
      code: "SHOP1",
      discountAmount: 20_000,
      voucher: SHOP_VOUCHER,
    });
    mockUseSubmitOrder.mutateAsync.mockResolvedValue(submitted("ZALOPAY"));
    const user = userEvent.setup();
    withWrapper(<CheckoutPageContent />);

    await user.click(screen.getByTestId("choose-shop-voucher-1"));
    await user.click(screen.getByTestId("voucher-apply-SHOP1"));

    expect(mockUseApplyVoucher.mutateAsync).toHaveBeenCalledWith({
      voucherCode: "SHOP1",
      orderAmount: 500_000,
      storeId: 1,
    });
    expect(grandTotalText()).toMatch(/780\.000/);

    await user.click(screen.getByTestId("submit-order-button"));
    const sel = lastPayload().payload.shopSelections;
    expect(sel[0].shopVoucherCode).toBe("SHOP1");
    expect(sel[1].shopVoucherCode).toBeUndefined();
    expect(lastPayload().payload).not.toHaveProperty("platformVoucherCode");
  });

  it("#24 voucher shop có đơn tối thiểu > tạm tính của shop → bị khoá, không gọi BE", async () => {
    mockUseAvailableVouchers.mockImplementation(
      (scope: string, storeId?: number) => ({
        data:
          scope === "SHOP" && storeId === 1
            ? [{ ...SHOP_VOUCHER, minOrderValue: 600_000 }]
            : [],
      }),
    );
    const user = userEvent.setup();
    withWrapper(<CheckoutPageContent />);

    await user.click(screen.getByTestId("choose-shop-voucher-1"));
    const btn = screen.getByTestId("voucher-apply-SHOP1");
    expect(btn).toBeDisabled();
    // Shop 1 tạm tính 500.000₫ → thiếu 100.000₫.
    expect(screen.getByTestId("voucher-option-SHOP1")).toHaveTextContent(/100\.000/);
    await user.click(btn);
    expect(mockUseApplyVoucher.mutateAsync).not.toHaveBeenCalled();
  });

  it("đánh số đơn theo thứ tự shop (Đơn 1, Đơn 2)", () => {
    withWrapper(<CheckoutPageContent />);
    expect(screen.getByTestId("checkout-shop-card-1")).toHaveTextContent("Đơn 1 – Shop 1");
    expect(screen.getByTestId("checkout-shop-card-2")).toHaveTextContent("Đơn 2 – Shop 2");
  });

  it("#15b bấm đúp chỉ gọi đặt đơn 1 lần", async () => {
    let resolve: (v: unknown) => void = () => {};
    mockUseSubmitOrder.mutateAsync.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      }),
    );
    const user = userEvent.setup();
    withWrapper(<CheckoutPageContent />);

    const btn = screen.getByTestId("submit-order-button");
    await user.dblClick(btn);
    expect(mockUseSubmitOrder.mutateAsync).toHaveBeenCalledTimes(1);
    resolve(submitted("ZALOPAY"));
  });

  it("#15b thử lại sau lỗi dùng LẠI cùng Idempotency-Key", async () => {
    mockUseSubmitOrder.mutateAsync.mockRejectedValueOnce(
      new ApiError({ status: 500, code: "SERVER_ERROR", message: "x" }),
    );
    mockUseSubmitOrder.mutateAsync.mockResolvedValueOnce(submitted("ZALOPAY"));
    const user = userEvent.setup();
    withWrapper(<CheckoutPageContent />);

    await user.click(screen.getByTestId("submit-order-button"));
    await user.click(screen.getByTestId("submit-order-button"));

    const keys = mockUseSubmitOrder.mutateAsync.mock.calls.map((c) => c[0].idempotencyKey);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
  });

  it("#23 đặt đơn lỗi → toast theo error.<CODE>, không điều hướng", async () => {
    mockUseSubmitOrder.mutateAsync.mockRejectedValue(
      new ApiError({ status: 400, code: "ORDER_400_2", message: "x" }),
    );
    const user = userEvent.setup();
    withWrapper(<CheckoutPageContent />);

    await user.click(screen.getByTestId("submit-order-button"));

    expect(mockToastError).toHaveBeenCalledWith(
      "Số lượng tồn kho sản phẩm không đủ để đặt hàng",
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("#5 COD thành công → sang trang success", async () => {
    mockUseSubmitOrder.mutateAsync.mockResolvedValue(submitted("COD"));
    const user = userEvent.setup();
    withWrapper(<CheckoutPageContent />);

    await user.click(screen.getByTestId("payment-option-COD"));
    await user.click(screen.getByTestId("submit-order-button"));

    expect(lastPayload().payload.paymentMethod).toBe("COD");
    expect(mockPush).toHaveBeenCalledWith("/checkout/success?orderCode=ORD-1%2CORD-2");
  });

  it("#5 xác nhận COD lỗi → toast + sang danh sách đơn hàng", async () => {
    mockUseSubmitOrder.mutateAsync.mockRejectedValue(
      new CodConfirmationError("ORD-1", new Error("x")),
    );
    const user = userEvent.setup();
    withWrapper(<CheckoutPageContent />);

    await user.click(screen.getByTestId("submit-order-button"));

    expect(mockToastError).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith("/orders");
  });
});

describe("CheckoutPageContent — chỉ thanh toán item đã chọn (2026-12-17)", () => {
  it("truyền selectedItemIds xuống useCheckout", () => {
    mockUseCheckout.mockReturnValue({
      data: HAS_ITEMS,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    withWrapper(<CheckoutPageContent selectedItemIds={[11, 12]} />);
    expect(mockUseCheckout).toHaveBeenCalledWith(true, [11, 12]);
  });

  it("không có selectedItemIds -> useCheckout cả giỏ (null)", () => {
    mockUseCheckout.mockReturnValue({
      data: HAS_ITEMS,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    withWrapper(<CheckoutPageContent />);
    expect(mockUseCheckout).toHaveBeenCalledWith(true, null);
  });
});
