/**
 * applyVoucher test — RED tests viết TRƯỚC khi sửa code
 * (rule testing-required.mdc: TDD bắt buộc).
 *
 * Coverage:
 * - M.1: applyVoucher request body dùng { code, subtotalAmount }
 *   (thay vì { orderAmount, voucherCode, storeId? })
 * - M.2: applyVoucher response adapt từ VoucherCalculationResponse mới
 *   (thay vì BackendVoucherCalculation cũ có full voucher object)
 * - M.3: BackendCartResponse có totalAmount + grandTotal (từ Swagger 2026-10-17)
 * - M.4: BackendCartItem có stockQuantity
 */
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { applyVoucher, submitOrder } from "./api";
import { apiFetch } from "@/lib/api";

// Mock apiFetch module-level
vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
  ApiError: class ApiError extends Error {
    readonly status: number;
    readonly code: string;
    constructor(params: { code: string; message: string; status: number }) {
      super(params.message);
      this.name = "ApiError";
      this.code = params.code;
      this.status = params.status;
    }
  },
}));

const mockApiFetch = vi.mocked(apiFetch);

describe("applyVoucher", () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ── M.1: Request body phải match Swagger mới ────────────────────────
  it("sends { code, subtotalAmount } in request body (M.1)", async () => {
    mockApiFetch.mockResolvedValue({
      voucherId: 5,
      code: "VIBE10",
      discountAmount: 10000,
      finalAmount: 990000,
    });

    await applyVoucher({
      voucherCode: "VIBE10",
      orderAmount: 1_000_000,
    });

    expect(mockApiFetch).toHaveBeenCalledWith(
      "/api/v1/vouchers/apply",
      expect.objectContaining({
        method: "POST",
        json: {
          code: "VIBE10",
          subtotalAmount: 1_000_000,
        },
      }),
    );
  });

  it("includes storeId in request when provided (M.1)", async () => {
    mockApiFetch.mockResolvedValue({
      voucherId: 7,
      code: "SHOP5",
      discountAmount: 5000,
      finalAmount: 95_000,
    });

    await applyVoucher({
      voucherCode: "SHOP5",
      orderAmount: 100_000,
      storeId: 3,
    });

    expect(mockApiFetch).toHaveBeenCalledWith(
      "/api/v1/vouchers/apply",
      expect.objectContaining({
        json: {
          code: "SHOP5",
          subtotalAmount: 100_000,
          storeId: 3,
        },
      }),
    );
  });

  it("does NOT include storeId when not provided", async () => {
    mockApiFetch.mockResolvedValue({
      voucherId: 1,
      code: "VIBE10",
      discountAmount: 0,
      finalAmount: 1_000_000,
    });

    await applyVoucher({
      voucherCode: "VIBE10",
      orderAmount: 1_000_000,
    });

    const callArgs = mockApiFetch.mock.calls[0]?.[1] as
      | { json?: Record<string, unknown> }
      | undefined;
    expect(callArgs?.json).not.toHaveProperty("storeId");
  });

  // ── M.2: Response phải adapt từ VoucherCalculationResponse mới ──────
  it("returns applied=true with adapted Voucher when BE response has discountAmount > 0 (M.2)", async () => {
    // BE trả ApiResponse<VoucherCalculationResponse> đã được apiFetch unwrap
    mockApiFetch.mockResolvedValue({
      voucherId: 5,
      code: "VIBE10",
      discountAmount: 10000,
      finalAmount: 990_000,
    });

    const result = await applyVoucher({
      voucherCode: "VIBE10",
      orderAmount: 1_000_000,
    });

    expect(result).toMatchObject({
      applied: true,
      voucherId: 5,
      code: "VIBE10",
      discountAmount: 10_000,
      finalAmount: 990_000,
      // Backward-compat fields cho caller:
      totalDiscount: 10_000,
      grandTotal: 990_000,
    });
    // Backward-compat: trả stub Voucher với id = voucherId, code = code
    expect(result.voucher).toMatchObject({
      id: 5,
      code: "VIBE10",
    });
  });

  it("returns applied=false when BE response has discountAmount=0 (M.2)", async () => {
    mockApiFetch.mockResolvedValue({
      voucherId: 99,
      code: "INACTIVE",
      discountAmount: 0,
      finalAmount: 1_000_000, // finalAmount = subtotalAmount khi không áp được
    });

    const result = await applyVoucher({
      voucherCode: "INACTIVE",
      orderAmount: 1_000_000,
    });

    expect(result.applied).toBe(false);
    expect(result.discountAmount).toBe(0);
  });

  it("propagates BE error as ApiError", async () => {
    const { ApiError } = await import("@/lib/api");
    mockApiFetch.mockRejectedValue(
      new ApiError({
        code: "VOUCHER_NOT_FOUND",
        message: "Mã không tồn tại",
        status: 404,
      }),
    );

    await expect(
      applyVoucher({
        voucherCode: "GHOST",
        orderAmount: 100_000,
      }),
    ).rejects.toThrow("Mã không tồn tại");
  });

  // ── Smoke: input field names từ caller (voucherCode, orderAmount) ──
  it("accepts { voucherCode, orderAmount } from caller (backward compat)", async () => {
    mockApiFetch.mockResolvedValue({
      voucherId: 1,
      code: "VIBE10",
      discountAmount: 10_000,
      finalAmount: 990_000,
    });

    // Caller vẫn dùng input field cũ — FE layer tự map sang Swagger mới
    await applyVoucher({
      voucherCode: "VIBE10",
      orderAmount: 1_000_000,
    });

    // Verify request body dùng key mới (M.1)
    const callArgs = mockApiFetch.mock.calls[0]?.[1] as
      | { json?: { code?: string; subtotalAmount?: number } }
      | undefined;
    expect(callArgs?.json?.code).toBe("VIBE10");
    expect(callArgs?.json?.subtotalAmount).toBe(1_000_000);
  });
});

