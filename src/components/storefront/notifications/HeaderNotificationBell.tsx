"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { MaterialSymbol } from "@/components/ui/material-symbol";
import { useAuth } from "@/hooks/useAuth";
import { useOrders } from "@/features/orders/hooks";
import {
  fetchFlashSaleSlots,
  fetchPlatformVouchers,
  type PublicFlashSaleSlotResponse,
  type VoucherResponse,
} from "@/features/homepage/api";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { formatVND } from "@/lib/utils";

interface QuickNotification {
  id: string;
  title: string;
  desc: string;
  href: string;
  icon: "local_shipping" | "bolt" | "confirmation_number" | "shopping_bag";
  badgeClass: string;
}

export function HeaderNotificationBell() {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ordersQuery = useOrders({ page: 0, size: 5 });

  const slotsQuery = useQuery<PublicFlashSaleSlotResponse[]>({
    queryKey: ["notifications", "flash-sale-slots"],
    queryFn: fetchFlashSaleSlots,
    staleTime: 60_000,
    enabled: open,
  });

  const vouchersQuery = useQuery<VoucherResponse[]>({
    queryKey: ["notifications", "platform-vouchers"],
    queryFn: fetchPlatformVouchers,
    staleTime: 60_000,
    enabled: open,
  });

  const items = useMemo<QuickNotification[]>(() => {
    const list: QuickNotification[] = [];

    if (isAuthenticated) {
      for (const o of (ordersQuery.data?.items ?? []).slice(0, 3)) {
        const label = ORDER_STATUS_LABELS[o.status as OrderStatus] || o.status;
        list.push({
          id: `order-${o.id}`,
          title: `Đơn #${o.orderCode} • ${label}`,
          desc: `${o.items?.[0]?.productName ?? o.storeName} (${formatVND(o.totalAmount)})`,
          href: `/orders/${o.id}`,
          icon: o.status === "SHIPPING" ? "local_shipping" : "shopping_bag",
          badgeClass: "bg-primary-fixed/40 text-primary",
        });
      }
    }

    for (const slot of (slotsQuery.data ?? []).slice(0, 2)) {
      if (slot.status === "ACTIVE" || slot.status === "UPCOMING") {
        list.push({
          id: `fs-${slot.id}`,
          title: slot.status === "ACTIVE" ? `⚡ ${slot.title}` : `⏰ ${slot.title}`,
          desc: `${slot.items?.length ?? 0} deal Flash Sale đang chờ bạn săn ngay!`,
          href: "/flash-sale",
          icon: "bolt",
          badgeClass: "bg-amber-50 text-amber-700",
        });
      }
    }

    for (const v of (vouchersQuery.data ?? []).slice(0, 2)) {
      list.push({
        id: `v-${v.id}`,
        title: `🎁 Voucher ${v.code}`,
        desc: `Giảm ${v.discountType === "PERCENT" ? `${v.discountValue}%` : formatVND(v.discountValue)}`,
        href: "/vouchers",
        icon: "confirmation_number",
        badgeClass: "bg-emerald-50 text-emerald-700",
      });
    }

    return list.slice(0, 5);
  }, [isAuthenticated, ordersQuery.data, slotsQuery.data, vouchersQuery.data]);

  const handleOpen = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpen(true);
  };

  const handleClose = () => {
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
    }, 150);
  };

  return (
    <div
      className="relative"
      onMouseEnter={handleOpen}
      onMouseLeave={handleClose}
    >
      <Link
        href="/account/notifications"
        className="relative p-2 text-on-surface-variant hover:text-primary transition-colors rounded-full hover:bg-surface-container-low flex items-center justify-center"
        aria-label="Thông báo"
      >
        <MaterialSymbol name="notifications" size="2xl" />
        <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-tertiary rounded-full ring-2 ring-surface-container-lowest" />
      </Link>

      <div
        className={`absolute right-0 top-full mt-2 w-80 sm:w-96 origin-top-right transition-all duration-200 ease-out z-50 ${
          open
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-90 -translate-y-1.5 pointer-events-none"
        }`}
        role="region"
        aria-label="Popup thông báo mới nhận"
        aria-hidden={!open}
      >
        {/* Mũi tên chỉ lên chuông */}
        <span
          aria-hidden
          className="absolute -top-1.5 right-3.5 w-3 h-3 rotate-45 bg-surface-container-low border-l border-t border-outline-variant/30 z-10"
        />

        <div className="relative bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/30 overflow-hidden">
          <div className="px-4 py-3 bg-surface-container-low/80 border-b border-outline-variant/20 flex items-center justify-between">
            <span className="text-xs font-bold text-on-surface">
              Thông báo mới nhận
            </span>
            <Link
              href="/account/notifications"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Mở trang thông báo
            </Link>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-outline-variant/15">
            {items.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-on-surface-variant">
                {isAuthenticated
                  ? "Chưa có thông báo mới."
                  : "Đăng nhập để nhận thông báo đơn hàng mới nhất."}
              </div>
            ) : (
              items.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-surface-container-low/60 transition-colors"
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${item.badgeClass}`}
                  >
                    <MaterialSymbol name={item.icon} size="[18px]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-on-surface truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-on-surface-variant mt-0.5 line-clamp-2">
                      {item.desc}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>

          <Link
            href="/account/notifications"
            onClick={() => setOpen(false)}
            className="block text-center py-2.5 bg-surface-container-low/40 hover:bg-surface-container-low text-xs font-semibold text-primary border-t border-outline-variant/20 transition-colors"
          >
            Xem tất cả thông báo
          </Link>
        </div>
      </div>
    </div>
  );
}
