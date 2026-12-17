/**
 * Test QrPaymentPageContent – Batch E (2026-12-17) purchase-flow plan.
 *
 * #8   loading / lỗi / thiếu mã không render QR mock.
 * #19  FAILED → /checkout/failed; hết expiresAt (giờ server) → /checkout/expired;
 *      polling dừng khi terminal.
 * #20  qrCodeUrl rỗng → báo chưa có QR (không hiển thị QR trống).
 * #21  giỏ nhiều shop: QR lần lượt từng đơn (`/qr` 1 mã); COD theo từng orderId;
 *      "Tôi đã hoàn tất" query ZaloPay theo orderId của đơn đang trả.
 */
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import viMessages from "@/../messages/vi.json";
import type { OrderResponse } from "@/features/orders/types";
import type { QrOrderDetail } from "@/features/checkout/types";
import { QrPaymentPageContent } from "./QrPaymentPageContent";

const mockGetConfirmOrders = vi.fn();
const mockGetOrderForQr = vi.fn();
const mockConfirmCod = vi.fn();
const mockQueryZaloPay = vi.fn();
const mockReplace = vi.fn();
const mockToastInfo = vi.fn();
const mockToastError = vi.fn();

vi.mock("@/features/orders/api", async () => {
  const actual = await vi.importActual<typeof import("@/features/orders/api")>(
    "@/features/orders/api",
  );
  return { ...actual, getConfirmOrders: (code: string) => mockGetConfirmOrders(code) };
});
vi.mock("@/features/checkout/api", async () => {
  const actual = await vi.importActual<typeof import("@/features/checkout/api")>(
    "@/features/checkout/api",
  );
  return { ...actual, getOrderForQr: (code: string) => mockGetOrderForQr(code) };
});
vi.mock("@/features/checkout/payment.api", async () => {
  const actual = await vi.importActual<typeof import("@/features/checkout/payment.api")>(
    "@/features/checkout/payment.api",
  );
  return {
    ...actual,
    confirmCodPayment: (id: number) => mockConfirmCod(id),
    queryZaloPayPayment: (id: number) => mockQueryZaloPay(id),
  };
});
vi.mock("@/hooks/useFlashSaleWs", () => ({ useFlashSaleWs: () => undefined }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: mockReplace, back: vi.fn() }),
  usePathname: () => "/checkout/qr",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    info: (m: string) => mockToastInfo(m),
    error: (m: string) => mockToastError(m),
  },
}));

const T = new Date("2026-12-17T10:00:00.000Z").getTime();
const qrT = viMessages.storefront.checkout.qrPayment;

function makeOrder(over: Partial<OrderResponse> = {}): OrderResponse {
  return {
    id: 11,
    orderCode: "FS-A",
    storeId: 1,
    storeName: "UTC Fashion",
    recipientName: "Trần Thị Đơn",
    recipientPhone: "0912345678",
    shippingAddressText: "12 Lê Lợi",
    subtotalAmount: 300000,
    voucherDiscountAmount: 0,
    totalAmount: 300000,
    status: "PENDING_PAYMENT",
    paymentMethod: "ZALOPAY",
    paymentStatus: "PENDING",
    expiresAt: new Date(T + 5 * 60_000).toISOString(),
    items: [],
    ...over,
  };
}

function makeQr(over: Partial<QrOrderDetail> = {}): QrOrderDetail {
  return {
    orderId: 11,
    orderCode: "FS-A",
    paymentStatus: "PENDING",
    qrCodeUrl: "data:image/png;base64,REAL",
    expiresAt: new Date(T + 5 * 60_000).toISOString(),
    amount: 300000,
    shopOrders: [
      { orderId: 11, storeId: 1, storeName: "UTC Fashion", orderCode: "FS-A", amount: 300000, itemSummary: "Áo thun" },
    ],
    ...over,
  };
}