// ── M.3 + M.4: Cart response shape ──────────────────────────────────────

import { getCheckout } from "./api";
import type { BackendCartItem, BackendCartResponse } from "./api";

describe("getCheckout — cart shape (M.3 + M.4)", () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  const MOCK_BE_CART_RESPONSE: BackendCartResponse = {
    // ── M.3 + 2026-10-18: BE Swagger thật trả field tên `storeSubtotal`
    //    (KHÔNG phải `shopSubtotal`). Đây là root cause của "giá = 0"
    //    ở trang /checkout.
    //    Test RED này khóa field name theo Swagger để FE không lệch nữa.
    id: 1,
    userId: 5,
    storeGroups: [
      {
        storeId: 2,
        storeName: "Shop ABC",
        estimatedDeliveryLabel: "Ngày mai",
        shippingMethodLabel: "Tiết kiệm",
        shippingFee: 30_000,
        items: [
          {
            id: 11,
            variantId: 42,
            productId: 100,
            productName: "Áo thun",
            variantName: "Đen, M",
            imageUrl: "https://example.com/img.jpg",
            price: 99_000,
            quantity: 2,
            itemSubtotal: 198_000,
            // ── M.4: field mới từ Swagger 2026-10-17 ──
            stockQuantity: 50,
          } satisfies BackendCartItem,
        ],
        storeSubtotal: 198_000, // ← BE Swagger field name
      },
    ],
    subtotal: 198_000,
    totalShippingFee: 30_000,
    totalItems: 2,
    // ── M.3: field mới từ Swagger 2026-10-17 ──
    totalAmount: 228_000, // = subtotal + totalShippingFee
    grandTotal: 228_000, // chưa có discount
  };

  it("uses cart.grandTotal from BE when present (M.3)", async () => {
    mockApiFetch.mockImplementation(async (url: string) => {
      if (url === "/api/v1/cart") return MOCK_BE_CART_RESPONSE;
      if (url === "/api/v1/users/addresses") return [];
      return null;
    });

    const checkout = await getCheckout();
    // grandTotal từ BE = 228_000 (bao gồm ship, chưa discount)
    expect(checkout.grandTotal).toBe(228_000);
    expect(checkout.goodsSubtotal).toBe(198_000);
    expect(checkout.shippingFee).toBe(30_000);
  });

  it("reads storeSubtotal from BE and maps to shopGroups[].shopSubtotal (Bug #1 fix)", async () => {
    // BE Swagger 2026-10-18: CartStoreGroupResponse.storeSubtotal
    // FE phải map sang domain CheckoutShopGroup.shopSubtotal.
    // Trước fix: FE đọc g.shopSubtotal (undefined) → subtotal=0.
    mockApiFetch.mockImplementation(async (url: string) => {
      if (url === "/api/v1/cart") return MOCK_BE_CART_RESPONSE;
      if (url === "/api/v1/users/addresses") return [];
      return null;
    });

    const checkout = await getCheckout();

    // Mỗi shopGroup phải có shopSubtotal = 198_000 từ BE.storeSubtotal
    expect(checkout.shopGroups).toHaveLength(1);
    expect(checkout.shopGroups[0]?.shopSubtotal).toBe(198_000);
    expect(checkout.shopGroups[0]?.shippingFee).toBe(30_000);
  });

  it("falls back to local calculation when BE response lacks grandTotal (backward compat)", async () => {
    const CART_WITHOUT_GRAND_TOTAL: BackendCartResponse = {
      ...MOCK_BE_CART_RESPONSE,
      totalAmount: undefined,
      grandTotal: undefined,
    };
    mockApiFetch.mockImplementation(async (url: string) => {
      if (url === "/api/v1/cart") return CART_WITHOUT_GRAND_TOTAL;
      if (url === "/api/v1/users/addresses") return [];
      return null;
    });

    const checkout = await getCheckout();
    // Fallback: grandTotal = goodsSubtotal + shippingFee - totalDiscount
    // = 198_000 + 30_000 - 0 = 228_000
    expect(checkout.grandTotal).toBe(228_000);
  });

  it("accepts BackendCartItem with stockQuantity field (M.4 type-shape)", () => {
    // Verify type-level: BackendCartItem accept stockQuantity
    const item: BackendCartItem = {
      id: 1,
      variantId: 1,
      productId: 1,
      productName: "Test",
      variantName: "Default",
      imageUrl: "https://x",
      price: 100,
      quantity: 1,
      itemSubtotal: 100,
      stockQuantity: 10, // M.4 — phải có field này
    };
    expect(item.stockQuantity).toBe(10);
  });
});

