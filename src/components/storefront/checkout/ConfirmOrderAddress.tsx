"use client";

import { useTranslations } from "next-intl";

import { MaterialSymbol } from "@/components/ui/material-symbol";
import type { OrderResponse } from "@/features/orders/types";

interface ConfirmOrderAddressProps {
  order: OrderResponse;
}

/**
 * Địa chỉ nhận hàng của đơn giữ chỗ — READ-ONLY (Batch C #16, #17).
 * Đơn đã chốt địa chỉ lúc reserve; BE không có API đổi địa chỉ đơn.
 */
export function ConfirmOrderAddress({ order }: ConfirmOrderAddressProps) {
  const t = useTranslations("storefront.checkout.confirm");
  const hasAddress = Boolean(order.recipientName || order.shippingAddressText);

  return (
    <section className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant/30 space-y-2">
      <div className="flex items-center gap-2 text-primary">
        <MaterialSymbol name="location_on" size="xl" />
        <h2 className="font-semibold text-base text-on-surface">{t("addressTitle")}</h2>
      </div>
      {hasAddress ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-base text-on-surface">{order.recipientName}</span>
            {order.recipientPhone && (
              <>
                <span className="text-outline-variant" aria-hidden>
                  |
                </span>
                <span className="text-sm text-on-surface-variant">{order.recipientPhone}</span>
              </>
            )}
          </div>
          <p className="text-sm text-on-surface-variant">{order.shippingAddressText}</p>
        </>
      ) : (
        <p className="text-sm text-on-surface-variant">{t("addressMissing")}</p>
      )}
      <p className="text-xs text-outline">{t("addressLockedNote")}</p>
    </section>
  );
}
