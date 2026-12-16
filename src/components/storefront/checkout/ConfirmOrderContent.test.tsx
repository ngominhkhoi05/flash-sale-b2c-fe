/**
 * Test ConfirmOrderContent – Batch C (2026-12-16) purchase-flow plan.
 *
 * #3  không còn CREDIT_CARD / form nhập thẻ.
 * #4  COD → POST /orders/{id}/payment/cod cho từng đơn; lỗi → toast, không điều hướng.
 * #16 địa chỉ đọc từ field phẳng OrderResponse.
 * #17 địa chỉ read-only (không nút "Thay đổi").
 * #18 countdown theo expiresAt + offset giờ server; hết hạn → /checkout/expired;
 *     huỷ giữ chỗ qua ConfirmDialog → cancelReservation(orderCode).
 */
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import viMessages from "@/../messages/vi.json";
import type { OrderResponse } from "@/features/orders/types";
import { ApiError } from "@/lib/api/client";
import { ConfirmOrderContent } from "./ConfirmOrderContent";

const mockGetConfirmOrders = vi.fn();
const mockConfirmCod = vi.fn();
const mockCancelReservation = vi.fn();
const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();

vi.mock("@/features/orders/api", async () => {
  const actual = await vi.importActual<typeof import("@/features/orders/api")>(
    "@/features/orders/api",
  );
  return { ...actual, getConfirmOrders: (code: string) => mockGetConfirmOrders(code) };
});
vi.mock("@/features/checkout/payment.api", async () => {
  const actual = await vi.importActual<typeof import("@/features/checkout/payment.api")>(
    "@/features/checkout/payment.api",
  );
  return { ...actual, confirmCodPayment: (id: number) => mockConfirmCod(id) };
});
vi.mock("@/features/flash-sale/api", async () => {
  const actual = await vi.importActual<typeof import("@/features/flash-sale/api")>(
    "@/features/flash-sale/api",
  );
  return { ...actual, cancelReservation: (id: string) => mockCancelReservation(id) };
});
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  usePathname: () => "/checkout/confirm",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("sonner", () => ({
  toast: {
    error: (m: string) => mockToastError(m),
    success: (m: string) => mockToastSuccess(m),
  },
}));

const CLIENT_NOW = new Date("2026-12-16T10:00:00.000Z").getTime();

function makeOrder(over: Partial<OrderResponse> = {}): OrderResponse {
  return {
    id: 11,
    orderCode: "FS-261216-AAA",
    storeId: 1,
    storeName: "UTC Fashion",
    recipientName: "Trần Thị Đơn",
    recipientPhone: "0912345678",
    shippingAddressText: "12 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    subtotalAmount: 300000,
    voucherDiscountAmount: 0,
    totalAmount: 300000,
    status: "PENDING_PAYMENT",
    paymentMethod: null,
    paymentStatus: null,
    expiresAt: new Date(CLIENT_NOW + 5 * 60_000).toISOString(),
    items: [
      {
        id: 1,
        variantId: 7,
        flashSaleItemId: 3,
        productName: "Áo thun",
        variantName: "Đen / M",
        imageUrl: null,
        priceAtPurchase: 150000,
        quantity: 2,
        itemSubtotal: 300000,
      },
    ],
    ...over,
  };
}

