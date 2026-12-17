"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { cn } from "@/lib/utils";
import { formatVND } from "@/lib/format";
import { ROUTES } from "@/lib/constants";
import type { BackendCartItem } from "@/features/cart";
import { CartCheckbox } from "./CartCheckbox";
import { CartVariantPicker } from "./CartVariantPicker";

export interface CartItemRowProps {
  item: BackendCartItem;
  isLoading?: boolean;
  onIncrement: () => void;
  onDecrement: () => void;
  onChangeQuantity?: (quantity: number) => void;
  onRemove: () => void;
  /** Có truyền thì hiển thị checkbox chọn để thanh toán. */
  selected?: boolean;
  onToggleSelect?: () => void;
  /** Có truyền thì tên phân loại thành nút mở picker đổi phân loại. */
  onChangeVariant?: (variantId: number, quantity: number) => void;
}

/** Ngưỡng hiển thị cảnh báo "Chỉ còn N sản phẩm". */
const LOW_STOCK_THRESHOLD = 5;

/**
 * 1 row trong cart: image + name + variant + price + qty stepper + remove.
 * Số lượng bị kẹp trong [1, stockQuantity]; nhập 0 = xoá (gọi onRemove 1 lần).
 */
export function CartItemRow({
  item,
  isLoading = false,
  onIncrement,
  onDecrement,
  onChangeQuantity,
  onRemove,
  selected,
  onToggleSelect,
  onChangeVariant,
}: CartItemRowProps) {
  const [variantPickerOpen, setVariantPickerOpen] = useState(false);
  const t = useTranslations("storefront.cart");
  const [prevQuantity, setPrevQuantity] = useState(item.quantity);
  const [inputValue, setInputValue] = useState<string>(String(item.quantity));
  const [isFocused, setIsFocused] = useState(false);
  const isRemovingRef = useRef(false);
  // Enter đã commit → bỏ qua lần commit ở onBlur ngay sau đó (tránh PUT 2 lần).
  const skipBlurCommitRef = useRef(false);
  // stockQuantity có thể thiếu ở dữ liệu cũ → không giới hạn.
  const maxQty =
    typeof item.stockQuantity === "number" && item.stockQuantity > 0
      ? item.stockQuantity
      : Number.POSITIVE_INFINITY;
  const isLowStock =
    Number.isFinite(maxQty) && maxQty <= LOW_STOCK_THRESHOLD;

  if (item.quantity !== prevQuantity) {
    setPrevQuantity(item.quantity);
    if (!isFocused) {
      setInputValue(String(item.quantity));
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    // Chặn dấu âm và mọi ký tự không phải số
    const cleaned = raw.replace(/\D/g, "");

    if (cleaned === "") {
      setInputValue("");
      return;
    }

    // Nếu nhập 01 -> hiển thị 1 (loại bỏ leading zero)
    const parsed = parseInt(cleaned, 10);
    setInputValue(String(parsed));
  }

  function commitValue() {
    const digitsOnly = inputValue.replace(/\D/g, "");
    const parsed = digitsOnly === "" ? 0 : parseInt(digitsOnly, 10);

    // Nếu về 0 -> xóa khỏi giỏ hàng. CHỈ gọi onRemove (1 DELETE) — trước đây
    // gọi thêm onChangeQuantity(0) khiến parent DELETE 2 lần, lần 2 BE trả 404.
    if (parsed <= 0) {
      setInputValue("0");
      if (!isRemovingRef.current) {
        isRemovingRef.current = true;
        onRemove();
      }
      return;
    }

    // Không cho vượt tồn kho (BE sẽ trả CART_400_1).
    const clamped = Math.min(parsed, maxQty);
    setInputValue(String(clamped));
    if (clamped !== item.quantity) {
      if (onChangeQuantity) {
        onChangeQuantity(clamped);
      }
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // Chặn phím dấu âm '-', '+', '.', 'e'
    if (e.key === "-" || e.key === "+" || e.key === "." || e.key === "e") {
      e.preventDefault();
      return;
    }
    if (e.key === "Enter") {
      commitValue();
      skipBlurCommitRef.current = true;
      e.currentTarget.blur();
      // blur() không bắn sự kiện nếu input không focus → reset để lần sau commit bình thường.
      skipBlurCommitRef.current = false;
    }
  }

  return (
    <div
      className="flex items-start gap-3 rounded-xl bg-surface-container-lowest p-3"
      data-testid="cart-item-row"
    >
      {onToggleSelect && (
        <CartCheckbox
          checked={Boolean(selected)}
          onChange={onToggleSelect}
          aria-label={t("selectItem", { name: item.productName })}
          className="mt-8"
        />
      )}
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-surface-container">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt={item.productName}
            width={80}
            height={80}
            className="h-full w-full object-cover"
            unoptimized
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <MaterialSymbol
              name="receipt_long"
              size="lg"
              className="text-outline-variant"
            />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 min-w-0">
        {item.productId ? (
          <Link
            href={ROUTES.PRODUCT_DETAIL(String(item.productId))}
            className="font-label-md text-on-surface line-clamp-2 hover:text-primary hover:underline"
          >
            {item.productName}
          </Link>
        ) : (
          <p className="font-label-md text-on-surface line-clamp-2">
            {item.productName}
          </p>
        )}
        {onChangeVariant && item.productId ? (
          <button
            type="button"
            onClick={() => setVariantPickerOpen(true)}
            disabled={isLoading}
            aria-label={t("changeVariant", { name: item.variantName })}
            className={cn(
              "inline-flex w-fit items-center gap-0.5 rounded-md bg-surface-container/50 px-2 py-0.5 font-body-sm text-outline transition-colors",
              "hover:bg-surface-container hover:text-on-surface",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            <span>{item.variantName}</span>
            <MaterialSymbol name="expand_more" size="sm" />
          </button>
        ) : (
          <p className="font-body-sm text-outline">{item.variantName}</p>
        )}
        <p className="font-label-sm text-outline-variant">
          {formatVND(item.price)}
        </p>
        {isLowStock && (
          <p className="font-label-sm text-error" data-testid="cart-item-low-stock">
            {t("lowStock", { count: maxQty })}
          </p>
        )}
      </div>

      <div className="flex flex-col items-end gap-2">
        <p className="font-headline-sm text-on-surface tabular-nums">
          {formatVND(item.itemSubtotal)}
        </p>
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-outline-variant/60 bg-surface-container-lowest shadow-2xs">
            <button
              type="button"
              onClick={onDecrement}
              disabled={isLoading || item.quantity <= 1}
              aria-label={t("decrement")}
              className={cn(
                "flex h-7 w-7 items-center justify-center text-on-surface transition-colors",
                "hover:bg-surface-container active:scale-95",
                "disabled:cursor-not-allowed disabled:text-outline-variant disabled:opacity-40 disabled:hover:bg-transparent disabled:active:scale-100",
              )}
            >
              <MaterialSymbol name="remove" size="sm" />
            </button>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={inputValue}
              disabled={isLoading}
              aria-label={t("quantity")}
              data-testid="cart-item-qty"
              onChange={handleInputChange}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                setIsFocused(false);
                if (skipBlurCommitRef.current) return;
                commitValue();
              }}
              onKeyDown={handleKeyDown}
              className={cn(
                "h-7 w-11 border-x border-outline-variant/40 bg-transparent px-1 text-center font-label-md font-semibold text-on-surface tabular-nums",
                "focus:bg-surface-container/40 focus:outline-none focus:ring-1 focus:ring-primary/40",
                "disabled:cursor-not-allowed disabled:text-outline-variant",
              )}
            />
            <button
              type="button"
              onClick={onIncrement}
              disabled={isLoading || item.quantity >= maxQty}
              aria-label={t("increment")}
              className={cn(
                "flex h-7 w-7 items-center justify-center text-on-surface transition-colors",
                "hover:bg-surface-container active:scale-95",
                "disabled:cursor-not-allowed disabled:text-outline-variant disabled:opacity-40 disabled:hover:bg-transparent disabled:active:scale-100",
              )}
            >
              <MaterialSymbol name="add" size="sm" />
            </button>
          </div>

          <button
            type="button"
            onClick={onRemove}
            disabled={isLoading}
            aria-label={t("remove")}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-lg text-outline transition-colors",
              "hover:bg-error-container/40 hover:text-error active:scale-95",
              "disabled:cursor-not-allowed disabled:opacity-40",
            )}
          >
            <MaterialSymbol name="delete" size="[18px]" />
          </button>
        </div>
      </div>
      {onChangeVariant && item.productId ? (
        <CartVariantPicker
          open={variantPickerOpen}
          onOpenChange={setVariantPickerOpen}
          item={item}
          isSubmitting={isLoading}
          onConfirm={(variantId, quantity) => {
            setVariantPickerOpen(false);
            onChangeVariant(variantId, quantity);
          }}
        />
      ) : null}
    </div>
  );
}
