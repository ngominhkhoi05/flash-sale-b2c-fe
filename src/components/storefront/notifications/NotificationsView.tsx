"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { AccountSidebar } from "@/components/account/AccountSidebar";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { getAccessToken } from "@/lib/api/client";
import { createFlashSaleStompClient } from "@/lib/stomp";
import { useOrders, orderKeys } from "@/features/orders/hooks";
import {
  fetchFlashSaleSlots,
  fetchPlatformVouchers,
  type PublicFlashSaleSlotResponse,
  type VoucherResponse,
} from "@/features/homepage/api";
import { ORDER_STATUS_LABELS, ROUTES, type OrderStatus } from "@/lib/constants";
import { formatVND } from "@/lib/utils";

type NotificationCategory = "all" | "orders" | "promotions";

interface NotificationItem {
  id: string;
  category: "orders" | "promotions";
  title: string;
  description: string;
  time: string;
  href: string;
  icon: "local_shipping" | "bolt" | "confirmation_number" | "shopping_bag";
  accentClass: string;
}

export function NotificationsView() {
  const qc = useQueryClient();
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<NotificationCategory>("all");
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});
  const [allRead, setAllRead] = useState(false);

  // Orders (khi đã đăng nhập)
  const ordersQuery = useOrders({ page: 0, size: 15 });

  // Flash Sale & Platform Vouchers (public)
  const slotsQuery = useQuery<PublicFlashSaleSlotResponse[]>({
    queryKey: ["notifications", "flash-sale-slots"],
    queryFn: fetchFlashSaleSlots,
    staleTime: 60_000,
  });

  const vouchersQuery = useQuery<VoucherResponse[]>({
    queryKey: ["notifications", "platform-vouchers"],
    queryFn: fetchPlatformVouchers,
    staleTime: 60_000,
  });

  // Realtime WebSocket cho Buyer (/user/queue/orders)
  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    let stomp: { disconnect: () => void } | null = null;
    let unsub: (() => void) | null = null;
    try {
      const client = createFlashSaleStompClient(token);
      stomp = client;
      unsub = client.subscribe("/user/queue/orders", (msg) => {
        try {
          const payload = JSON.parse(msg.body) as {
            orderCode?: string;
            newStatus?: string;
            status?: string;
          };
          const st = (payload.newStatus || payload.status || "") as OrderStatus;
          const label = ORDER_STATUS_LABELS[st] || st;
          if (payload.orderCode) {
            toast.info(`Thông báo đơn #${payload.orderCode}: ${label}`);
          }
        } catch {
          // ignore
        }
        setAllRead(false);
        void qc.invalidateQueries({ queryKey: orderKeys.all });
      });
    } catch {
      // ignore
    }
    return () => {
      unsub?.();
      stomp?.disconnect();
    };
  }, [qc]);

  const notifications = useMemo<NotificationItem[]>(() => {
    const list: NotificationItem[] = [];

    if (isAuthenticated) {
      for (const o of ordersQuery.data?.items ?? []) {
        const statusLabel =
          ORDER_STATUS_LABELS[o.status as OrderStatus] || o.status;
        const firstProduct = o.items?.[0]?.productName;
        list.push({
          id: `order-${o.id}-${o.status}`,
          category: "orders",
          title: `Đơn hàng #${o.orderCode} • ${statusLabel}`,
          description: firstProduct
            ? `${firstProduct} — Tổng thanh toán ${formatVND(o.totalAmount)} tại ${o.storeName}.`
            : `Đơn hàng trị giá ${formatVND(o.totalAmount)} tại ${o.storeName}.`,
          time: new Date(o.createdAt).toLocaleString("vi-VN"),
          href: `/orders/${o.id}`,
          icon: o.status === "SHIPPING" ? "local_shipping" : "shopping_bag",
          accentClass:
            o.status === "COMPLETED"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : o.status.startsWith("CANCELLED")
              ? "bg-rose-50 text-rose-700 border-rose-200"
              : "bg-primary-fixed/40 text-primary border-primary/20",
        });
      }
    }

    for (const slot of slotsQuery.data ?? []) {
      if (slot.status === "ACTIVE" || slot.status === "UPCOMING") {
        list.push({
          id: `fs-${slot.id}`,
          category: "promotions",
          title:
            slot.status === "ACTIVE"
              ? `⚡ Đang diễn ra: ${slot.title}`
              : `⏰ Sắp mở bán: ${slot.title}`,
          description: `Có ${slot.items?.length ?? 0} sản phẩm giảm giá sốc đang chờ bạn săn deal!`,
          time: new Date(slot.startTime).toLocaleString("vi-VN"),
          href: "/flash-sale",
          icon: "bolt",
          accentClass: "bg-amber-50 text-amber-700 border-amber-200",
        });
      }
    }

    for (const v of vouchersQuery.data ?? []) {
      list.push({
        id: `voucher-${v.id}`,
        category: "promotions",
        title: `🎁 Mã giảm giá toàn sàn: ${v.code}`,
        description: `Giảm ${v.discountType === "PERCENT" ? `${v.discountValue}%` : formatVND(v.discountValue)} cho đơn từ ${formatVND(v.minOrderAmount)}.`,
        time: new Date(v.startTime).toLocaleDateString("vi-VN"),
        href: "/vouchers",
        icon: "confirmation_number",
        accentClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      });
    }

    return list;
  }, [isAuthenticated, ordersQuery.data, slotsQuery.data, vouchersQuery.data]);

  const filtered = useMemo(() => {
    if (activeTab === "all") return notifications;
    return notifications.filter((n) => n.category === activeTab);
  }, [notifications, activeTab]);

  const unreadCount = useMemo(() => {
    if (allRead) return 0;
    return notifications.filter((n) => !readIds[n.id]).length;
  }, [notifications, readIds, allRead]);

  const isLoading =
    (isAuthenticated && ordersQuery.isLoading) ||
    slotsQuery.isLoading ||
    vouchersQuery.isLoading;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-on-surface-variant mb-4">
        <Link href={ROUTES.HOME} className="hover:text-primary transition-colors">
          Trang chủ
        </Link>
        <span className="text-outline-variant">/</span>
        <Link href={ROUTES.ACCOUNT} className="hover:text-primary transition-colors">
          Tài khoản của tôi
        </Link>
        <span className="text-outline-variant">/</span>
        <span className="text-on-surface font-semibold">Thông báo</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md">
        {/* Sidebar */}
        <div className="lg:col-span-3 order-2 lg:order-1">
          <AccountSidebar
            activeItem="notifications"
            displayName={user?.fullName ?? "Khách hàng"}
            email={user?.email ?? ""}
          />
        </div>

        {/* Main Notifications Feed */}
        <div className="lg:col-span-9 order-1 lg:order-2 space-y-4">
          <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-outline-variant/30">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-outline-variant/20">
              <div className="flex items-center gap-2.5">
                <MaterialSymbol name="notifications_active" size="[24px]" className="text-primary" />
                <div>
                  <h1 className="text-xl font-bold text-on-surface">
                    Trung tâm Thông báo
                  </h1>
                  <p className="text-xs text-on-surface-variant">
                    Cập nhật trạng thái đơn hàng realtime & ưu đãi Flash Sale mới nhất
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Tính năng sắp ra mắt"
                onClick={() => {
                  setAllRead(true);
                  toast.success("Đã đánh dấu tất cả thông báo là đã đọc");
                }}
                className="px-3.5 py-1.5 rounded-lg border border-outline-variant/50 text-xs font-semibold text-on-surface opacity-50 cursor-not-allowed pointer-events-none self-start sm:self-auto"
              >
                Đánh dấu tất cả đã đọc ({unreadCount})
              </button>
            </div>

            {/* Category Tabs */}
            <div className="flex items-center gap-2 pt-3 flex-wrap">
              {(
                [
                  ["all", `Tất cả (${notifications.length})`],
                  [
                    "orders",
                    `Cập nhật đơn hàng (${notifications.filter((n) => n.category === "orders").length})`,
                  ],
                  [
                    "promotions",
                    `Khuyến mãi & Flash Sale (${notifications.filter((n) => n.category === "promotions").length})`,
                  ],
                ] as [NotificationCategory, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === key
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {!isAuthenticated && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-amber-900">
              <span>Đăng nhập để xem thông báo cập nhật đơn hàng của bạn.</span>
              <Link
                href="/login?redirect=/account/notifications"
                className="px-3 py-1 rounded-lg bg-primary text-on-primary text-xs font-bold shrink-0"
              >
                Đăng nhập
              </Link>
            </div>
          )}

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl p-12 text-center border border-outline-variant/30">
              <MaterialSymbol name="notifications_off" size="[36px]" className="text-outline mx-auto mb-2" />
              <p className="text-sm font-semibold text-on-surface">
                Chưa có thông báo nào
              </p>
              <p className="text-xs text-on-surface-variant mt-1">
                Khi có cập nhật đơn hàng hoặc ưu đãi mới, thông báo sẽ hiển thị tại đây.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((item) => {
                const isUnread = !allRead && !readIds[item.id];
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setReadIds((prev) => ({ ...prev, [item.id]: true }))}
                    className={`block rounded-xl p-4 border transition-all hover:shadow-sm ${
                      isUnread
                        ? "bg-primary-fixed/15 border-primary/30"
                        : "bg-surface-container-lowest border-outline-variant/30 hover:bg-surface-container-low/40"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.accentClass}`}
                      >
                        <MaterialSymbol name={item.icon} size="[20px]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-sm font-bold text-on-surface truncate">
                            {item.title}
                          </h2>
                          {isUnread && (
                            <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                          {item.description}
                        </p>
                        <p className="text-[11px] text-outline mt-1.5">{item.time}</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