// ── Bug #2 (2026-10-18): submitOrder body phải chứa items[] ────────────

describe("submitOrder — items[] in CheckoutStoreOrderRequest (Bug #2)", () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("sends items[{ variantId, quantity }] for each storeOrder (Bug #2 RED)", async () => {
    // BE Swagger 2026-10-18: CheckoutStoreOrderRequest REQUIRED items[]
    // Trước fix: FE chỉ gửi { storeId, voucherCode } → BE trả 400.
    mockApiFetch.mockResolvedValue([
      {
        id: 1,
        orderCode: "FS-261018-ABCD",
        storeId: 2,
        storeName: "Shop ABC",
        status: "PENDING_PAYMENT",
        paymentStatus: "PENDING",
        items: [],
        subtotal: 198_000,
        shippingFee: 30_000,
        discountAmount: 0,
        totalAmount: 228_000,
      },
    ]);

    await submitOrder(
      {
        addressId: 10,
        paymentMethod: "ZALOPAY",
        platformVoucherCode: "VIBE10",
        shopSelections: [
          {
            storeId: 2,
            shopVoucherCode: "SHOP5",
            buyerNote: "Giao giờ hành chính",
            // items[] — Bug #2: caller BẮT BUỘC truyền items theo
            // SubmitOrderRequest.shopSelections[].items.
            items: [{ variantId: 42, quantity: 2 }],
          },
        ],
      },
      "idem-key-123",
    );

    expect(mockApiFetch).toHaveBeenCalledWith(
      "/api/v1/orders/checkout",
      expect.objectContaining({
        method: "POST",
        json: expect.objectContaining({
          shippingAddressId: 10,
          storeOrders: expect.arrayContaining([
            expect.objectContaining({
              storeId: 2,
              voucherCode: "SHOP5",
              items: expect.arrayContaining([
                expect.objectContaining({
                  variantId: expect.any(Number),
                  quantity: expect.any(Number),
                }),
              ]),
            }),
          ]),
        }),
      }),
    );
  });

  // Bug #3 (2026-10-18) thay bởi "Batch D — submitOrder body": voucher sàn chỉ
  // gửi khi caller truyền (cờ NEXT_PUBLIC_CHECKOUT_PLATFORM_VOUCHER bật).
});

