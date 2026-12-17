"use client";

import { useTranslations } from "next-intl";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { formatVND } from "@/lib/format";
import type { BackendCartStoreGroup } from "@/features/cart";
import { CartCheckbox } from "./CartCheckbox";
import { CartItemRow } from "./CartItemRow";

/** storeBadge BE trả: "OfficialMall" | "Mall" | "" — chỉ 2 giá trị đầu có nhãn. */
const KNOWN_BADGES = ["OfficialMall", "Mall"] as const;
type KnownBadge = (typeof KNOWN_BADGES)[number];

function isKnownBadge(badge: string | undefined): badge is KnownBadge {
  return KNOWN_BADGES.includes(badge as KnownBadge);
}

export interface CartStoreGroupCardProps {
  group: BackendCartStoreGroup;
  /** Khoá toàn bộ shop (vd đang xoá cả giỏ). */
  disabled?: boolean;
  /** Item đang chờ API (update/remove) — chỉ khoá đúng item đó. */
  isItemPending?: (itemId: number) => boolean;
  onUpdateQty: (itemId: number, quantity: number) => void;
  onRemoveItem: (itemId: number) => void;
  /** Cart item id đang được chọn để thanh toán (có truyền → hiện checkbox). */
  selectedIds?: ReadonlySet<number>;
  onToggleItem?: (itemId: number) => void;
  /** Chọn/bỏ chọn toàn bộ item của shop. */
  onToggleStore?: (group: BackendCartStoreGroup) => void;
  /**
   * Phần đã chọn của shop (selectCartItems) để footer khớp summary.
   * undefined → hiển thị số cả shop; null → shop không có item nào được chọn.
   */
  selectedGroup?: BackendCartStoreGroup | null;
  /** Đổi phân loại 1 dòng (thêm variant mới + xoá dòng cũ). */
  onChangeVariant?: (itemId: number, variantId: number, quantity: number) => void;
}

/**
 * 1 shop group trong cart: header shop (badge) + list items + footer
 * (giao dự kiến, phí ship của shop, tạm tính shop).
 */
export function CartStoreGroupCard({
  group,
  disabled = false,
  isItemPending,
  onUpdateQty,
  onRemoveItem,
  selectedIds,
  onToggleItem,
  onToggleStore,
  selectedGroup,
  onChangeVariant,
}: CartStoreGroupCardProps) {
  const t = useTranslations("storefront.cart");
  const selectable = Boolean(selectedIds && onToggleItem);
  const selectedCount = selectedIds
    ? group.items.filter((it) => selectedIds.has(it.id)).length
    : 0;
  const footerGroup = selectedGroup === undefined ? group : selectedGroup;
  const footerSubtotal = footerGroup?.storeSubtotal ?? 0;
  const shippingFee = Number(footerGroup?.shippingFee ?? 0);
  const showShippingFee = footerGroup != null && footerGroup.shippingFee !== undefined;

  return (
    <div
      className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm"
      data-testid="cart-store-group"
    >
      {/* Shop header */}
      <div className="mb-3 flex items-center gap-2 border-b border-outline-variant pb-3">
        {selectable && onToggleStore && (
          <CartCheckbox
            checked={selectedCount === group.items.length}
            indeterminate={selectedCount > 0}
            onChange={() => onToggleStore(group)}
            aria-label={t("selectStore", { store: group.storeName })}
          />
        )}
        <MaterialSymbol name="storefront" size="base" className="text-primary" />
        {isKnownBadge(group.storeBadge) && (
          <span
            className="rounded bg-tertiary px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white"
            data-testid="cart-store-badge"
          >
            {t(`storeBadge.${group.storeBadge}`)}
          </span>
        )}
        <span className="font-label-md font-semibold text-on-surface">
          {group.storeName}
        </span>
      </div>

      {/* Items */}
      <div className="flex flex-col gap-3">
        {group.items.map((item) => (
          <CartItemRow
            key={item.id}
            item={item}
            isLoading={disabled || (isItemPending?.(item.id) ?? false)}
            onIncrement={() => onUpdateQty(item.id, item.quantity + 1)}
            onDecrement={() => onUpdateQty(item.id, Math.max(1, item.quantity - 1))}
            onChangeQuantity={(qty) => onUpdateQty(item.id, qty)}
            onRemove={() => onRemoveItem(item.id)}
            selected={selectedIds?.has(item.id)}
            onToggleSelect={
              selectable ? () => onToggleItem?.(item.id) : undefined
            }
            onChangeVariant={
              onChangeVariant
                ? (variantId, quantity) => onChangeVariant(item.id, variantId, quantity)
                : undefined
            }
          />
        ))}
      </div>

      {/* Shop footer: vận chuyển + tạm tính (theo item đang chọn) */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-outline-variant pt-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 font-body-sm text-outline">
          <MaterialSymbol name="local_shipping" size="sm" className="text-secondary" />
          {group.estimatedDeliveryLabel && (
            <span className="whitespace-nowrap">{group.estimatedDeliveryLabel}</span>
          )}
          {group.shippingMethodLabel && (
            <span className="whitespace-nowrap">· {group.shippingMethodLabel}</span>
          )}
          {showShippingFee &&
            (shippingFee > 0 ? (
              <span
                className="whitespace-nowrap tabular-nums text-on-surface"
                data-testid="cart-store-shipping"
              >
                · {t("shippingFee")}: {formatVND(shippingFee)}
              </span>
            ) : (
              <span
                className="whitespace-nowrap font-semibold text-secondary"
                data-testid="cart-store-shipping"
              >
                · {t("freeShipping")}
              </span>
            ))}
        </div>
        <div className="ml-auto flex items-center gap-2 whitespace-nowrap">
          <span className="font-body-sm text-outline">{t("shopSubtotal")}</span>
          <span
            className="font-headline-sm font-bold text-on-surface tabular-nums"
            data-testid="cart-store-subtotal"
          >
            {formatVND(footerSubtotal)}
          </span>
        </div>
      </div>
    </div>
  );
}
