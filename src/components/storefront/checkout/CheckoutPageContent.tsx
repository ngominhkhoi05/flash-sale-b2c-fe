/**
 * CheckoutPageContent – Composite page content for /checkout.
 *
 * Layout:
 *  - Header: CheckoutHeader (sticky, includes 3-step stepper)
 *  - Main:   Left col 8/12 (address + split banner + shop cards + voucher +
 *            payment + VibeCare)  |  Right col 4/12 (sticky OrderSummary)
 *  - Mobile: Single column + sticky bottom submit bar
 *  - Modals: AddressPickerModal, VoucherPickerModal
 *
 * Batch D (2026-12-16): KHÔNG dùng mock. Tổng tiền = tổng BE thu (totals.ts).
 * Voucher sàn / VibeCare / ghi chú ẩn sau cờ (feature-flags.ts) cho tới khi
 * BE hỗ trợ — docs/handoffs/2026-12-16-fe-request-be-checkout-contract.md.
 *
 * Stitch reference: ui-code-dump.md L1–687.
 */
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { v4 as uuidv4 } from "uuid";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { ErrorState } from "@/components/common/ErrorState";
import { EmptyState } from "@/components/common/EmptyState";
import { ApiError } from "@/lib/api/client";
import { ROUTES } from "@/lib/constants";
import { formatVND } from "@/lib/format";
import { cn } from "@/lib/utils";

import {
  Address,
  CheckoutData,
  CheckoutShopGroup,
  PaymentMethod,
  Voucher,
} from "@/features/checkout";
import {
  CodConfirmationError,
  computeCheckoutTotals,
  getCheckoutFeatureFlags,
  useApplyVoucherMutation,
  useAvailableVouchers,
  useCheckout,
  useSubmitOrderMutation,
} from "@/features/checkout";
import type { SubmitOrderRequest } from "@/features/checkout";

import { CheckoutAddressCard } from "./CheckoutAddressCard";
import { CheckoutSplitOrderBanner } from "./CheckoutSplitOrderBanner";
import { CheckoutShopCard } from "./CheckoutShopCard";
import { CheckoutVibeMartVoucherCard } from "./CheckoutVibeMartVoucherCard";
import { CheckoutPaymentMethodCard } from "./CheckoutPaymentMethodCard";
import { CheckoutVibeCareBanner } from "./CheckoutVibeCareBanner";
import { CheckoutOrderSummary, CheckoutOrderSummaryLine } from "./CheckoutOrderSummary";
import { AddressPickerModal } from "./AddressPickerModal";
import { VoucherPickerModal } from "./VoucherPickerModal";

/** Trạng thái rỗng khi chưa có dữ liệu API (KHÔNG dùng mock khi đang tải/lỗi). */
const EMPTY_CHECKOUT_DATA: CheckoutData = {
  id: "",
  userId: 0,
  selectedAddress: null,
  addresses: [],
  shopGroups: [],
  goodsSubtotal: 0,
  shippingFee: 0,
  totalDiscount: 0,
  grandTotal: 0,
  appliedPlatformVoucher: null,
  paymentMethod: "ZALOPAY",
  totalItems: 0,
  totalOrders: 0,
  vibeCareFeePerOrder: 0,
};

export interface CheckoutPageContentProps {
  /** Cart item id chọn ở /cart (`?items=`); null/không truyền = cả giỏ. */
  selectedItemIds?: number[] | null;
}

