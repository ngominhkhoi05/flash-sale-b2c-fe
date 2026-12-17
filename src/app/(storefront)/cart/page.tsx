/**
 * Trang Giỏ hàng (Storefront) — `/cart`.
 * Subplan B (2026-10-18): wire real cart API.
 *
 * Auth: AuthGuard yêu cầu login. Khi chưa auth → redirect /login?redirect=/cart.
 *
 * States: loading (skeleton), error (retry), empty (EmptyState), has-items (list).
 *
 * 2026-12-17: tổng thanh toán = BE `totalAmount` (gồm phí ship từng shop),
 * khoá theo từng item đang pending, xoá tất cả (ConfirmDialog), lỗi BE hiển thị
 * message BE (BE trả `code` là số HTTP, không phải CART_*).
 * Chọn sản phẩm để thanh toán: mặc định chọn tất cả; summary tính theo item đã
 * chọn (selectCartItems — dùng chung với /checkout); chọn một phần →
 * `/checkout?items=<cartItemId,...>`.
 *
 * @see src/features/cart/hooks.ts – useCart, useUpdateCartItem, useRemoveCartItem
 * @see src/components/auth/AuthGuard.tsx – client-side auth guard
 * @see src/components/storefront/cart/CartStoreGroupCard.tsx
 * @see src/components/storefront/cart/CartSummary.tsx
 */
"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { Button } from "@/components/ui/button";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { CartCheckbox } from "@/components/storefront/cart/CartCheckbox";
import { CartStoreGroupCard } from "@/components/storefront/cart/CartStoreGroupCard";
import { CartSummary } from "@/components/storefront/cart/CartSummary";
import {
  selectCartItems,
  serializeSelectedItemIds,
  type BackendCartStoreGroup,
  useCart,
  useChangeCartItemVariant,
  useClearCart,
  useRemoveCartItem,
  useUpdateCartItem,
} from "@/features/cart";
import { ROUTES } from "@/lib/constants";
import { formatVND } from "@/lib/format";
import { ApiError } from "@/lib/api/client";

