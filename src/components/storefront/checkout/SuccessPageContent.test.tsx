/**
 * Test SuccessPageContent – Batch E (2026-12-17) purchase-flow plan, #9.
 *
 *  - Thiếu orderCode → EmptyState (không render mock khi không bật mock mode).
 *  - ZaloPay chưa SUCCESS → chuyển về /checkout/qr (chỉ tin trạng thái BE, §8.5).
 *  - COD chỉ "thành công" khi đơn đã CONFIRMED; chưa → báo chưa xác nhận.
 */
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import viMessages from "@/../messages/vi.json";
import { adaptOrdersToSuccessView, type OrderResponse } from "@/features/orders/types";
import { SuccessPageContent } from "./SuccessPageContent";

const mockGetOrdersByCode = vi.fn();
const mockReplace = vi.fn();

vi.mock("@/features/orders/api", async () => {
  const actual = await vi.importActual<typeof import("@/features/orders/api")>(
    "@/features/orders/api",
  );
  return { ...actual, getOrdersByCode: (code: string) => mockGetOrdersByCode(code) };
});
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: mockReplace, back: vi.fn() }),
  usePathname: () => "/checkout/success",
  useSearchParams: () => new URLSearchParams(),
}));

function makeOrder(over: Partial<OrderResponse> = {}): OrderResponse {
  return {
    id: 11,
    orderCode: "FS-A",
    storeId: 1,
    storeName: "UTC Fashion",
    recipientName: "Trần Thị Đơn",
    recipientPhone: "0912345678",
    shippingAddressText: "12 Lê Lợi, Quận 1, TP. Hồ Chí Minh",
    subtotalAmount: 300000,
    voucherDiscountAmount: 0,
    totalAmount: 300000,
    status: "CONFIRMED",
    paymentMethod: "ZALOPAY",
    paymentStatus: "SUCCESS",
    expiresAt: null,
    items: [],
    ...over,
  };
}

function renderPage(orderCode?: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <SuccessPageContent orderCode={orderCode} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mockGetOrdersByCode.mockReset();
  mockReplace.mockReset();
});

describe("SuccessPageContent — Batch E #9", () => {
  it("shows EmptyState (not mock data) when orderCode is missing", () => {
    renderPage(undefined);
    expect(screen.getByText(viMessages.storefront.checkout.success.emptyTitle)).toBeInTheDocument();
    expect(screen.queryByTestId("success-module")).not.toBeInTheDocument();
    expect(mockGetOrdersByCode).not.toHaveBeenCalled();
  });

  it("redirects unpaid ZaloPay order back to the QR page", async () => {
    mockGetOrdersByCode.mockResolvedValue(
      adaptOrdersToSuccessView([
        makeOrder({ status: "PENDING_PAYMENT", paymentStatus: "PENDING" }),
      ]),
    );
    renderPage("FS-A");
    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/checkout/qr?orderCode=FS-A"),
    );
    expect(screen.queryByTestId("success-module")).not.toBeInTheDocument();
  });

  it("shows success for paid ZaloPay order with real address", async () => {
    mockGetOrdersByCode.mockResolvedValue(adaptOrdersToSuccessView([makeOrder()]));
    renderPage("FS-A");
    expect(await screen.findByTestId("success-module")).toBeInTheDocument();
    expect(screen.getByTestId("success-paid-badge-FS-A")).toHaveTextContent(
      viMessages.storefront.checkout.success.paidBadge,
    );
    expect(screen.getByText("Trần Thị Đơn")).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("links 'view order' to the numeric order id (detail route needs id)", async () => {
    mockGetOrdersByCode.mockResolvedValue(adaptOrdersToSuccessView([makeOrder()]));
    renderPage("FS-A");
    const link = await screen.findByTestId("success-view-orders-FS-A");
    expect(link).toHaveAttribute("href", "/orders/11");
  });

  it("shows COD success only when order is CONFIRMED", async () => {
    mockGetOrdersByCode.mockResolvedValue(
      adaptOrdersToSuccessView([makeOrder({ paymentMethod: "COD", paymentStatus: "PENDING" })]),
    );
    renderPage("FS-A");
    expect(await screen.findByTestId("success-module")).toBeInTheDocument();
    expect(screen.getByTestId("success-paid-badge-FS-A")).toHaveTextContent(
      viMessages.storefront.checkout.success.codBadge,
    );
    expect(
      screen.getByText(viMessages.storefront.checkout.success.paymentMethodCod),
    ).toBeInTheDocument();
  });

  it("does not claim success for COD order still PENDING_PAYMENT", async () => {
    mockGetOrdersByCode.mockResolvedValue(
      adaptOrdersToSuccessView([
        makeOrder({ paymentMethod: "COD", paymentStatus: "PENDING", status: "PENDING_PAYMENT" }),
      ]),
    );
    renderPage("FS-A");
    expect(
      await screen.findByText(viMessages.storefront.checkout.success.codPendingTitle),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: viMessages.storefront.checkout.success.goToOrders }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("success-module")).not.toBeInTheDocument();
  });
});