function renderPage(orderCode = "FS-261216-AAA") {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <ConfirmOrderContent orderCode={orderCode} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date", "setInterval", "clearInterval"] });
  vi.setSystemTime(CLIENT_NOW);
  mockGetConfirmOrders.mockReset();
  mockConfirmCod.mockReset();
  mockCancelReservation.mockReset();
  mockPush.mockReset();
  mockReplace.mockReset();
  mockToastError.mockReset();
  mockToastSuccess.mockReset();
  mockGetConfirmOrders.mockResolvedValue({ orders: [makeOrder()], serverOffsetMs: 0 });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ConfirmOrderContent – Batch C", () => {
  it("#3 không render lựa chọn thẻ tín dụng hay input số thẻ/CVV", async () => {
    renderPage();
    await screen.findByText("Trần Thị Đơn");
    expect(screen.queryByText(/Thẻ Tín dụng/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/4111/)).not.toBeInTheDocument();
    expect(screen.queryByText(/CVV/i)).not.toBeInTheDocument();
  });

  it("tóm tắt hiển thị phí vận chuyển, giảm giá voucher sàn và phí VibeCare từ BE", async () => {
    mockGetConfirmOrders.mockResolvedValue({
      orders: [
        makeOrder({
          subtotalAmount: 100000,
          shippingFee: 30000,
          platformVoucherDiscountAmount: 10000,
          vibeCareFeeAmount: 5000,
          totalAmount: 125000,
        }),
      ],
      serverOffsetMs: 0,
    });
    renderPage();
    await screen.findByText("Trần Thị Đơn");
    const row = (label: string) => screen.getByText(label).closest("div");
    expect(row("Phí vận chuyển")).toHaveTextContent("30.000");
    expect(row("Giảm giá voucher sàn")).toHaveTextContent("-10.000");
    expect(row("Phí VibeCare")).toHaveTextContent("5.000");
    expect(row("Tổng thanh toán")).toHaveTextContent("125.000");
  });

  it("tóm tắt ẩn dòng voucher sàn / VibeCare khi BE trả 0 hoặc null", async () => {
    renderPage();
    await screen.findByText("Trần Thị Đơn");
    expect(screen.getByText("Phí vận chuyển")).toBeInTheDocument();
    expect(screen.queryByText("Giảm giá voucher sàn")).not.toBeInTheDocument();
    expect(screen.queryByText("Phí VibeCare")).not.toBeInTheDocument();
  });

  it("#16/#17 hiển thị địa chỉ phẳng của đơn, read-only (không có nút Thay đổi)", async () => {
    renderPage();
    expect(await screen.findByText("Trần Thị Đơn")).toBeInTheDocument();
    expect(screen.getByText(/0912345678/)).toBeInTheDocument();
    expect(screen.getByText(/12 Lê Lợi, Phường Bến Nghé/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Thay đổi/ })).not.toBeInTheDocument();
  });

  it("#4 COD gọi confirmCodPayment cho từng đơn rồi sang /checkout/success", async () => {
    mockGetConfirmOrders.mockResolvedValue({
      orders: [makeOrder(), makeOrder({ id: 12, orderCode: "FS-261216-BBB" })],
      serverOffsetMs: 0,
    });
    mockConfirmCod.mockResolvedValue({ status: "PENDING" });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPage("FS-261216-AAA,FS-261216-BBB");

    await user.click(await screen.findByRole("button", { name: /Thanh toán khi nhận hàng/ }));
    await user.click(screen.getByRole("button", { name: /Xác nhận đặt hàng/ }));

    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    expect(mockConfirmCod).toHaveBeenCalledWith(11);
    expect(mockConfirmCod).toHaveBeenCalledWith(12);
    expect(mockPush).toHaveBeenCalledWith(
      "/checkout/success?orderCode=FS-261216-AAA%2CFS-261216-BBB",
    );
  });

  it("#4 COD lỗi → toast lỗi, không điều hướng", async () => {
    mockConfirmCod.mockRejectedValue(
      new ApiError({ status: 409, code: "ORDER_INVALID_STATUS_TRANSITION", message: "x" }),
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPage();

    await user.click(await screen.findByRole("button", { name: /Thanh toán khi nhận hàng/ }));
    await user.click(screen.getByRole("button", { name: /Xác nhận đặt hàng/ }));

    await waitFor(() => expect(mockToastError).toHaveBeenCalled());
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("ZaloPay (mặc định) → sang trang QR, không gọi COD", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPage();

    await user.click(await screen.findByRole("button", { name: /Thanh toán qua ZaloPay/ }));

    expect(mockPush).toHaveBeenCalledWith("/checkout/qr?orderCode=FS-261216-AAA");
    expect(mockConfirmCod).not.toHaveBeenCalled();
  });

  it("#18 countdown trừ offset giờ server", async () => {
    // Server nhanh hơn client 60s; expiresAt = client + 90s → còn 30s theo giờ server.
    mockGetConfirmOrders.mockResolvedValue({
      orders: [makeOrder({ expiresAt: new Date(CLIENT_NOW + 90_000).toISOString() })],
      serverOffsetMs: 60_000,
    });
    renderPage();

    expect(await screen.findByText("00:00:30")).toBeInTheDocument();
  });

  it("#18 hết hạn giữ chỗ → chuyển /checkout/expired?orderCode=", async () => {
    mockGetConfirmOrders.mockResolvedValue({
      orders: [makeOrder({ expiresAt: new Date(CLIENT_NOW + 2_000).toISOString() })],
      serverOffsetMs: 0,
    });
    renderPage();
    await screen.findByText("Trần Thị Đơn");

    await act(async () => {
      vi.advanceTimersByTime(3_000);
    });

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/checkout/expired?orderCode=FS-261216-AAA"),
    );
  });

  it("#18 huỷ giữ chỗ: mở dialog xác nhận rồi gọi cancelReservation(orderCode)", async () => {
    mockCancelReservation.mockResolvedValue({ success: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderPage();

    await user.click(await screen.findByRole("button", { name: /Huỷ giữ chỗ/ }));
    expect(mockCancelReservation).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("dialog");
    await user.click(
      Array.from(dialog.querySelectorAll("button")).find((b) =>
        /Huỷ giữ chỗ/.test(b.textContent ?? ""),
      ) as HTMLButtonElement,
    );

    await waitFor(() => expect(mockCancelReservation).toHaveBeenCalledWith("FS-261216-AAA"));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/flash-sale"));
  });

  it("lỗi tải đơn → ErrorState có nút Thử lại", async () => {
    mockGetConfirmOrders.mockRejectedValue(new Error("boom"));
    renderPage();
    expect(await screen.findByRole("button", { name: /Thử lại/ })).toBeInTheDocument();
  });
});
