/**
 * VoucherPickerModal – Modal chọn voucher (shop hoặc sàn).
 *
 * Mỗi voucher hiện mức giảm + đơn tối thiểu. Khi truyền `orderAmount`, voucher
 * chưa đạt `minOrderValue` bị khoá và ghi số tiền còn thiếu (tránh gọi BE rồi
 * nhận lỗi chung chung) — purchase-flow fix A#12 / D#24.
 * Stitch reference: ui-code-dump.md L584–654.
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import Decimal from "decimal.js";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { formatVND } from "@/lib/format";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import type { Voucher } from "@/features/checkout";

interface VoucherPickerModalProps {
  open: boolean;
  vouchers: Voucher[];
  appliedCode?: string | null;
  onSelect: (voucher: Voucher) => void;
  onClose: () => void;
  loading?: boolean;
  title?: string;
  /** Giá trị đơn dùng để xét đơn tối thiểu; bỏ trống = không xét. */
  orderAmount?: number;
}

type VoucherGroup = "active" | "soon" | "used" | "ineligible";

/** Số tiền còn thiếu để đạt đơn tối thiểu (0 = đủ điều kiện / không xét). */
function shortfallOf(v: Voucher, orderAmount: number | undefined): Decimal {
  if (orderAmount === undefined || !v.minOrderValue) return new Decimal(0);
  return Decimal.max(0, new Decimal(v.minOrderValue).minus(orderAmount));
}

function categorize(v: Voucher, orderAmount: number | undefined): VoucherGroup {
  if (v.status === "EXPIRED" || v.status === "EXHAUSTED") return "used";
  if (v.status !== "ACTIVE" && v.status !== "AVAILABLE") return "soon";
  return shortfallOf(v, orderAmount).gt(0) ? "ineligible" : "active";
}

export function VoucherPickerModal({
  open,
  vouchers,
  appliedCode,
  onSelect,
  onClose,
  loading = false,
  title,
  orderAmount,
}: VoucherPickerModalProps) {
  const t = useTranslations("storefront.checkout.modals.voucher");
  const [tab, setTab] = useState<"all" | "active" | "soon" | "used">("all");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const grouped = useMemo(() => {
    return vouchers.reduce<Record<VoucherGroup, Voucher[]>>(
      (acc, v) => {
        acc[categorize(v, orderAmount)].push(v);
        return acc;
      },
      { active: [], soon: [], used: [], ineligible: [] },
    );
  }, [vouchers, orderAmount]);

  const visible = useMemo(() => {
    if (tab === "all") return vouchers;
    return grouped[tab];
  }, [tab, grouped, vouchers]);

  if (!open) return null;
  const heading = title ?? t("title");

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/40"
      data-testid="voucher-picker-modal"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div className="w-full md:max-w-[560px] bg-white md:rounded-2xl rounded-t-2xl shadow-xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-outline-variant">
          <h2 className="font-bold text-base text-on-surface">{heading}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface"
            aria-label={t("close")}
            data-testid="voucher-picker-close"
          >
            <MaterialSymbol name="close" size="xl" />
          </button>
        </div>

        <div className="px-4 pt-3 flex items-center gap-2 overflow-x-auto">
          {(
            [
              { id: "all", label: t("tabAll", { count: vouchers.length }) },
              { id: "active", label: t("tabActive", { count: grouped.active.length }) },
              { id: "soon", label: t("tabSoon", { count: grouped.soon.length }) },
              { id: "used", label: t("tabUsed", { count: grouped.used.length }) },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "h-9 px-3 rounded-full text-xs font-semibold whitespace-nowrap",
                tab === item.id
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high",
              )}
              data-testid={`voucher-tab-${item.id}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
          {loading && (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-20 rounded-lg bg-surface-container animate-pulse"
                />
              ))}
            </div>
          )}

          {!loading && visible.length === 0 && (
            <div className="text-center text-sm text-on-surface-variant py-10">
              {t("empty")}
            </div>
          )}

          {visible.map((voucher) => {
            const group = categorize(voucher, orderAmount);
            const isUsable = group === "active";
            const shortfall = shortfallOf(voucher, orderAmount);
            const isApplied = voucher.code === appliedCode;
            return (
              <div
                key={voucher.code}
                className={cn(
                  "rounded-xl p-4 flex items-start justify-between gap-3 border",
                  isUsable
                    ? "border-secondary-soft bg-secondary-soft/30"
                    : "border-outline-variant bg-surface-container-low",
                )}
                data-testid={`voucher-option-${voucher.code}`}
                data-state={group}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-tertiary">
                      {voucher.code}
                    </span>
                    {isApplied && (
                      <span className="text-[10px] font-bold uppercase text-secondary">
                        {t("applied")}
                      </span>
                    )}
                  </div>
                  {voucher.discountLabel && (
                    <span className="text-xs font-semibold text-on-surface">
                      {t("discount", { amount: voucher.discountLabel })}
                    </span>
                  )}
                  {voucher.shortDescription && (
                    <span className="text-xs text-on-surface">
                      {voucher.shortDescription}
                    </span>
                  )}
                  {voucher.minOrderValue ? (
                    <span className="text-[11px] text-on-surface-variant">
                      {t("minOrder", { amount: formatVND(voucher.minOrderValue) })}
                    </span>
                  ) : null}
                  {shortfall.gt(0) && (
                    <span className="text-[11px] font-semibold text-error">
                      {t("shortfall", { amount: formatVND(shortfall) })}
                    </span>
                  )}
                  {voucher.expiresAtLabel && (
                    <span className="text-[11px] text-on-surface-variant">
                      {t("expires", { date: voucher.expiresAtLabel })}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => isUsable && onSelect(voucher)}
                  disabled={!isUsable}
                  className={cn(
                    "h-9 px-4 rounded-lg text-sm font-semibold",
                    isUsable
                      ? "bg-primary text-on-primary hover:bg-primary-hover"
                      : "bg-surface-container-high text-on-surface-variant cursor-not-allowed",
                  )}
                  data-testid={`voucher-apply-${voucher.code}`}
                >
                  {isUsable
                    ? isApplied
                      ? t("appliedDone")
                      : t("apply")
                    : t("unavailable")}
                </button>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-lg bg-surface-container text-on-surface font-semibold text-sm hover:bg-surface-container-high"
          >
            {t("close")}
          </button>
        </div>
      </div>
    </div>
  );
}