// ── submitOrder: apiFetch auto-unwrap payload.data (Bug 2026-10-19) ───
// Rule client.ts:295-304: apiFetch trả về T (auto-unwrap `payload.data`).
// submitOrder gọi apiFetch nhưng lại đọc `res.data` → undefined → crash
// "Cannot read properties of undefined (reading '0')" ở adaptOrderResponse.
//
// Contract thật (BE runtime, xác nhận 2026-10-19):
// apiFetch(/api/v1/orders/checkout) trả BackendOrder[] trực tiếp (đã unwrap).
describe("submitOrder — adaptOrderResponse contract (2026-10-19)", () => {
  it("trả về OrderSubmitResponse khi apiFetch trả BackendOrder[] (auto-unwrap)", async () => {
    // Mock đúng contract thật: apiFetch trả array thẳng (đã unwrap payload.data).
    mockApiFetch.mockResolvedValue([
      {
        id: 18,
        orderCode: "ORD-1792377022857-73894A54",
        storeId: 5,
        storeName: "Beauty Hub",
        status: "PENDING_PAYMENT",
        paymentStatus: null,
        paymentUrl: null,
        qrCodeUrl: null,
        paymentExpiry: null,
        items: [],
        subtotal: 7_222_000,
        shippingFee: 0,
        discountAmount: 0,
        totalAmount: 7_222_000,
      },
      {
        id: 19,
        orderCode: "ORD-1792377023178-734252C8",
        storeId: 3,
        storeName: "Mom and Baby Shop",
        status: "PENDING_PAYMENT",
        paymentStatus: null,
        paymentUrl: null,
        qrCodeUrl: null,
        paymentExpiry: null,
        items: [],
        subtotal: 32_304_000,
        shippingFee: 0,
        discountAmount: 0,
        totalAmount: 32_304_000,
      },
    ]);

    const result = await submitOrder(
      {
        addressId: 1,
        paymentMethod: "ZALOPAY",
        shopSelections: [
          {
            storeId: 5,
            items: [{ variantId: 6, quantity: 1 }],
          },
          {
            storeId: 3,
            items: [{ variantId: 18, quantity: 2 }],
          },
        ],
      },
      "idem-test-001",
    );

    expect(result.orderIds).toEqual([18, 19]);
    expect(result.orderCode).toContain("ORD-1792377022857-73894A54");
    expect(result.orderCode).toContain("ORD-1792377023178-734252C8");
  });
});

// ── Batch A (plan 2026-12-16-purchase-flow-fix-plan.md) ───────────────
// Contract theo spec live docs/api-research/swagger.json (2026-12-16).
// Reproduction tests: phải FAIL trên adapter cũ (field sai tên).
import { getAddresses } from "./api";

