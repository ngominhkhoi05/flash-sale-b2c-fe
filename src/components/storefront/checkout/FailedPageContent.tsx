/**
 * FailedPageContent – Client Component bridging data layer + UI.
 *
 * Sits between the Server Component page and the visual FailedModule.
 *  - Fetch OrderFailedView via useOrderFailedByCode hook when orderCode is present
 *  - Fall back to mock when `orderCode` is missing (dev UI preview)
 *  - Handle loading + error states
 *  - Wire onSelectCod callback to PATCH /api/v1/orders/{id}/payment-method
 */
"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ErrorState } from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  mockOrderFailedView,
  useOrderFailedByCode,
} from "@/features/orders";
import { getOrders, updateOrderPaymentMethod } from "@/features/orders/api";

import { FailedModule } from "./FailedModule";

interface FailedPageContentProps {
  orderCode?: string;
}

export function FailedPageContent({ orderCode }: FailedPageContentProps) {
  const t = useTranslations("storefront.checkout.failed");
  const router = useRouter();
  const code = orderCode?.trim() ?? "";

  const query = useOrderFailedByCode(code);
  const data = code ? query.data : mockOrderFailedView;

  if (code && query.isLoading) {
    return (
      <div
        className="flex flex-col w-full items-center py-space-xl px-margin"
        data-testid="failed-loading"
      >
        <div className="w-full max-w-[560px] bg-surface-container-lowest rounded-2xl shadow-sm p-8 flex flex-col items-center gap-4">
          <Skeleton className="h-7 w-40 rounded-full" />
          <Skeleton className="h-16 w-16 rounded-full" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-72" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (code && (query.isError || !data)) {
    return (
      <div className="flex flex-col w-full items-center py-space-xl px-margin">
        <ErrorState
          title={t("errorTitle")}
          message={t("errorDescription")}
          onRetry={() => {
            void query.refetch();
          }}
        />
      </div>
    );
  }

  const handleSelectCod = async () => {
    if (!code) {
      toast.info("Đang ở chế độ xem thử (chưa có mã đơn hàng).");
      return;
    }
    try {
      const codes = code.split(",").map((c) => c.trim()).filter(Boolean);
      const list = await getOrders({ page: 0, size: 50 });
      const matched = list.items.filter((o) => codes.includes(o.orderCode));
      if (matched.length === 0) {
        toast.error("Không tìm thấy đơn hàng để chuyển sang COD.");
        return;
      }
      await Promise.all(
        matched.map((o) => updateOrderPaymentMethod(o.id, "COD")),
      );
      toast.success("Đã chuyển sang thanh toán khi nhận hàng (COD)!");
      router.push(`/checkout/success?orderCode=${encodeURIComponent(code)}`);
    } catch {
      toast.error("Không thể chuyển sang COD. Vui lòng thử lại.");
    }
  };

  return <FailedModule order={data ?? mockOrderFailedView} onSelectCod={handleSelectCod} />;
}