export function CheckoutPageContent({
  selectedItemIds = null,
}: CheckoutPageContentProps = {}) {
  const t = useTranslations("storefront.checkout");
  const tError = useTranslations("error");
  const router = useRouter();
  const flags = getCheckoutFeatureFlags();

  // ── Data fetching (chỉ API thật — Batch D: không dùng mock) ──────
  const checkoutQuery = useCheckout(true, selectedItemIds);
  const data: CheckoutData = checkoutQuery.data ?? EMPTY_CHECKOUT_DATA;

  // ── Local UI state ─────────────────────────────────────────────
  // Địa chỉ user chọn trong picker; chưa chọn → địa chỉ mặc định từ API.
  const [pickedAddress, setPickedAddress] = useState<Address | null>(null);
  const selectedAddress: Address | null = pickedAddress ?? data.selectedAddress;
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    data.paymentMethod,
  );
  const [appliedPlatformVoucher, setAppliedPlatformVoucher] =
    useState<Voucher | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [vibecare, setVibecare] = useState(false);
  // #24: voucher shop đã áp (theo storeId) + shop đang mở picker.
  const [shopVouchers, setShopVouchers] = useState<Record<number, Voucher>>({});
  const [voucherStoreId, setVoucherStoreId] = useState<number | null>(null);
  const [buyerNotes, setBuyerNotes] = useState<Record<number, string>>({});

  // #15b: 1 Idempotency-Key cho cùng 1 nội dung đơn; chặn bấm đúp.
  const idempotencyRef = useRef<{ signature: string; key: string } | null>(null);
  const submittingRef = useRef(false);

  // ── Vouchers (BE) ──────────────────────────────────────────────
  const platformVouchersQuery = useAvailableVouchers(
    "PLATFORM",
    undefined,
    flags.platformVoucher,
  );
  const availablePlatformVouchers: Voucher[] = platformVouchersQuery.data ?? [];
  const shopVouchersQuery = useAvailableVouchers(
    "SHOP",
    voucherStoreId ?? undefined,
    voucherStoreId !== null,
  );

  // ── Mutations ──────────────────────────────────────────────────
  const applyVoucherMut = useApplyVoucherMutation();
  const submitMut = useSubmitOrderMutation();

  // ── Derived ────────────────────────────────────────────────────
  const shopGroups: CheckoutShopGroup[] = data.shopGroups.map((g) => ({
    ...g,
    appliedShopVoucher: shopVouchers[g.storeId],
  }));
  const vibeCareAvailable = flags.vibeCare && data.vibeCareFeePerOrder > 0;
  const totals = computeCheckoutTotals({
    shopGroups,
    platformVoucherDiscount:
      flags.platformVoucher && appliedPlatformVoucher
        ? appliedPlatformVoucher.discountAmount
        : 0,
    vibeCareFeePerOrder:
      vibeCareAvailable && vibecare ? data.vibeCareFeePerOrder : 0,
  });
  const voucherStore = shopGroups.find((g) => g.storeId === voucherStoreId);

  const errorMessage = (err: unknown, fallback: string) =>
    err instanceof ApiError && tError.has(err.code) ? tError(err.code) : fallback;

  // ── Handlers ───────────────────────────────────────────────────
  const handleSelectAddress = (addr: Address) => {
    // Local-only: backend uses selectedAddress implicitly via addressId at submit time.
    setPickedAddress(addr);
  };

  const handleApplyVoucherCode = async (code: string) => {
    setVoucherError(null);
    const match = availablePlatformVouchers.find(
      (v) => v.code.toUpperCase() === code.toUpperCase(),
    );
    if (!match) {
      setVoucherError(t("voucherCard.invalid", { code }));
      return;
    }
    if (match.isDisabled) {
      setVoucherError(match.disabledReason ?? t("voucherCard.notApplicable"));
      return;
    }
    try {
      // BE-2: voucher sàn tính trên tổng sau voucher shop (handoff 2026-12-16).
      const res = await applyVoucherMut.mutateAsync({
        voucherCode: match.code,
        orderAmount: totals.platformVoucherBase,
      });
      if (res.applied) {
        setAppliedPlatformVoucher({ ...match, discountAmount: res.discountAmount });
      } else {
        setVoucherError(t("voucherCard.notApplicable"));
      }
    } catch (err) {
      setVoucherError(errorMessage(err, t("voucherCard.applyError")));
    }
  };

  // #24: áp voucher shop qua BE (`POST /vouchers/apply` kèm storeId).
  const handleSelectShopVoucher = async (storeId: number, voucher: Voucher) => {
    const group = shopGroups.find((g) => g.storeId === storeId);
    setVoucherStoreId(null);
    if (!group) return;
    try {
      const res = await applyVoucherMut.mutateAsync({
        voucherCode: voucher.code,
        orderAmount: group.shopSubtotal,
        storeId,
      });
      if (!res.applied) {
        toast.error(t("voucherCard.notApplicable"));
        return;
      }
      setShopVouchers((prev) => ({
        ...prev,
        [storeId]: { ...voucher, discountAmount: res.discountAmount },
      }));
      // Mức giảm voucher sàn phụ thuộc tổng sau voucher shop → áp lại.
      setAppliedPlatformVoucher(null);
    } catch (err) {
      toast.error(errorMessage(err, t("voucherCard.applyError")));
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedPlatformVoucher(null);
  };

  const handleChangePayment = (m: PaymentMethod) => {
    setPaymentMethod(m);
  };

  const handleChangeNote = (storeId: number, note: string) => {
    setBuyerNotes((prev) => ({ ...prev, [storeId]: note }));
  };

  const buildPayload = (addressId: number): SubmitOrderRequest => ({
    addressId,
    paymentMethod,
    // Chỉ gửi field BE chưa hỗ trợ khi cờ bật (handoff BE-2/3/4).
    ...(flags.platformVoucher && appliedPlatformVoucher
      ? { platformVoucherCode: appliedPlatformVoucher.code }
      : {}),
    shopSelections: shopGroups.map((g) => ({
      storeId: g.storeId,
      items: g.items.map((it) => ({
        variantId: it.variantId,
        quantity: it.quantity,
      })),
      shopVoucherCode: g.appliedShopVoucher?.code,
      ...(flags.buyerNote && buyerNotes[g.storeId]
        ? { buyerNote: buyerNotes[g.storeId] }
        : {}),
      ...(vibeCareAvailable && vibecare ? { vibeCare: true } : {}),
    })),
  });

  const handleSubmit = async () => {
    if (!selectedAddress || submittingRef.current) return;
    submittingRef.current = true;

    const payload = buildPayload(selectedAddress.id);
    // Cùng nội dung đơn → cùng key (thử lại an toàn); đổi giỏ/lựa chọn → key mới.
    const signature = JSON.stringify(payload);
    if (idempotencyRef.current?.signature !== signature) {
      idempotencyRef.current = { signature, key: uuidv4() };
    }

    try {
      const res = await submitMut.mutateAsync({
        payload,
        idempotencyKey: idempotencyRef.current.key,
      });
      const code = encodeURIComponent(res.orderCode);
      router.push(
        paymentMethod === "ZALOPAY"
          ? `/checkout/qr?orderCode=${code}`
          : `/checkout/success?orderCode=${code}`,
      );
    } catch (err) {
      if (err instanceof CodConfirmationError) {
        // Đơn đã tạo nhưng chưa xác nhận COD → để user xem ở Đơn hàng.
        toast.error(t("submitResult.codConfirmFailed"));
        router.push(ROUTES.ORDERS);
        return;
      }
      toast.error(errorMessage(err, t("summary.errorSubmit")));
    } finally {
      submittingRef.current = false;
    }
  };

  // ── Summary lines ─────────────────────────────────────────────
  const summaryLines: CheckoutOrderSummaryLine[] = [
    {
      label: t("summary.subtotal", { count: data.totalItems }),
      value: formatVND(totals.subtotal),
    },
    {
      label: t("summary.shipping", { count: data.totalOrders }),
      value: formatVND(totals.shippingFee),
    },
  ];
  if (totals.shopVoucherDiscount > 0) {
    summaryLines.push({
      label: t("summary.shopVoucher"),
      value: `−${formatVND(totals.shopVoucherDiscount)}`,
      highlight: "sale",
    });
  }
  if (totals.platformVoucherDiscount > 0) {
    summaryLines.push({
      label: t("summary.platformVoucher", { code: appliedPlatformVoucher?.code ?? "" }),
      value: `−${formatVND(totals.platformVoucherDiscount)}`,
      highlight: "sale",
    });
  }
  if (totals.vibeCareFee > 0) {
    summaryLines.push({
      label: t("summary.vibeCare"),
      value: `+${formatVND(totals.vibeCareFee)}`,
      highlight: "secondary",
    });
  }

  const canSubmit = Boolean(selectedAddress) && !submitMut.isPending;
  const isInitialLoading = checkoutQuery.isLoading;
  const isError = checkoutQuery.isError;
  const isEmpty = !isInitialLoading && !isError && data.shopGroups.length === 0;

  // ── Subplan C (2026-10-18) — error state ─────────────────────────────
  if (isError) {
    return (
      <div
        className="bg-background min-h-screen pb-32 md:pb-16"
        data-testid="checkout-page"
      >
        <div className="max-w-[1240px] mx-auto px-4 lg:px-8 pt-6 pb-8">
          <ErrorState
            title={t("errorTitle")}
            message={t("errorDescription")}
            onRetry={() => checkoutQuery.refetch()}
          />
        </div>
      </div>
    );
  }

  // ── Subplan C (2026-10-18) — empty state (user chọn empty-state) ────
  if (isEmpty) {
    return (
      <div
        className="bg-background min-h-screen pb-32 md:pb-16"
        data-testid="checkout-page"
      >
        <div className="max-w-[1240px] mx-auto px-4 lg:px-8 pt-6 pb-8">
          <EmptyState
            icon={<ShoppingCart className="h-6 w-6" aria-hidden />}
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            actionLabel={t("backToShopping")}
            onAction={() => router.push(ROUTES.CART)}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-background min-h-screen pb-32 md:pb-16"
      data-testid="checkout-page"
    >
      <div className="max-w-[1240px] mx-auto px-4 lg:px-8 pt-6 pb-8">
        {isInitialLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 flex flex-col gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-40 rounded-xl bg-surface-container animate-pulse"
                />
              ))}
            </div>
            <div className="lg:col-span-4 h-96 rounded-xl bg-surface-container animate-pulse" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* ── Left column ─────────────────────────────────── */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              {selectedAddress && (
                <CheckoutAddressCard
                  address={selectedAddress}
                  onChange={() => setShowAddressModal(true)}
                />
              )}

              {data.totalOrders > 1 && (
                <CheckoutSplitOrderBanner shopCount={data.totalOrders} />
              )}

              {shopGroups.map((group, index) => (
                <CheckoutShopCard
                  key={group.storeId}
                  group={group}
                  orderIndex={index + 1}
                  showNote={flags.buyerNote}
                  onChangeVoucher={(g) => setVoucherStoreId(g.storeId)}
                  onChangeNote={handleChangeNote}
                />
              ))}

              {flags.platformVoucher && (
                <CheckoutVibeMartVoucherCard
                  appliedVoucher={
                    appliedPlatformVoucher
                      ? {
                          ...appliedPlatformVoucher,
                          shortDescription:
                            appliedPlatformVoucher.shortDescription ??
                            appliedPlatformVoucher.label,
                          discountLabel: formatVND(
                            appliedPlatformVoucher.discountAmount ?? 0,
                          ),
                        }
                      : null
                  }
                  onApply={handleApplyVoucherCode}
                  onRemove={handleRemoveVoucher}
                  onOpenPicker={() => setShowVoucherModal(true)}
                  errorMessage={voucherError ?? undefined}
                  onClearError={() => setVoucherError(null)}
                />
              )}

              <CheckoutPaymentMethodCard
                value={paymentMethod}
                onChange={handleChangePayment}
                disabled={applyVoucherMut.isPending}
              />

              {vibeCareAvailable && (
                <CheckoutVibeCareBanner
                  enabled={vibecare}
                  onToggle={setVibecare}
                  pricePerOrder={t("vibeCare.pricePerOrder", {
                    price: formatVND(data.vibeCareFeePerOrder),
                  })}
                />
              )}
            </div>

            {/* ── Right column (sticky) ───────────────────────── */}
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-[152px] flex flex-col gap-4">
                <CheckoutOrderSummary
                  lines={summaryLines}
                  grandTotal={formatVND(totals.grandTotal)}
                  paymentMethod={paymentMethod}
                  isSubmitting={submitMut.isPending}
                  canSubmit={canSubmit}
                  onSubmit={handleSubmit}
                  vatNoticeText={t("summary.vatNotice")}
                  guaranteeText={t("summary.guarantee")}
                  termsText={t.raw("summary.terms") as string}
                />

                <div className="bg-surface-container-low rounded-xl p-3 flex items-start gap-2 text-xs text-on-surface-variant">
                  <MaterialSymbol
                    name="verified_user"
                    size="base"
                    className="text-secondary shrink-0"
                  />
                  <p>
                    Thông tin thanh toán của bạn được mã hoá theo chuẩn{" "}
                    <strong className="text-secondary">PCI DSS cấp 1</strong> –
                    an toàn tuyệt đối.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Mobile sticky bottom submit bar ─────────────────────── */}
      <div
        className={cn(
          "fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-outline-variant shadow-[0_-4px_12px_rgba(15,23,42,0.06)] p-3 md:hidden",
        )}
        data-testid="mobile-submit-bar"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="text-[10px] text-on-surface-variant uppercase">
              {t("totalLabel", { defaultValue: "Tổng thanh toán" })}
            </span>
            <span className="text-lg font-bold text-primary tabular-nums">
              {formatVND(totals.grandTotal)}
            </span>
          </div>
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="h-11 px-5"
            data-testid="mobile-submit-button"
          >
            {submitMut.isPending ? (
              <>
                <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>{t("summary.submitting")}</span>
              </>
            ) : (
              <>
                <span>{t("summary.submit")}</span>
                <MaterialSymbol name="arrow_forward" size="base" />
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ── Modals ──────────────────────────────────────────────── */}
      <AddressPickerModal
        open={showAddressModal}
        addresses={data.addresses}
        selectedId={selectedAddress?.id}
        onSelect={handleSelectAddress}
        onAddNew={() => {
          setShowAddressModal(false);
          router.push(`${ROUTES.ACCOUNT}?action=add-address`);
        }}
        onClose={() => setShowAddressModal(false)}
      />

      {flags.platformVoucher && (
        <VoucherPickerModal
          open={showVoucherModal}
          vouchers={availablePlatformVouchers}
          appliedCode={appliedPlatformVoucher?.code ?? null}
          title={t("modals.voucher.title")}
          orderAmount={totals.platformVoucherBase}
          onSelect={(voucher) => {
            handleApplyVoucherCode(voucher.code);
            setShowVoucherModal(false);
          }}
          onClose={() => setShowVoucherModal(false)}
        />
      )}

      <VoucherPickerModal
        open={voucherStoreId !== null}
        vouchers={shopVouchersQuery.data ?? []}
        loading={shopVouchersQuery.isLoading}
        appliedCode={
          voucherStoreId !== null ? (shopVouchers[voucherStoreId]?.code ?? null) : null
        }
        title={t("modals.voucher.shopTitle", { shop: voucherStore?.storeName ?? "" })}
        orderAmount={voucherStore?.shopSubtotal}
        onSelect={(voucher) => {
          if (voucherStoreId !== null) handleSelectShopVoucher(voucherStoreId, voucher);
        }}
        onClose={() => setVoucherStoreId(null)}
      />
    </div>
  );
}
