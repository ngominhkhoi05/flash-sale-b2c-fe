/**
 * SuccessPageContent – Client Component bridging data layer + UI.
 *
 * Sits between the Server Component page and the visual SuccessModule.
 *  - Fetch OrderSuccessView via useOrderSuccessByCode hook
 *  - Mock chỉ khi `isMockMode()` (docs/CLAUDE.md §7); thiếu orderCode → EmptyState
 *  - Chỉ báo "thành công" theo trạng thái BE (Batch E #9, §8.5):
 *    ZaloPay chưa SUCCESS → về /checkout/qr; COD chưa CONFIRMED → báo chưa xác nhận.
 */
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { mockOrderSuccessView, useOrderSuccessByCode } from "@/features/orders";
import { resolveSuccessGate } from "@/features/orders/types";
import { isMockMode } from "@/lib/api/client";
import { ROUTES } from "@/lib/constants";

import { SuccessModule } from "./SuccessModule";

interface SuccessPageContentProps {
  orderCode?: string;
}

export function SuccessPageContent({ orderCode }: SuccessPageContentProps) {
  const t = useTranslations("storefront.checkout.success");
  const router = useRouter();
  const code = orderCode?.trim() ?? "";

  const query = useOrderSuccessByCode(code);
  // Mock chỉ dùng khi bật NEXT_PUBLIC_USE_MOCK (rule §7).
  const data = query.data ?? (isMockMode() ? mockOrderSuccessView : undefined);
  const gate = data ? resolveSuccessGate(data.orders) : null;

  useEffect(() => {
    if (gate === "awaitingPayment" && code) {
      router.replace(`/checkout/qr?orderCode=${encodeURIComponent(code)}`);
    }
  }, [gate, code, router]);

  // ── Loading state (kể cả lúc đang chuyển về trang QR) ─
  if (query.isLoading || gate === "awaitingPayment") {
    return (
      <div
        className="flex flex-col w-full items-center py-space-xl px-margin"
        data-testid="success-loading"
      >
        <div className="w-full max-w-[560px] bg-surface-container-lowest rounded-2xl shadow-sm p-8 flex flex-col items-center gap-4">
          <Skeleton className="h-7 w-40 rounded-full" />
          <Skeleton className="h-16 w-16 rounded-full" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-72" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-[10px]" />
        </div>
      </div>
    );
  }

  // ── Error state ──────────────────────────────────────
  if (query.isError) {
    return (
      <div className="flex flex-col w-full items-center py-space-xl px-margin">
        <ErrorState
          title={t("errorTitle")}
          message={t("errorDescription")}
          onRetry={() => query.refetch()}
        />
      </div>
    );
  }

  // ── Empty state (thiếu mã / API trả về rỗng) ─────────
  if (!data || data.orderCodes.length === 0) {
    return (
      <div className="flex flex-col w-full items-center py-space-xl px-margin">
        <EmptyState
          icon={
            <MaterialSymbol
              name="receipt_long"
              size="3xl"
              className="text-on-surface-variant"
            />
          }
          title={t("emptyTitle")}
          description={t("emptyDescription")}
        />
      </div>
    );
  }

  // ── COD chưa được BE xác nhận → không báo thành công ─
  if (gate === "codNotConfirmed") {
    return (
      <div className="flex flex-col w-full items-center py-space-xl px-margin">
        <ErrorState
          title={t("codPendingTitle")}
          message={t("codPendingMessage")}
          onRetry={() => router.push(ROUTES.ORDERS)}
          retryLabel={t("goToOrders")}
        />
      </div>
    );
  }

  return <SuccessModule order={data} />;
}
