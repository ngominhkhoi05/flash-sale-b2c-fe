/**
 * QrPaymentPageContent – Client Component bridging data layer + UI.
 *
 * Sits between the Server Component page and the visual QrPaymentModule.
 * Batch E (2026-12-17, purchase-flow plan):
 *  - Trạng thái từng đơn lấy từ `GET /orders/by-codes` (useConfirmOrders), polling 3s;
 *    dừng khi terminal (SUCCESS / FAILED) hoặc quá `expiresAt` theo giờ server (#19).
 *  - Giỏ nhiều shop thanh toán lần lượt: QR của đơn chưa trả đầu tiên (`/qr` 1 mã) (#21, Q3).
 *  - FAILED → /checkout/failed; hết hạn → /checkout/expired; tất cả đã trả → /checkout/success.
 *  - Countdown theo giờ server (`serverOffsetMs`) (#26).
 *  - Mock chỉ khi `isMockMode()`; tải → Skeleton; lỗi → ErrorState (#8).
 *  - WS `PAYMENT_STATUS_CHANGED` chỉ là thông báo → refetch REST (rule WS).
 *  - Tự query ZaloPay mỗi 5s cho đơn đang trả (useZaloPayStatusSync): callback ZaloPay
 *    có thể không tới BE, khi đó `/orders/by-codes` mãi PENDING dù đã trả.
 */
"use client";

import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ErrorState } from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { QrPaymentModule } from "@/components/storefront/checkout/QrPaymentModule";
import { mockQrOrderDetail } from "@/features/checkout/mocks";
import { useOrderForQr } from "@/features/checkout/hooks";
import { useQueryZaloPayPayment, useZaloPayStatusSync } from "@/features/checkout/usePayment";
import { useConfirmCodPayments, useConfirmOrders } from "@/features/orders/hooks";
import { resolveQrPaymentState, type ConfirmOrdersData } from "@/features/orders/types";
import { useFlashSaleWs } from "@/hooks/useFlashSaleWs";
import { ApiError, isMockMode } from "@/lib/api/client";
import { ROUTES } from "@/lib/constants";

/** Polling trạng thái thanh toán (docs/CLAUDE.md §8.5: 3 giây/lần). */
const QR_STATUS_POLL_MS = 3_000;

interface QrPaymentPageContentProps {
  orderCode?: string;
}