function CartContent() {
  const t = useTranslations("storefront.cart");
  const router = useRouter();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  // Lưu item BỎ chọn (mặc định chọn tất cả; item mới thêm tự được chọn).
  const [deselectedIds, setDeselectedIds] = useState<ReadonlySet<number>>(
    () => new Set(),
  );

  /**
   * Map lỗi → message. Ưu tiên bản dịch FE nếu `code` là mã CART_* đã có key;
   * BE hiện trả `code` = số HTTP (400/404) kèm `message` tiếng Việt → dùng message BE.
   */
  function showCartError(err: unknown) {
    if (err instanceof ApiError) {
      const key = `toast.cartError.${String(err.code)}`;
      if (t.has(key)) {
        toast.error(t(key));
        return;
      }
      if (err.message) {
        toast.error(err.message);
        return;
      }
    }
    toast.error(t("toast.cartError.GENERIC"));
  }

  const cartQuery = useCart();
  const updateMut = useUpdateCartItem({ onError: showCartError });
  const removeMut = useRemoveCartItem({ onError: showCartError });
  const changeVariantMut = useChangeCartItemVariant({ onError: showCartError });
  const clearMut = useClearCart({
    onSuccess: () => {
      setConfirmClearOpen(false);
      toast.success(t("toast.cleared"));
    },
    onError: (err) => {
      setConfirmClearOpen(false);
      showCartError(err);
    },
  });

  const data = cartQuery.data;
  const storeGroups = useMemo(() => data?.storeGroups ?? [], [data]);
  const totalItems = data?.totalItems ?? 0;
  const storeCount = storeGroups.length;

  // ── Chọn sản phẩm ───────────────────────────────────────────────
  const allItemIds = useMemo(
    () => storeGroups.flatMap((g) => g.items.map((it) => it.id)),
    [storeGroups],
  );
  const selectedIds = useMemo(
    () => new Set(allItemIds.filter((id) => !deselectedIds.has(id))),
    [allItemIds, deselectedIds],
  );
  const allSelected = allItemIds.length > 0 && selectedIds.size === allItemIds.length;
  const selectedCart = useMemo(
    () => (data ? selectCartItems(data, allSelected ? null : selectedIds) : undefined),
    [data, allSelected, selectedIds],
  );
  const selectedItemCount = selectedCart?.totalItems ?? 0;
  const subtotal = selectedCart?.subtotal ?? selectedCart?.grandTotal ?? 0;
  const shippingFee = selectedCart?.totalShippingFee ?? 0;
  const totalAmount = selectedCart?.totalAmount ?? subtotal + shippingFee;
  const selectedStoreCount = selectedCart?.storeGroups.length ?? 0;

  function toggleItem(itemId: number) {
    setDeselectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  }

  function toggleStore(group: BackendCartStoreGroup) {
    const ids = group.items.map((it) => it.id);
    const allInStoreSelected = ids.every((id) => selectedIds.has(id));
    setDeselectedIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (allInStoreSelected) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  function toggleAll() {
    setDeselectedIds(allSelected ? new Set(allItemIds) : new Set());
  }

  /** Chỉ khoá item đang có request — item khác vẫn thao tác được. */
  function isItemPending(itemId: number): boolean {
    return (
      (updateMut.isPending && updateMut.variables?.itemId === itemId) ||
      (removeMut.isPending && removeMut.variables?.itemId === itemId) ||
      (changeVariantMut.isPending && changeVariantMut.variables?.itemId === itemId)
    );
  }

  // ── Handlers ────────────────────────────────────────────────────
  function handleUpdateQty(itemId: number, quantity: number) {
    if (quantity < 1) {
      handleRemoveItem(itemId);
      return;
    }
    updateMut.mutate({ itemId, quantity });
  }

  function handleRemoveItem(itemId: number) {
    removeMut.mutate({ itemId });
  }

  function handleChangeVariant(itemId: number, variantId: number, quantity: number) {
    changeVariantMut.mutate(
      { itemId, variantId, quantity },
      { onSuccess: () => toast.success(t("toast.variantChanged")) },
    );
  }

  function handleCheckout() {
    if (selectedIds.size === 0) return;
    if (allSelected) {
      router.push(ROUTES.CHECKOUT);
      return;
    }
    // Giữ thứ tự hiển thị trong giỏ.
    const ids = allItemIds.filter((id) => selectedIds.has(id));
    router.push(`${ROUTES.CHECKOUT}?items=${serializeSelectedItemIds(ids)}`);
  }

  function goShopping() {
    router.push(ROUTES.HOME);
  }

  // ── Loading state ───────────────────────────────────────────────
  if (cartQuery.isLoading) {
    return <CartSkeleton />;
  }

  // ── Error state ─────────────────────────────────────────────────
  if (cartQuery.isError) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <h1 className="mb-6 text-2xl font-semibold text-on-surface">
          {t("title")}
        </h1>
        <ErrorState
          title={t("errorTitle")}
          message={t("errorDescription")}
          onRetry={() => cartQuery.refetch()}
        />
      </div>
    );
  }

  // ── Empty state ─────────────────────────────────────────────────
  if (totalItems <= 0 || storeCount === 0) {
    return (
      <div className="mx-auto max-w-3xl py-8">
        <h1 className="mb-6 text-2xl font-semibold text-on-surface">
          {t("title")}
        </h1>
        <EmptyState
          icon={<ShoppingCart className="h-6 w-6" aria-hidden />}
          title={t("empty")}
          description={t("emptyDescription")}
          actionLabel={t("continueShopping")}
          onAction={goShopping}
        />
      </div>
    );
  }

  // ── Has-items state ─────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-screen-xl px-4 py-6 pb-28 lg:pb-6">
      <nav className="mb-3 flex items-center gap-1.5 font-label-sm text-outline" aria-label="breadcrumb">
        <Link href={ROUTES.HOME} className="hover:text-primary">
          {t("breadcrumbHome")}
        </Link>
        <span aria-hidden>/</span>
        <span className="font-semibold text-on-surface">{t("title")}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-on-surface">
          {t("title")}
          <span
            className="rounded-full border border-outline-variant bg-surface-container-lowest px-2.5 py-0.5 text-sm font-normal text-outline"
            data-testid="cart-title-count"
          >
            {t("titleCount", { count: totalItems })}
          </span>
        </h1>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setConfirmClearOpen(true)}
          disabled={clearMut.isPending}
        >
          <MaterialSymbol name="delete_sweep" size="sm" />
          {t("clearAll")}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: chọn tất cả + store groups */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-surface-container-lowest px-4 py-3 font-label-md text-on-surface shadow-sm">
            <CartCheckbox
              checked={allSelected}
              indeterminate={selectedIds.size > 0}
              onChange={toggleAll}
              aria-label={t("selectAll", {
                selected: selectedIds.size,
                total: allItemIds.length,
              })}
            />
            <span aria-hidden>
              {t("selectAll", { selected: selectedIds.size, total: allItemIds.length })}
            </span>
          </label>
          {storeGroups.map((group) => (
            <CartStoreGroupCard
              key={group.storeId}
              group={group}
              disabled={clearMut.isPending}
              isItemPending={isItemPending}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              selectedIds={selectedIds}
              onToggleItem={toggleItem}
              onToggleStore={toggleStore}
              onChangeVariant={handleChangeVariant}
              selectedGroup={
                allSelected
                  ? undefined
                  : (selectedCart?.storeGroups.find((g) => g.storeId === group.storeId) ??
                    null)
              }
            />
          ))}
        </div>

        {/* Right: sticky summary */}
        <div className="lg:col-span-1">
          <CartSummary
            totalItems={selectedItemCount}
            storeCount={selectedStoreCount}
            subtotal={subtotal}
            shippingFee={shippingFee}
            totalAmount={totalAmount}
            onCheckout={handleCheckout}
          />
        </div>
      </div>

      {/* Mobile sticky checkout bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-outline-variant bg-surface-container-lowest p-3 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] text-outline uppercase">{t("grandTotal")}</p>
            <p
              className="text-lg font-bold text-primary tabular-nums"
              data-testid="cart-mobile-total"
            >
              {formatVND(totalAmount)}
            </p>
          </div>
          <Button
            onClick={handleCheckout}
            disabled={selectedIds.size === 0}
            className="h-11 flex-1 max-w-[180px]"
          >
            {t("checkout")}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title={t("clearConfirmTitle")}
        description={t("clearConfirmDescription", { count: totalItems })}
        confirmLabel={t("clearConfirm")}
        cancelLabel={t("cancel")}
        tone="danger"
        loading={clearMut.isPending}
        onConfirm={() => clearMut.mutate()}
      />
    </div>
  );
}

/** Skeleton: dùng cho AuthGuard (chưa hydrate) và lúc đang tải giỏ hàng. */
function CartSkeleton() {
  return (
    <div
      className="mx-auto max-w-3xl py-8 animate-pulse"
      data-testid="cart-skeleton"
    >
      <div className="mb-6 h-8 w-48 rounded bg-surface-container" />
      <div className="space-y-3">
        <div className="h-20 rounded-lg bg-surface-container" />
        <div className="h-20 rounded-lg bg-surface-container" />
        <div className="h-20 rounded-lg bg-surface-container" />
      </div>
    </div>
  );
}

export default function GioHangPage() {
  return (
    <AuthGuard fallback={<CartSkeleton />}>
      <CartContent />
    </AuthGuard>
  );
}
