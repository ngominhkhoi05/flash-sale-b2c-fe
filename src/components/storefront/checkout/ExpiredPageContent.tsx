/**
 * ExpiredPageContent – Client Component bridging data layer + UI.
 *
 * Sits between the Server Component page and the visual ExpiredModule.
 *  - Fetch OrderExpiredView via useOrderExpiredByCode hook when orderCode is present
 *  - Fall back to mock when `orderCode` is missing (dev UI preview)
 *  - Handle loading + error states
 */
"use client";

import { useTranslations } from "next-intl";

import { ErrorState } from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  mockOrderExpiredView,
  useOrderExpiredByCode,
} from "@/features/orders";

import { ExpiredModule } from "./ExpiredModule";

interface ExpiredPageContentProps {
  orderCode?: string;
}

export function ExpiredPageContent({ orderCode }: ExpiredPageContentProps) {
  const t = useTranslations("storefront.checkout.expired");
  const code = orderCode?.trim() ?? "";

  const query = useOrderExpiredByCode(code);
  const data = code ? query.data : mockOrderExpiredView;

  if (code && query.isLoading) {
    return (
      <div
        className="flex flex-col w-full items-center py-space-xl px-margin"
        data-testid="expired-loading"
      >
        <div className="w-full max-w-[560px] bg-surface-container-lowest rounded-2xl shadow-sm p-8 flex flex-col items-center gap-4">
          <Skeleton className="h-7 w-40 rounded-full" />
          <Skeleton className="h-16 w-16 rounded-full" />
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-72" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-[10px]" />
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

  return <ExpiredModule order={data ?? mockOrderExpiredView} />;
}