function parseCodes(orderCode?: string): string[] {
  return (orderCode ?? "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
}

function stateOf(data: ConfirmOrdersData | undefined) {
  if (!data) return null;
  return resolveQrPaymentState(data.orders, Date.now() + data.serverOffsetMs);
}

/**
 * Polling tiếp khi còn chờ thanh toán; dừng khi terminal / hết hạn.
 * Chưa có data (lần tải đầu lỗi, vd 404) → không polling: TanStack v5 đặt lại
 * status về `pending` mỗi lần refetch khi chưa có data → kẹt skeleton.
 */
function pollInterval(data: ConfirmOrdersData | undefined): number | false {
  return stateOf(data)?.kind === "pending" ? QR_STATUS_POLL_MS : false;
}

function PageShell({ children }: { children: ReactNode }) {
  return <div className="max-w-[720px] mx-auto py-10 px-4">{children}</div>;
}

export function QrPaymentPageContent({ orderCode }: QrPaymentPageContentProps) {
  const router = useRouter();
  const t = useTranslations("storefront.checkout.qrPayment");
  const tError = useTranslations("error");
  const redirectedRef = useRef(false);

  const codes = useMemo(() => parseCodes(orderCode), [orderCode]);
  const csv = codes.join(",");
  const mockMode = isMockMode();

  const statusQuery = useConfirmOrders(mockMode ? "" : csv, {
    refetchInterval: pollInterval,
  });
  const state = stateOf(statusQuery.data);
  const current = state?.kind === "pending" ? state.current : null;

  const qrQuery = useOrderForQr(current?.orderCode ?? "");
  const queryMut = useQueryZaloPayPayment();
  // Chỉ bật khi QR đã tải (payment đã tồn tại) để không tạo trùng giao dịch ZaloPay.
  const zaloPaySync = useZaloPayStatusSync(current?.id ?? null, {
    enabled: !mockMode && !!qrQuery.data?.qrCodeUrl,
  });
  const codMut = useConfirmCodPayments();

  const redirect = useCallback(
    (path: string) => {
      if (redirectedRef.current) return;
      redirectedRef.current = true;
      router.replace(path);
    },
    [router],
  );

  const goSuccess = useCallback(() => {
    if (!redirectedRef.current) toast.success(t("completedToast"));
    redirect(`${ROUTES.CHECKOUT_SUCCESS}?orderCode=${encodeURIComponent(csv)}`);
  }, [redirect, csv, t]);

  // Điều hướng theo trạng thái BE (chỉ tin backend, §8.5).
  const stateKind = state?.kind;
  const stateCode = state && "orderCode" in state ? state.orderCode : "";
  useEffect(() => {
    if (stateKind === "success") goSuccess();
    if (stateKind === "failed") {
      redirect(`${ROUTES.CHECKOUT_FAILED}?orderCode=${encodeURIComponent(stateCode)}`);
    }
    if (stateKind === "expired") {
      redirect(`${ROUTES.CHECKOUT_EXPIRED}?orderCode=${encodeURIComponent(stateCode)}`);
    }
  }, [stateKind, stateCode, goSuccess, redirect]);

  // WS chỉ là notification → refetch REST.
  const refetchStatus = statusQuery.refetch;

  // ZaloPay báo đã trả → BE đã cập nhật đơn; refetch ngay thay vì chờ chu kỳ polling.
  const zaloPaySyncStatus = zaloPaySync.data?.status;
  useEffect(() => {
    if (zaloPaySyncStatus === "SUCCESS") void refetchStatus();
  }, [zaloPaySyncStatus, refetchStatus]);
  useFlashSaleWs(
    useMemo(
      () => ({
        enabled: codes.length > 0 && !mockMode,
        subscribeOrderCodes: codes,
        onMessage: (event) => {
          if (event?.eventType !== "PAYMENT_STATUS_CHANGED") return;
          void refetchStatus();
        },
      }),
      [codes, mockMode, refetchStatus],
    ),
  );

  const handleExpire = useCallback(() => {
    if (current) {
      redirect(`${ROUTES.CHECKOUT_EXPIRED}?orderCode=${encodeURIComponent(current.orderCode)}`);
    }
  }, [current, redirect]);

  const errorMessage = (err: unknown) =>
    err instanceof ApiError && tError.has(err.code) ? tError(err.code) : t("actionError");

  // ── Mock mode (NEXT_PUBLIC_USE_MOCK=true) — chỉ để dev UI ─────────────
  if (mockMode) {
    return <QrPaymentModule order={mockQrOrderDetail} onComplete={() => {}} />;
  }

  if (codes.length === 0) {
    return (
      <PageShell>
        <ErrorState
          title={t("missingCodeTitle")}
          message={t("missingCodeMessage")}
          onRetry={() => router.push(ROUTES.ORDERS)}
          retryLabel={t("goToOrders")}
        />
      </PageShell>
    );
  }

  if (statusQuery.isError || qrQuery.isError || state?.kind === "empty") {
    return (
      <PageShell>
        <ErrorState
          title={t("loadErrorTitle")}
          message={t("loadErrorMessage")}
          onRetry={() => {
            void statusQuery.refetch();
            if (current) void qrQuery.refetch();
          }}
        />
      </PageShell>
    );
  }

  const qr = qrQuery.data;
  if (state?.kind !== "pending" || !qr) {
    // Đang tải, hoặc đang chuyển trang (success / failed / expired).
    return (
      <div
        className="max-w-[1240px] w-full mx-auto px-4 lg:px-8 pt-6 pb-16 grid grid-cols-1 md:grid-cols-2 gap-6"
        data-testid="qr-loading"
      >
        <Skeleton className="h-[520px] w-full rounded-xl" />
        <Skeleton className="h-[520px] w-full rounded-xl" />
      </div>
    );
  }

  if (!qr.qrCodeUrl) {
    return (
      <PageShell>
        <ErrorState
          title={t("qrUnavailableTitle")}
          message={t("qrUnavailableMessage")}
          onRetry={() => void qrQuery.refetch()}
        />
      </PageShell>
    );
  }

  const pending = state;

  // "Tôi đã hoàn tất": query ZaloPay theo orderId của đơn đang trả (Q4: by-code chỉ nhận 1 mã).
  const handleComplete = async () => {
    try {
      const res = await queryMut.mutateAsync(pending.current.id);
      await statusQuery.refetch();
      if (res.status !== "SUCCESS") toast.info(t("pendingConfirmation"));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  // COD: xác nhận từng đơn chưa thanh toán (POST /orders/{id}/payment/cod).
  const handleCod = async () => {
    try {
      await codMut.mutateAsync(pending.unpaidOrderIds);
      goSuccess();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <QrPaymentModule
      key={pending.current.orderCode}
      order={qr}
      onComplete={handleComplete}
      onSelectCod={handleCod}
      serverOffsetMs={statusQuery.data?.serverOffsetMs ?? 0}
      onExpire={handleExpire}
      progress={{ current: pending.position, total: pending.total }}
      busy={queryMut.isPending || codMut.isPending}
    />
  );
}
