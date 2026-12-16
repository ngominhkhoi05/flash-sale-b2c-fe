"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";

import { MaterialSymbol } from "@/components/ui/material-symbol";
import type { OrderResponse } from "@/features/orders/types";
import { formatVND } from "@/lib/format";

const PLACEHOLDER_IMAGE = "/images/placeholder-product.png";

interface ConfirmOrderItemsProps {
  orders: OrderResponse[];
}

/** Danh sách sản phẩm theo từng đơn (giá lấy từ backend: priceAtPurchase, itemSubtotal). */
export function ConfirmOrderItems({ orders }: ConfirmOrderItemsProps) {
  const t = useTranslations("storefront.checkout.confirm");

  return (
    <section className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant/30 space-y-4">
      <div className="flex items-center gap-2 border-b border-outline-variant/20 pb-3">
        <MaterialSymbol name="storefront" size="[20px]" className="text-primary" />
        <h2 className="text-base font-semibold text-on-surface">
          {t("itemsTitle", { count: orders.length })}
        </h2>
      </div>

      {orders.map((order) => (
        <div key={order.id} className="space-y-3">
          <div className="flex items-center justify-between text-xs text-on-surface-variant bg-surface-container px-3 py-1.5 rounded-lg">
            <span className="font-semibold text-on-surface">{order.storeName}</span>
            <span>{t("orderCode", { code: order.orderCode })}</span>
          </div>

          {(order.items ?? []).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 py-2 border-b last:border-b-0 border-outline-variant/15"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Image
                  src={item.imageUrl || PLACEHOLDER_IMAGE}
                  alt={t("imageAlt", { name: item.productName })}
                  width={56}
                  height={56}
                  unoptimized
                  className="w-14 h-14 rounded-lg object-cover border border-outline-variant/30 shrink-0 bg-surface-container"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">{item.productName}</p>
                  <p className="text-xs text-on-surface-variant">
                    {t("itemMeta", { variant: item.variantName, quantity: item.quantity })}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <p className="text-sm font-bold text-on-surface">{formatVND(item.itemSubtotal)}</p>
                <p className="text-xs text-on-surface-variant">
                  {t("unitPrice", { price: formatVND(item.priceAtPurchase) })}
                </p>
              </div>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
