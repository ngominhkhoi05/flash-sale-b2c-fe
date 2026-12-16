"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Countdown } from "@/components/common/Countdown";
import { Button } from "@/components/ui/button";
import { MaterialSymbol } from "@/components/ui/material-symbol";

interface ConfirmReservationBannerProps {
  orderCode: string;
  /** Hạn giữ chỗ từ backend (ISO); null → không hiện countdown. */
  expiresAt: string | null;
  /** serverTime - Date.now() (ms) — docs/CLAUDE.md §8.1. */
  serverOffsetMs: number;
  onExpire: () => void;
  onCancel: () => void;
  cancelDisabled?: boolean;
}

/** Banner giữ chỗ Flash Sale: mã đơn + countdown theo giờ server + nút huỷ giữ chỗ. */
export function ConfirmReservationBanner({
  orderCode,
  expiresAt,
  serverOffsetMs,
  onExpire,
  onCancel,
  cancelDisabled,
}: ConfirmReservationBannerProps) {
  const t = useTranslations("storefront.checkout.confirm");
  // Chốt "giờ server hiện tại" một lần khi mount; Countdown tự đếm tiếp.
  const [serverNow] = useState(() => new Date(Date.now() + serverOffsetMs).toISOString());

  return (
    <div className="rounded-xl border border-tertiary/30 bg-tertiary-soft/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="flex items-center gap-2.5 text-sm text-on-surface">
        <MaterialSymbol name="timer" size="[20px]" className="text-tertiary shrink-0" />
        <span>{t("banner", { code: orderCode })}</span>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        {expiresAt && (
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <span>{t("countdownLabel")}</span>
            <Countdown
              endsAt={expiresAt}
              serverNow={serverNow}
              variant="compact"
              onFinish={onExpire}
              labels={{ finished: t("countdownFinished") }}
            />
          </div>
        )}
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={cancelDisabled}>
          {t("cancelReservation")}
        </Button>
      </div>
    </div>
  );
}
