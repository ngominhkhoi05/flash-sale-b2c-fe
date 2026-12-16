/**
 * Batch E (2026-12-17) purchase-flow plan — helper thuần cho trang QR + Success.
 *
 * #9   adaptOrdersToSuccessView đọc địa chỉ từ field phẳng OrderResponse;
 *      resolveSuccessGate: ZaloPay chưa SUCCESS → về QR; COD chỉ OK khi đã CONFIRMED+.
 * #19  resolveQrPaymentState: SUCCESS / FAILED / hết hạn theo giờ server.
 * #21  đơn nhiều shop: trả về đơn chưa thanh toán đầu tiên + danh sách id chưa trả.
 */
import { describe, expect, it } from "vitest";
import {
  adaptOrdersToSuccessView,
  resolveQrPaymentState,
  resolveSuccessGate,
  type OrderResponse,
  type OrderSuccessRow,
} from "./types";

const NOW = new Date("2026-12-17T10:00:00.000Z").getTime();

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
    status: "PENDING_PAYMENT",
    paymentMethod: "ZALOPAY",
    paymentStatus: "PENDING",
    expiresAt: new Date(NOW + 5 * 60_000).toISOString(),
    items: [],
    ...over,
  };
}

describe("adaptOrdersToSuccessView", () => {
  it("maps address from flat OrderResponse fields", () => {
    const view = adaptOrdersToSuccessView([makeOrder()]);
    expect(view.address).toEqual({
      recipientName: "Trần Thị Đơn",
      phone: "0912345678",
      fullAddress: "12 Lê Lợi, Quận 1, TP. Hồ Chí Minh",
    });
  });

  it("keeps order status and payment method per row", () => {
    const view = adaptOrdersToSuccessView([
      makeOrder({ paymentMethod: "COD", status: "CONFIRMED" }),
    ]);
    expect(view.orders[0]).toMatchObject({
      paymentMethod: "COD",
      status: "CONFIRMED",
      amount: 300000,
    });
  });
});

describe("resolveQrPaymentState", () => {
  it("returns empty when there is no order", () => {
    expect(resolveQrPaymentState([], NOW)).toEqual({ kind: "empty" });
  });

  it("returns success when every order is paid", () => {
    const orders = [
      makeOrder({ paymentStatus: "SUCCESS", status: "CONFIRMED" }),
      makeOrder({ id: 12, orderCode: "TZ-B", paymentStatus: "SUCCESS", status: "CONFIRMED" }),
    ];
    expect(resolveQrPaymentState(orders, NOW)).toEqual({ kind: "success" });
  });

  it("returns failed with the failed order code", () => {
    const orders = [makeOrder(), makeOrder({ id: 12, orderCode: "TZ-B", paymentStatus: "FAILED" })];
    expect(resolveQrPaymentState(orders, NOW)).toEqual({ kind: "failed", orderCode: "TZ-B" });
  });

  it("returns expired when server time passed expiresAt of an unpaid order", () => {
    const orders = [makeOrder({ expiresAt: new Date(NOW - 1).toISOString() })];
    expect(resolveQrPaymentState(orders, NOW)).toEqual({ kind: "expired", orderCode: "FS-A" });
  });

  it("returns expired when BE already cancelled the order on timeout", () => {
    const orders = [makeOrder({ status: "CANCELLED_TIMEOUT" })];
    expect(resolveQrPaymentState(orders, NOW)).toEqual({ kind: "expired", orderCode: "FS-A" });
  });

  it("returns the first unpaid order for sequential payment", () => {
    const orders = [
      makeOrder({ paymentStatus: "SUCCESS", status: "CONFIRMED" }),
      makeOrder({ id: 12, orderCode: "TZ-B" }),
      makeOrder({ id: 13, orderCode: "TZ-C" }),
    ];
    const state = resolveQrPaymentState(orders, NOW);
    expect(state).toMatchObject({
      kind: "pending",
      current: { orderCode: "TZ-B" },
      position: 2,
      total: 3,
      unpaidOrderIds: [12, 13],
    });
  });
});

describe("resolveSuccessGate", () => {
  const row = (over: Partial<OrderSuccessRow> = {}): OrderSuccessRow => ({
    orderCode: "FS-A",
    storeId: 1,
    storeName: "UTC Fashion",
    amount: 300000,
    paymentStatus: "SUCCESS",
    paymentMethod: "ZALOPAY",
    status: "CONFIRMED",
    ...over,
  });

  it("is ok when ZaloPay orders are paid", () => {
    expect(resolveSuccessGate([row()])).toBe("ok");
  });

  it("asks to pay when a ZaloPay order is not SUCCESS", () => {
    expect(resolveSuccessGate([row({ paymentStatus: "PENDING", status: "PENDING_PAYMENT" })])).toBe(
      "awaitingPayment",
    );
  });

  it("is ok for COD only when order is confirmed", () => {
    expect(resolveSuccessGate([row({ paymentMethod: "COD", paymentStatus: "PENDING" })])).toBe("ok");
  });

  it("flags COD order still waiting for confirmation", () => {
    expect(
      resolveSuccessGate([
        row({ paymentMethod: "COD", paymentStatus: "PENDING", status: "PENDING_PAYMENT" }),
      ]),
    ).toBe("codNotConfirmed");
  });
});