describe("Batch A #11 — getAddresses map AddressResponse", () => {
  beforeEach(() => mockApiFetch.mockReset());

  it("maps contactName→recipientName, detailAddress→street, province→city", async () => {
    mockApiFetch.mockResolvedValue([
      {
        id: 7,
        contactName: "Nguyễn Văn A",
        phone: "0901234567",
        province: "Hà Nội",
        district: "Cầu Giấy",
        ward: "Dịch Vọng",
        detailAddress: "12 Trần Thái Tông",
        latitude: 21.03,
        longitude: 105.79,
        isDefault: true,
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
      },
    ]);

    const [addr] = await getAddresses();

    expect(addr).toEqual({
      id: 7,
      recipientName: "Nguyễn Văn A",
      phone: "0901234567",
      street: "12 Trần Thái Tông",
      ward: "Dịch Vọng",
      district: "Cầu Giấy",
      city: "Hà Nội",
      isDefault: true,
    });
  });
});

describe("Batch A #13 — cart item itemSubtotal", () => {
  beforeEach(() => mockApiFetch.mockReset());

  it("reads CartItemResponse.itemSubtotal into CheckoutItem.itemSubtotal", async () => {
    mockApiFetch.mockImplementation(async (path: string) => {
      if (path === "/api/v1/users/addresses") return [];
      return {
        id: 1,
        userId: 5,
        storeGroups: [
          {
            storeId: 2,
            storeName: "Shop ABC",
            estimatedDeliveryLabel: "Ngày mai",
            shippingMethodLabel: "Tiết kiệm",
            shippingFee: 30_000,
            storeSubtotal: 198_000,
            items: [
              {
                id: 11,
                productId: 100,
                variantId: 42,
                sku: "SKU-42",
                productName: "Áo thun",
                variantName: "Đen, M",
                imageUrl: "https://example.com/img.jpg",
                price: 99_000,
                stockQuantity: 50,
                quantity: 2,
                itemSubtotal: 198_000,
                storeId: 2,
                storeName: "Shop ABC",
              },
            ],
          },
        ],
        subtotal: 198_000,
        totalShippingFee: 30_000,
        totalItems: 2,
        grandTotal: 228_000,
      };
    });

    const data = await getCheckout();

    expect(data.shopGroups[0].items[0].itemSubtotal).toBe(198_000);
  });
});

describe("Batch A #14 — adaptOrderResponse theo OrderResponse", () => {
  beforeEach(() => mockApiFetch.mockReset());

  const order = (id: number, orderCode: string) => ({
    id,
    orderCode,
    storeId: 5,
    storeName: "Beauty Hub",
    subtotalAmount: 100_000,
    voucherDiscountAmount: 0,
    totalAmount: 100_000,
    status: "PENDING_PAYMENT",
    expiresAt: "2026-12-16T10:15:00Z",
    paymentMethod: "ZALOPAY",
    paymentStatus: "PENDING",
    paymentUrl: "https://pay.example/1",
    qrCodeUrl: "https://qr.example/1",
    items: [
      {
        id: 1,
        variantId: 6,
        productName: "Son",
        variantName: "Đỏ",
        imageUrl: "https://example.com/a.jpg",
        priceAtPurchase: 100_000,
        quantity: 1,
        itemSubtotal: 100_000,
      },
    ],
  });

  const submit = () =>
    submitOrder(
      {
        addressId: 1,
        paymentMethod: "ZALOPAY",
        shopSelections: [{ storeId: 5, items: [{ variantId: 6, quantity: 1 }] }],
      },
      "idem-batch-a",
    );

  it("lấy expiresAt từ OrderResponse.expiresAt", async () => {
    mockApiFetch.mockResolvedValue([order(18, "ORD-A")]);

    const result = await submit();

    expect(result.expiresAt).toBe("2026-12-16T10:15:00Z");
    expect(result.paymentUrl).toBe("https://pay.example/1");
    expect(result.qrCodeUrl).toBe("https://qr.example/1");
  });

  it('nối nhiều orderCode bằng "," (không khoảng trắng)', async () => {
    mockApiFetch.mockResolvedValue([order(18, "ORD-A"), order(19, "ORD-B")]);

    const result = await submit();

    expect(result.orderCode).toBe("ORD-A,ORD-B");
  });
});

