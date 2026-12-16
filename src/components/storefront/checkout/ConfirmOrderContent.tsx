"use client";

/**
 * ConfirmOrderContent – trang xác nhận đơn giữ chỗ Flash Sale (`/checkout/confirm`).
 *
 * Batch C (2026-12-16, purchase-flow plan):
 *  - #3  chỉ ZaloPay QR + COD (không thu thập dữ liệu thẻ).
 *  - #4  COD → POST /orders/{id}/payment/cod cho từng đơn.
 *  - #16/#17 địa chỉ phẳng của đơn, read-only.
 *  - #18 countdown theo expiresAt + offset giờ server; huỷ giữ chỗ qua ConfirmDialog.
 */
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ErrorState } from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { useCancelReservation } from "@/features/flash-sale/hooks";
import { useConfirmCodPayments, useConfirmOrders } from "@/features/orders/hooks";
import type { OrderResponse } from "@/features/orders/types";
import { ApiError } from "@/lib/api/client";
import { ROUTES } from "@/lib/constants";

import { ConfirmOrderAddress } from "./ConfirmOrderAddress";
import { ConfirmOrderItems } from "./ConfirmOrderItems";
import { ConfirmOrderSummary } from "./ConfirmOrderSummary";
import { ConfirmPaymentMethods, type ConfirmPaymentMethod } from "./ConfirmPaymentMethods";
import { ConfirmReservationBanner } from "./ConfirmReservationBanner";

interface ConfirmOrderContentProps {
  orderCode?: string;
}

/** Hạn giữ chỗ sớm nhất trong các đơn (backend trả). */
function earliestExpiry(orders: OrderResponse[]): string | null {
  const times = orders
    .map((o) => o.expiresAt)
    .filter((v): v is string => Boolean(v))
    .sort((a, b) => Date.parse(a) - Date.parse(b));
  return times[0] ?? null;
}

export function ConfirmOrderContent({ orderCode }: ConfirmOrderContentProps) {
  const t = useTranslations("storefront.checkout.confirm");
  const tError = useTranslations("error");
  const router = useRouter();
  const code = orderCode?.trim() ?? "";

  const query = useConfirmOrders(code);
  const codMut = useConfirmCodPayments();
  const cancelMut = useCancelReservation();
  const [paymentMethod, setPaymentMethod] = useState<ConfirmPaymentMethod>("ZALOPAY");
  const [cancelOpen, setCancelOpen] = useState(false);

  const handleExpire = useCallback(() => {
    router.replace(`${ROUTES.CHECKOUT_EXPIRED}?orderCode=${encodeURIComponent(code)}`);
  }, [router, code]);

  const errorMessage = (err: unknown, fallbackKey: "codError" | "cancelError") =>
    err instanceof ApiError && tError.has(err.code) ? tError(err.code) : t(fallbackKey);

  if (!code) {
    return (
      <div className="max-w-[720px] mx-auto py-10 px-4">
        <ErrorState
          title={t("missingCodeTitle")}
          message={t("missingCodeMessage")}
          onRetry={() => router.push(ROUTES.FLASH_SALE)}
        />
      </div>
    );
  }

  if (query.isLoading) {
    return (
      <div className="max-w-[1040px] mx-auto py-8 px-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
        <Skeleton className="lg:col-span-4 h-64 w-full rounded-xl" />
      </div>
    );
  }

  const orders = query.data?.orders ?? [];
  if (query.isError || orders.length === 0) {
    return (
      <div className="max-w-[720px] mx-auto py-10 px-4">
        <ErrorState
          title={t("loadErrorTitle")}
          message={t("loadErrorMessage")}
          onRetry={() => void query.refetch()}
        />
      </div>
    );
  }

  const busy = codMut.isPending || cancelMut.isPending;

  const handleSubmit = async () => {
    if (paymentMethod === "ZALOPAY") {
      router.push(`/checkout/qr?orderCode=${encodeURIComponent(code)}`);
      return;
    }
    try {
      await codMut.mutateAsync(orders.map((o) => o.id));
      toast.success(t("codSuccess"));
      router.push(`${ROUTES.CHECKOUT_SUCCESS}?orderCode=${encodeURIComponent(code)}`);
    } catch (err) {
      toast.error(errorMessage(err, "codError"));
    }
  };

  const handleCancelReservation = async () => {
    try {
      await cancelMut.mutateAsync(code);
      setCancelOpen(false);
      toast.success(t("cancelSuccess"));
      router.replace(ROUTES.FLASH_SALE);
    } catch (err) {
      toast.error(errorMessage(err, "cancelError"));
    }
  };

  return (
    <div className="max-w-[1040px] mx-auto py-6 px-4 space-y-5">
      <ConfirmReservationBanner
        orderCode={code}
        expiresAt={earliestExpiry(orders)}
        serverOffsetMs={query.data?.serverOffsetMs ?? 0}
        onExpire={handleExpire}
        onCancel={() => setCancelOpen(true)}
        cancelDisabled={busy}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          <ConfirmOrderAddress order={orders[0]} />
          <ConfirmOrderItems orders={orders} />
          <ConfirmPaymentMethods value={paymentMethod} onChange={setPaymentMethod} disabled={busy} />
        </div>
        <div className="lg:col-span-4">
          <ConfirmOrderSummary
            orders={orders}
            paymentMethod={paymentMethod}
            submitting={codMut.isPending}
            onSubmit={handleSubmit}
          />
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={t("cancelDialogTitle", { code })}
        description={t("cancelDialogDescription")}
        confirmLabel={t("cancelReservation")}
        cancelLabel={t("cancelDialogDismiss")}
        tone="danger"
        loading={cancelMut.isPending}
        onConfirm={handleCancelReservation}
      />
    </div>
  );
}