function renderPage(orderCode?: string) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <QrPaymentPageContent orderCode={orderCode} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date", "setInterval", "clearInterval"] });
  vi.setSystemTime(T);
  for (const m of [mockGetConfirmOrders, mockGetOrderForQr, mockConfirmCod, mockQueryZaloPay, mockReplace, mockToastInfo, mockToastError]) {
    m.mockReset();
  }
  mockGetConfirmOrders.mockResolvedValue({ orders: [makeOrder()], serverOffsetMs: 0 });
  mockGetOrderForQr.mockResolvedValue(makeQr());
  mockQueryZaloPay.mockResolvedValue({ orderId: 11, orderCode: "FS-A", status: "PENDING" });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("QrPaymentPageContent — #8 no mock fallback", () => {
  it("shows missing-code state without fetching when orderCode is absent", () => {
    renderPage(undefined);
    expect(screen.getByText(qrT.missingCodeTitle)).toBeInTheDocument();
    // Nút dẫn sang trang Đơn hàng → nhãn phải nói đúng việc đó, không phải "Thử lại".
    expect(screen.getByRole("button", { name: qrT.goToOrders })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Thử lại" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("qr-payment-module")).not.toBeInTheDocument();
    expect(mockGetConfirmOrders).not.toHaveBeenCalled();
  });

  it("shows skeleton (no mock QR) while loading", () => {
    mockGetConfirmOrders.mockReturnValue(new Promise(() => {}));
    renderPage("FS-A");
    expect(screen.getByTestId("qr-loading")).toBeInTheDocument();
    expect(screen.queryByTestId("qr-image")).not.toBeInTheDocument();
  });

  it("shows ErrorState (no mock QR) when loading fails", async () => {
    mockGetConfirmOrders.mockRejectedValue(new Error("network"));
    renderPage("FS-A");
    expect(await screen.findByText(qrT.loadErrorTitle)).toBeInTheDocument();
    expect(screen.queryByTestId("qr-image")).not.toBeInTheDocument();
  });

  it("keeps ErrorState and stops polling when order code is unknown (404)", async () => {
    mockGetConfirmOrders.mockRejectedValue(new Error("404 ORDER_NOT_FOUND"));
    renderPage("FAKE-000");
    expect(await screen.findByText(qrT.loadErrorTitle)).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.getByText(qrT.loadErrorTitle)).toBeInTheDocument();
    expect(screen.queryByTestId("qr-loading")).not.toBeInTheDocument();
    expect(mockGetConfirmOrders).toHaveBeenCalledTimes(1);
  });

  it("renders QR from backend for the pending order", async () => {
    renderPage("FS-A");
    const img = (await screen.findByTestId("qr-image")) as HTMLImageElement;
    expect(img.src).toBe("data:image/png;base64,REAL");
    expect(mockGetOrderForQr).toHaveBeenCalledWith("FS-A");
  });
});

describe("QrPaymentPageContent — #19 terminal states", () => {
  it("redirects to failed page when payment FAILED", async () => {
    mockGetConfirmOrders.mockResolvedValue({
      orders: [makeOrder({ paymentStatus: "FAILED" })],
      serverOffsetMs: 0,
    });
    renderPage("FS-A");
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/checkout/failed?orderCode=FS-A"),
    );
  });

  it("redirects to expired page using server time offset", async () => {
    mockGetConfirmOrders.mockResolvedValue({
      orders: [makeOrder({ expiresAt: new Date(T + 30_000).toISOString() })],
      serverOffsetMs: 60_000,
    });
    renderPage("FS-A");
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/checkout/expired?orderCode=FS-A"),
    );
  });

  it("redirects to success page when every order is paid", async () => {
    mockGetConfirmOrders.mockResolvedValue({
      orders: [
        makeOrder({ paymentStatus: "SUCCESS", status: "CONFIRMED" }),
        makeOrder({ id: 12, orderCode: "TZ-B", paymentStatus: "SUCCESS", status: "CONFIRMED" }),
      ],
      serverOffsetMs: 0,
    });
    renderPage("FS-A,TZ-B");
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith(
        `/checkout/success?orderCode=${encodeURIComponent("FS-A,TZ-B")}`,
      ),
    );
  });

  it("keeps polling every 3s while pending", async () => {
    renderPage("FS-A");
    await screen.findByTestId("qr-image");
    await act(async () => {
      vi.advanceTimersByTime(3_100);
    });
    await waitFor(() => expect(mockGetConfirmOrders.mock.calls.length).toBeGreaterThanOrEqual(2));
  });

  it("stops polling once payment is terminal", async () => {
    mockGetConfirmOrders.mockResolvedValue({
      orders: [makeOrder({ paymentStatus: "FAILED" })],
      serverOffsetMs: 0,
    });
    renderPage("FS-A");
    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
    await act(async () => {
      vi.advanceTimersByTime(10_000);
    });
    expect(mockGetConfirmOrders).toHaveBeenCalledTimes(1);
  });
});