describe("Batch A #15 — submitOrder header Idempotency-Key", () => {
  beforeEach(() => mockApiFetch.mockReset());

  it('gửi header "Idempotency-Key" (không phải X-Idempotency-Key)', async () => {
    mockApiFetch.mockResolvedValue([]);

    await submitOrder(
      {
        addressId: 1,
        paymentMethod: "ZALOPAY",
        shopSelections: [{ storeId: 5, items: [{ variantId: 6, quantity: 1 }] }],
      },
      "idem-batch-a",
    );

    const init = mockApiFetch.mock.calls[0][1] as { headers: Record<string, string> };
    expect(init.headers).toEqual({ "Idempotency-Key": "idem-batch-a" });
  });
});

// ── Batch A #12 — adaptVoucher theo VoucherResponse ───────────────────
// Giá trị enum xác minh từ server live 2026-12-16 (GET /vouchers/platform
// + /vouchers/store/{id}, phiên đã đăng nhập): discountType ∈ FIXED |
// FIXED_AMOUNT | PERCENT (PERCENT thang 0–100); status = ACTIVE.
// Live: voucher quá endTime vẫn có status ACTIVE → FE phải xét endTime.
import { getPlatformVouchers, getShopVouchers } from "./api";

describe("Batch A #12 — adaptVoucher map VoucherResponse", () => {
  const NOW = new Date("2026-12-16T12:00:00Z");

  const voucher = (over: Record<string, unknown> = {}) => ({
    id: 1,
    code: "PLATFORM01",
    storeId: null,
    discountType: "FIXED",
    discountValue: 100_000,
    minOrderAmount: 100_000,
    maxDiscountAmount: 50_000,
    totalQuantity: 3469,
    usedQuantity: 0,
    userUsageLimit: 1,
    startTime: "2026-12-01T00:00:00Z",
    endTime: "2027-01-15T23:59:59Z",
    status: "ACTIVE",
    createdAt: "2026-12-01T00:00:00Z",
    ...over,
  });

  beforeEach(() => {
    mockApiFetch.mockReset();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it("FIXED → discountAmount = discountValue, label dùng code, minOrderValue/expiresAt map đúng", async () => {
    mockApiFetch.mockResolvedValue([voucher()]);

    const [v] = await getPlatformVouchers();

    expect(v).toMatchObject({
      id: 1,
      code: "PLATFORM01",
      label: "PLATFORM01",
      scope: "PLATFORM",
      discountAmount: 100_000,
      discountPercent: undefined,
      minOrderValue: 100_000,
      expiresAt: "2027-01-15T23:59:59Z",
      discountLabel: "100.000₫",
      status: "ACTIVE",
      isDisabled: false,
    });
  });

  it("FIXED_AMOUNT cũng là giảm tiền cố định", async () => {
    mockApiFetch.mockResolvedValue([voucher({ discountType: "FIXED_AMOUNT", discountValue: 10_000 })]);

    const [v] = await getShopVouchers(1);

    expect(v.scope).toBe("SHOP");
    expect(v.discountAmount).toBe(10_000);
    expect(v.discountLabel).toBe("10.000₫");
  });

  it("PERCENT (thang 0–100) → discountPercent phân số, nhãn không nhân 100", async () => {
    mockApiFetch.mockResolvedValue([
      voucher({ discountType: "PERCENT", discountValue: 10, maxDiscountAmount: 30_000 }),
    ]);

    const [v] = await getPlatformVouchers();

    expect(v.discountPercent).toBe(0.1);
    expect(v.discountAmount).toBeUndefined();
    expect(v.maxDiscount).toBe(30_000);
    expect(v.discountLabel).toBe("10% (tối đa 30.000₫)");
  });

  it("quá endTime (dù status ACTIVE) → EXPIRED + disabled", async () => {
    mockApiFetch.mockResolvedValue([voucher({ endTime: "2026-11-17T14:36:04Z" })]);

    const [v] = await getPlatformVouchers();

    expect(v.status).toBe("EXPIRED");
    expect(v.isDisabled).toBe(true);
  });

  it("status khác ACTIVE → DISABLED + disabled", async () => {
    mockApiFetch.mockResolvedValue([voucher({ status: "INACTIVE" })]);

    const [v] = await getPlatformVouchers();

    expect(v.status).toBe("DISABLED");
    expect(v.isDisabled).toBe(true);
  });

  it("hết lượt (usedQuantity >= totalQuantity) → EXHAUSTED + disabled", async () => {
    mockApiFetch.mockResolvedValue([voucher({ usedQuantity: 10, totalQuantity: 10 })]);

    const [v] = await getPlatformVouchers();

    expect(v.status).toBe("EXHAUSTED");
    expect(v.isDisabled).toBe(true);
  });
});

// ── Batch D — contract checkout "đợi sẵn" BE ─────────────────────────────
// docs/handoffs/2026-12-16-fe-request-be-checkout-contract.md
describe("Batch D — submitOrder body + kết quả từng đơn", () => {
  beforeEach(() => mockApiFetch.mockReset());

  const beOrder = (id: number, orderCode: string, status: string) => ({
    id,
    orderCode,
    storeId: id,
    storeName: "Shop",
    status,
    paymentMethod: "COD",
    paymentStatus: "PENDING",
    items: [],
    subtotalAmount: 100_000,
    voucherDiscountAmount: 0,
    totalAmount: 100_000,
  });

  const bodyOf = () =>
    (mockApiFetch.mock.calls[0][1] as { json: Record<string, unknown> }).json;

  it("KHÔNG gửi platformVoucherCode / buyerNote / vibeCare khi không truyền", async () => {
    mockApiFetch.mockResolvedValue([]);

    await submitOrder(
      {
        addressId: 1,
        paymentMethod: "COD",
        shopSelections: [{ storeId: 5, items: [{ variantId: 6, quantity: 1 }] }],
      },
      "idem-d",
    );

    const body = bodyOf();
    expect(body).not.toHaveProperty("platformVoucherCode");
    const store = (body.storeOrders as Array<Record<string, unknown>>)[0];
    expect(store).not.toHaveProperty("buyerNote");
    expect(store).not.toHaveProperty("vibeCare");
  });

  it("gửi platformVoucherCode, buyerNote, vibeCare khi caller truyền (cờ đã bật)", async () => {
    mockApiFetch.mockResolvedValue([]);

    await submitOrder(
      {
        addressId: 1,
        paymentMethod: "ZALOPAY",
        platformVoucherCode: "VIBE30K",
        shopSelections: [
          {
            storeId: 5,
            items: [{ variantId: 6, quantity: 1 }],
            shopVoucherCode: "SHOP10K",
            buyerNote: "Gọi trước khi giao",
            vibeCare: true,
          },
        ],
      },
      "idem-d",
    );

    const body = bodyOf();
    expect(body.platformVoucherCode).toBe("VIBE30K");
    expect((body.storeOrders as Array<Record<string, unknown>>)[0]).toEqual({
      storeId: 5,
      items: [{ variantId: 6, quantity: 1 }],
      voucherCode: "SHOP10K",
      buyerNote: "Gọi trước khi giao",
      vibeCare: true,
    });
  });

  it("trả về id + orderCode + status của từng đơn (để FE xác nhận COD)", async () => {
    mockApiFetch.mockResolvedValue([
      beOrder(18, "ORD-A", "PENDING_PAYMENT"),
      beOrder(19, "ORD-B", "CONFIRMED"),
    ]);

    const res = await submitOrder(
      {
        addressId: 1,
        paymentMethod: "COD",
        shopSelections: [{ storeId: 5, items: [{ variantId: 6, quantity: 1 }] }],
      },
      "idem-d",
    );

    expect(res.orders).toEqual([
      { id: 18, orderCode: "ORD-A", status: "PENDING_PAYMENT" },
      { id: 19, orderCode: "ORD-B", status: "CONFIRMED" },
    ]);
  });
});

describe("Batch D — cart vibeCareFeePerOrder (BE-4)", () => {
  beforeEach(() => mockApiFetch.mockReset());

  const cart = (extra: Record<string, unknown>) => ({
    id: 1,
    userId: 5,
    storeGroups: [],
    subtotal: 0,
    totalShippingFee: 0,
    totalItems: 0,
    ...extra,
  });

  const mockCart = (c: unknown) =>
    mockApiFetch.mockImplementation(async (url: string) => {
      if (url === "/api/v1/cart") return c;
      if (url === "/api/v1/users/addresses") return [];
      return null;
    });

  it("= 0 khi BE chưa trả field", async () => {
    mockCart(cart({}));
    expect((await getCheckout()).vibeCareFeePerOrder).toBe(0);
  });

  it("lấy từ CartResponse.vibeCareFeePerOrder khi BE có", async () => {
    mockCart(cart({ vibeCareFeePerOrder: 15_000 }));
    expect((await getCheckout()).vibeCareFeePerOrder).toBe(15_000);
  });
});

// ── 2026-12-17: checkout chỉ các item được chọn ở /cart (?items=) ─────────
describe("getCheckout(itemIds) — chỉ item đã chọn", () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  const baseItem = {
    productId: 100,
    productName: "Áo",
    variantName: "M",
    imageUrl: "https://example.com/a.jpg",
    stockQuantity: 50,
  };
  const CART_2_ITEMS: BackendCartResponse = {
    id: 1,
    userId: 5,
    storeGroups: [
      {
        storeId: 2,
        storeName: "Shop ABC",
        estimatedDeliveryLabel: "Ngày mai",
        shippingMethodLabel: "Tiêu chuẩn",
        shippingFee: 0,
        items: [
          { ...baseItem, id: 11, variantId: 41, price: 200_000, quantity: 1, itemSubtotal: 200_000 },
          { ...baseItem, id: 12, variantId: 42, price: 150_000, quantity: 1, itemSubtotal: 150_000 },
        ],
        storeSubtotal: 350_000,
      },
    ],
    subtotal: 350_000,
    totalShippingFee: 0,
    totalItems: 2,
    totalAmount: 350_000,
    grandTotal: 350_000,
  };

  function mockCartOnce() {
    mockApiFetch.mockImplementation(async (url: string) => {
      if (url === "/api/v1/cart") return CART_2_ITEMS;
      if (url === "/api/v1/users/addresses") return [];
      return null;
    });
  }

  it("không truyền itemIds -> giữ toàn bộ giỏ", async () => {
    mockCartOnce();
    const checkout = await getCheckout();
    expect(checkout.shopGroups[0]?.items.map((i) => i.id)).toEqual([11, 12]);
  });

  it("chỉ giữ item được chọn và tính lại tạm tính/phí ship của shop", async () => {
    mockCartOnce();
    const checkout = await getCheckout([11]);
    expect(checkout.shopGroups).toHaveLength(1);
    expect(checkout.shopGroups[0]?.items.map((i) => i.id)).toEqual([11]);
    // 200k < 300k -> mất freeship
    expect(checkout.shopGroups[0]?.shopSubtotal).toBe(200_000);
    expect(checkout.shopGroups[0]?.shippingFee).toBe(30_000);
    expect(checkout.goodsSubtotal).toBe(200_000);
    expect(checkout.shippingFee).toBe(30_000);
    expect(checkout.totalItems).toBe(1);
    expect(checkout.totalOrders).toBe(1);
  });

  it("id không còn trong giỏ (đã đặt) -> snapshot rỗng", async () => {
    mockCartOnce();
    const checkout = await getCheckout([999]);
    expect(checkout.shopGroups).toEqual([]);
    expect(checkout.totalItems).toBe(0);
  });
});
