"use client";

import Link from "next/link";
import Decimal from "decimal.js";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import type { OrderResponse } from "@/features/orders/types";
import { ROUTES } from "@/lib/constants";
import { formatVND } from "@/lib/format";
import type { ConfirmPaymentMethod } from "./ConfirmPaymentMethods";

interface ConfirmOrderSummaryProps {
  orders: OrderResponse[];
  paymentMethod: ConfirmPaymentMethod;
  submitting: boolean;
  onSubmit: () => void;
}

/**
 * Tổng tiền = cộng các khoản backend trả cho từng đơn: tạm tính, phí vận chuyển,
 * giảm giá voucher shop/sàn, phí VibeCare và tổng (FE không tự tính lại tổng).
 */
export function ConfirmOrderSummary({
  orders,
  paymentMethod,
  submitting,
  onSubmit,
}: ConfirmOrderSummaryProps) {
  const t = useTranslations("storefront.checkout.confirm");
  const sum = (pick: (o: OrderResponse) => number | null) =>
    orders.reduce((acc, o) => acc.plus(pick(o) ?? 0), new Decimal(0));
  const subtotal = sum((o) => o.subtotalAmount);
  const shipping = sum((o) => o.shippingFee ?? null);
  const discount = sum((o) => o.voucherDiscountAmount);
  const platformDiscount = sum((o) => o.platformVoucherDiscountAmount ?? null);
  const vibeCare = sum((o) => o.vibeCareFeeAmount ?? null);
  const total = sum((o) => o.totalAmount);

  return (
    <aside className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant/30 space-y-4 lg:sticky lg:top-20">
      <h2 className="text-base font-semibold text-on-surface border-b border-outline-variant/20 pb-3">
        {t("summaryTitle")}
      </h2>
      <dl className="space-y-2 text-sm tabular-nums">
        <div className="flex justify-between text-on-surface-variant">
          <dt>{t("subtotal")}</dt>
          <dd>{formatVND(subtotal)}</dd>
        </div>
        <div className="flex justify-between text-on-surface-variant">
          <dt>{t("shippingFee")}</dt>
          <dd>{formatVND(shipping)}</dd>
        </div>
        {discount.gt(0) && (
          <div className="flex justify-between text-success">
            <dt>{t("voucherDiscount")}</dt>
            <dd>-{formatVND(discount)}</dd>
          </div>
        )}
        {platformDiscount.gt(0) && (
          <div className="flex justify-between text-success">
            <dt>{t("platformVoucherDiscount")}</dt>
            <dd>-{formatVND(platformDiscount)}</dd>
          </div>
        )}
        {vibeCare.gt(0) && (
          <div className="flex justify-between text-on-surface-variant">
            <dt>{t("vibeCareFee")}</dt>
            <dd>{formatVND(vibeCare)}</dd>
          </div>
        )}
        <div className="pt-3 border-t border-outline-variant/20 flex justify-between items-baseline">
          <dt className="font-semibold text-on-surface">{t("total")}</dt>
          <dd className="text-xl font-bold text-primary">{formatVND(total)}</dd>
        </div>
      </dl>
      <Button className="w-full" size="lg" disabled={submitting} onClick={onSubmit}>
        {submitting
          ? t("submitting")
          : paymentMethod === "COD"
            ? t("submitCod")
            : t("submitZalopay")}
      </Button>
      <Link
        href={ROUTES.FLASH_SALE}
        className="block text-center text-xs text-on-surface-variant hover:text-on-surface py-1"
      >
        {t("backToFlashSale")}
      </Link>
    </aside>
  );
}