describe("QrPaymentPageContent — #20 / #21", () => {
  it("shows QR-unavailable state when backend returns empty qrCodeUrl", async () => {
    mockGetOrderForQr.mockResolvedValue(makeQr({ qrCodeUrl: "" }));
    renderPage("FS-A");
    expect(await screen.findByText(qrT.qrUnavailableTitle)).toBeInTheDocument();
    expect(screen.queryByTestId("qr-image")).not.toBeInTheDocument();
  });

  it("pays multi-shop orders one by one (QR of the first unpaid order)", async () => {
    mockGetConfirmOrders.mockResolvedValue({
      orders: [
        makeOrder({ paymentStatus: "SUCCESS", status: "CONFIRMED" }),
        makeOrder({ id: 12, orderCode: "TZ-B" }),
      ],
      serverOffsetMs: 0,
    });
    mockGetOrderForQr.mockResolvedValue(makeQr({ orderId: 12, orderCode: "TZ-B" }));
    renderPage("FS-A,TZ-B");
    expect(await screen.findByTestId("qr-order-progress")).toHaveTextContent("Đơn 2/2");
    expect(mockGetOrderForQr).toHaveBeenCalledWith("TZ-B");
    expect(mockGetOrderForQr).not.toHaveBeenCalledWith("FS-A,TZ-B");
  });

  it("confirms COD for every unpaid order by id, then goes to success", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockGetConfirmOrders.mockResolvedValue({
      orders: [makeOrder(), makeOrder({ id: 12, orderCode: "TZ-B" })],
      serverOffsetMs: 0,
    });
    mockConfirmCod.mockResolvedValue({ status: "PENDING" });
    renderPage("FS-A,TZ-B");
    await user.click(await screen.findByTestId("qr-cod-button"));
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith(
        `/checkout/success?orderCode=${encodeURIComponent("FS-A,TZ-B")}`,
      ),
    );
    expect(mockConfirmCod).toHaveBeenCalledWith(11);
    expect(mockConfirmCod).toHaveBeenCalledWith(12);
  });

  it("queries ZaloPay by orderId of the current order on 'completed'", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockQueryZaloPay.mockResolvedValue({ orderId: 11, orderCode: "FS-A", status: "PENDING" });
    renderPage("FS-A");
    await user.click(await screen.findByTestId("qr-completed-button"));
    await waitFor(() => expect(mockQueryZaloPay).toHaveBeenCalledWith(11));
    await waitFor(() => expect(mockToastInfo).toHaveBeenCalledWith(qrT.pendingConfirmation));
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

describe("QrPaymentPageContent — tự đồng bộ ZaloPay (callback không tới BE)", () => {
  it("auto-queries ZaloPay without any click and goes to success once paid", async () => {
    renderPage("FS-A");
    await screen.findByTestId("qr-image");
    await waitFor(() => expect(mockQueryZaloPay).toHaveBeenCalledWith(11));
    expect(mockReplace).not.toHaveBeenCalled();

    // Người dùng trả trên app ZaloPay: BE query thấy SUCCESS và xác nhận đơn.
    mockQueryZaloPay.mockResolvedValue({ orderId: 11, orderCode: "FS-A", status: "SUCCESS" });
    mockGetConfirmOrders.mockResolvedValue({
      orders: [makeOrder({ status: "CONFIRMED", paymentStatus: "SUCCESS" })],
      serverOffsetMs: 0,
    });
    await act(async () => {
      vi.advanceTimersByTime(5_100);
    });
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith(
        `/checkout/success?orderCode=${encodeURIComponent("FS-A")}`,
      ),
    );
  });

  it("refetches order status right after ZaloPay reports SUCCESS", async () => {
    mockQueryZaloPay.mockResolvedValue({ orderId: 11, orderCode: "FS-A", status: "SUCCESS" });
    renderPage("FS-A");
    await waitFor(() => expect(mockQueryZaloPay).toHaveBeenCalledWith(11));
    // Không đợi chu kỳ polling 3s: SUCCESS → refetch trạng thái đơn ngay.
    await waitFor(() => expect(mockGetConfirmOrders.mock.calls.length).toBeGreaterThanOrEqual(2));
  });

  it("does not query ZaloPay before the QR (payment) is loaded", async () => {
    mockGetOrderForQr.mockReturnValue(new Promise(() => {}));
    renderPage("FS-A");
    await screen.findByTestId("qr-loading");
    await act(async () => {
      vi.advanceTimersByTime(12_000);
    });
    expect(mockQueryZaloPay).not.toHaveBeenCalled();
  });

  it("does not query ZaloPay once the order is terminal", async () => {
    mockGetConfirmOrders.mockResolvedValue({
      orders: [makeOrder({ paymentStatus: "FAILED" })],
      serverOffsetMs: 0,
    });
    renderPage("FS-A");
    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
    await act(async () => {
      vi.advanceTimersByTime(12_000);
    });
    expect(mockQueryZaloPay).not.toHaveBeenCalled();
  });
});
