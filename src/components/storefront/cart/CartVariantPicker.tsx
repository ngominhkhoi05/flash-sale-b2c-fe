"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BackendCartItem } from "@/features/cart";
import { useProductDetailById } from "@/features/products";
import { formatVND } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface CartVariantPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: BackendCartItem;
  isSubmitting?: boolean;
  /** variantId mới + số lượng (đã kẹp theo tồn kho variant mới). */
  onConfirm: (variantId: number, quantity: number) => void;
}

interface PickerVariant {
  id: number;
  variantName: string;
  originalPrice: number;
  stockQuantity: number;
  status: string;
}

function isUnavailable(v: PickerVariant): boolean {
  return v.status !== "ACTIVE" || v.stockQuantity <= 0;
}

/**
 * Dialog chọn lại phân loại cho 1 dòng giỏ hàng. Tải variant qua
 * `GET /products/{productId}` (chỉ khi mở). Variant hết hàng/ngừng bán bị khoá.
 */
export function CartVariantPicker({
  open,
  onOpenChange,
  item,
  isSubmitting = false,
  onConfirm,
}: CartVariantPickerProps) {
  const t = useTranslations("storefront.cart");
  const productQuery = useProductDetailById(open ? item.productId : null);
  const [pickedId, setPickedId] = useState<number>(item.variantId);

  const variants: PickerVariant[] = productQuery.data?.variants ?? [];
  const picked = variants.find((v) => v.id === pickedId);
  const isChanged = pickedId !== item.variantId && picked != null && !isUnavailable(picked);
  const quantity = picked ? Math.min(item.quantity, picked.stockQuantity) : item.quantity;

  function handleOpenChange(next: boolean) {
    if (!next) setPickedId(item.variantId);
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("variantPickerTitle")}</DialogTitle>
          <DialogDescription>{item.productName}</DialogDescription>
        </DialogHeader>

        {productQuery.isLoading && (
          <div className="flex flex-wrap gap-2" aria-busy>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-9 w-24 animate-pulse rounded-lg bg-surface-container" />
            ))}
          </div>
        )}

        {productQuery.isError && (
          <p className="font-body-sm text-error" role="alert">
            {t("variantLoadError")}
          </p>
        )}

        {variants.length > 0 && (
          <div className="flex flex-col gap-3">
            <div
              role="radiogroup"
              aria-label={t("variantPickerTitle")}
              className="flex max-h-64 flex-wrap gap-2 overflow-y-auto"
            >
              {variants.map((v) => {
                const unavailable = isUnavailable(v);
                const isCurrent = v.id === item.variantId;
                return (
                  <label
                    key={v.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 font-body-sm transition-colors",
                      pickedId === v.id
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-outline-variant text-on-surface hover:border-primary",
                      unavailable && "cursor-not-allowed opacity-40 hover:border-outline-variant",
                    )}
                  >
                    <input
                      type="radio"
                      name={`variant-${item.id}`}
                      className="sr-only"
                      checked={pickedId === v.id}
                      disabled={unavailable && !isCurrent}
                      onChange={() => setPickedId(v.id)}
                    />
                    <span>{v.variantName}</span>
                    {isCurrent && (
                      <span className="text-[10px] text-outline">({t("currentVariant")})</span>
                    )}
                    {unavailable && !isCurrent && (
                      <span className="text-[10px]">({t("outOfStock")})</span>
                    )}
                  </label>
                );
              })}
            </div>

            {picked && (
              <div className="flex items-center justify-between rounded-lg bg-surface-container/40 px-3 py-2 font-body-sm">
                <span
                  className="font-semibold text-primary tabular-nums"
                  data-testid="variant-picker-price"
                >
                  {formatVND(picked.originalPrice)}
                </span>
                <span className="text-outline">
                  {t("variantStock", { count: picked.stockQuantity })}
                </span>
              </div>
            )}

            {isChanged && quantity < item.quantity && (
              <p className="font-label-sm text-error">
                {t("variantQtyAdjusted", { count: quantity })}
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="secondary" onClick={() => handleOpenChange(false)} disabled={isSubmitting}>
            {t("cancel")}
          </Button>
          <Button
            onClick={() => picked && onConfirm(picked.id, quantity)}
            disabled={!isChanged || isSubmitting}
          >
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
