"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { MaterialSymbol, type MaterialSymbolName } from "@/components/ui/material-symbol";

interface SellerNavItem {
  key: string;
  label: string;
  href: string;
  icon: MaterialSymbolName;
  badge?: string;
  badgeVariant?: "error" | "seller" | "secondary";
}

interface SellerNavGroup {
  key: string;
  title?: string;
  icon?: MaterialSymbolName;
  items: SellerNavItem[];
}

const SELLER_NAV_GROUPS: SellerNavGroup[] = [
  {
    key: "overview",
    items: [
      { key: "overview", label: "Trang chủ Kênh Người Bán", href: "/seller", icon: "grid_view" },
    ],
  },
  {
    key: "orders",
    title: "Quản Lý Đơn Hàng",
    icon: "shopping_bag",
    items: [
      { key: "orders", label: "Tất cả", href: "/seller/orders", icon: "list_alt" },
      { key: "orders-pending", label: "Chờ xác nhận", href: "/seller/orders?status=PENDING", icon: "pending_actions" },
      { key: "orders-processing", label: "Chờ lấy hàng / Đang giao", href: "/seller/orders?status=PROCESSING", icon: "local_shipping" },
      { key: "orders-cancelled", label: "Đơn trả / Hoàn tiền / Huỷ", href: "/seller/orders?status=CANCELLED", icon: "assignment_return" },
    ],
  },
  {
    key: "products",
    title: "Quản Lý Sản Phẩm",
    icon: "inventory_2",
    items: [
      { key: "products", label: "Tất cả sản phẩm", href: "/seller/products", icon: "inventory" },
      { key: "products-new", label: "Thêm sản phẩm", href: "/seller/products/new", icon: "add_box" },
      { key: "reviews", label: "Đánh giá sản phẩm", href: "/seller/reviews", icon: "star" },
    ],
  },
  {
    key: "marketing",
    title: "Kênh Marketing",
    icon: "campaign",
    items: [
      { key: "flash-sale", label: "Đăng ký Flash Sale", href: "/seller/flash-sale/register", icon: "bolt" },
      { key: "flash-sale-history", label: "Lịch sử Flash Sale", href: "/seller/flash-sale", icon: "history" },
      { key: "vouchers", label: "Voucher của Shop", href: "/seller/vouchers", icon: "confirmation_number" },
    ],
  },
  {
    key: "finance",
    title: "Tài Chính",
    icon: "account_balance_wallet",
    items: [
      { key: "wallet", label: "Ví doanh thu & Rút tiền", href: "/seller/wallet", icon: "payments" },
    ],
  },
  {
    key: "shop",
    title: "Quản Lý Shop",
    icon: "storefront",
    items: [
      { key: "profile", label: "Hồ sơ gian hàng", href: "/seller/profile", icon: "store" },
      { key: "staff", label: "Nhân viên gian hàng", href: "/seller/staff", icon: "group" },
    ],
  },
];

import { useMyStore } from "@/hooks/useMyStore";
import { useSellerOrderNotifications } from "@/hooks/useSellerOrderNotifications";
import {
  prefetchAllSellerData,
  prefetchSellerOrders,
  prefetchSellerProducts,
  prefetchFlashSaleData,
  prefetchSellerProfile,
  prefetchSellerReviews,
  prefetchSellerVouchers,
  prefetchSellerWallet,
} from "@/lib/sellerCache";

interface SellerSidebarProps {
  storeName?: string;
  storeCode?: string;
  storeStatus?: string;
}

/**
 * SellerSidebar – Sidebar Kênh Người Bán chuẩn Stitch.
 * Cố định 240px (w-60), theme Mint/Emerald (#10B981).
 * Tự động lấy tên gian hàng thật của tài khoản đăng nhập từ useMyStore().
 */
export function SellerSidebar({
  storeName: propStoreName,
  storeCode: propStoreCode,
  storeStatus: propStoreStatus,
}: SellerSidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { store, storeName: realStoreName, storeCode: realStoreCode, storeStatusText, initials, storeLogoUrl, isBanned } = useMyStore();
  const { unreadCount, markAllAsSeen } = useSellerOrderNotifications();

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const finalStoreName = propStoreName || realStoreName || "Gian hàng";
  const finalStoreCode = propStoreCode || realStoreCode || (store?.id ? `#VM-${store.id}` : "#VM-CHUA-CO");
  const finalStoreStatus = propStoreStatus || storeStatusText;
  const avatarInitials = initials || "VM";
  const logoUrl = storeLogoUrl || store?.logoUrl;
  const isApproved = store?.status === "APPROVED" || store?.status === "ACTIVE";

  // Tự động kích hoạt nạp trước (Prefetching) toàn bộ dữ liệu Kênh người bán trong thời gian rảnh
  React.useEffect(() => {
    prefetchAllSellerData();
  }, []);

  const activeHref = React.useMemo(() => {
    if (!pathname) return "/seller";
    const statusParam = searchParams?.get("status");
    const fullPath = statusParam ? `${pathname}?status=${statusParam}` : pathname;
    const allHrefs = SELLER_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href).filter(Boolean)) as string[];
    const exactMatch = allHrefs.find((href) => href === fullPath);
    if (exactMatch) return exactMatch;
    const matches = allHrefs.filter((href) =>
      !href.includes("?") && (pathname === href || pathname.startsWith(href + "/"))
    );
    if (matches.length === 0) return null;
    return matches.sort((a, b) => b.length - a.length)[0];
  }, [pathname, searchParams]);

  return (
    <aside className="fixed left-0 top-0 h-full w-60 bg-surface-container-lowest z-50 flex flex-col border-r border-outline-variant/30 shadow-[0_1px_8px_rgba(0,0,0,0.02)] select-none">
      {/* Brand Header */}
      <div className="h-16 px-space-md flex items-center gap-space-sm border-b border-outline-variant/20 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white shadow-sm font-headline-md text-headline-md font-bold">
          V
        </div>
        <div className="flex flex-col">
          <span className="font-headline-md text-body-lg text-emerald-600 font-bold leading-tight">
            Vibe Mart
          </span>
          <span className="font-headline-md text-label-sm text-secondary font-semibold uppercase tracking-wider">
            Kênh Người Bán
          </span>
        </div>
      </div>

      {/* Store Profile Card */}
      <div className="px-space-md py-space-sm flex-shrink-0">
        <Link
          href="/seller/profile"
          onMouseEnter={() => {
            void prefetchSellerProfile();
          }}
          className="p-space-sm rounded-lg bg-surface-container-low hover:bg-surface-container-normal border border-outline-variant/30 flex items-center gap-space-sm transition-colors group cursor-pointer block"
          title="Xem hồ sơ gian hàng"
        >
          <div className="flex items-center gap-space-sm w-full">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-label-md text-label-md font-bold flex-shrink-0 overflow-hidden">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={finalStoreName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{avatarInitials}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <p className="font-headline-md text-body-sm text-on-surface truncate font-semibold group-hover:text-emerald-700 transition-colors">
                  {finalStoreName}
                </p>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0 border ${
                    isApproved
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : isBanned
                      ? "bg-rose-50 text-rose-700 border-rose-200 font-bold"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  }`}
                >
                  {finalStoreStatus}
                </span>
              </div>
              <p className="font-body-sm text-label-sm text-secondary truncate">
                Mã: {finalStoreCode}
              </p>
            </div>
          </div>
        </Link>
      </div>

      {/* Navigation Groups (Shopee Seller Center Accordion Style) */}
      <nav className="flex-1 overflow-y-auto px-space-sm py-space-xs space-y-1">
        {SELLER_NAV_GROUPS.map((group) => {
          const isCollapsed = Boolean(group.title && collapsedGroups[group.key]);
          return (
            <div key={group.key} className={cn(group.title && "pt-1")}>
              {group.title && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  className="w-full flex items-center justify-between px-space-sm py-1.5 rounded-lg text-left hover:bg-surface-container-low/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {group.icon && (
                      <MaterialSymbol name={group.icon} size="[16px]" className="text-secondary shrink-0" />
                    )}
                    <span className="font-label-sm text-xs font-bold text-on-surface truncate">
                      {group.title}
                    </span>
                  </div>
                  <MaterialSymbol
                    name={isCollapsed ? "expand_more" : "expand_less"}
                    size="[16px]"
                    className="text-outline shrink-0"
                  />
                </button>
              )}
              {!isCollapsed && (
                <div className={cn("space-y-0.5 mt-0.5", group.title && "pl-2")}>
                  {group.items.map((item) => {
                    const isActive = Boolean(item.href && item.href === activeHref);

                    const isOrdersItem = item.key === "orders";
                    const displayBadge = isOrdersItem
                      ? unreadCount > 0
                        ? unreadCount > 9
                          ? "9+"
                          : String(unreadCount)
                        : undefined
                      : item.badge;
                    const badgeStyle = isOrdersItem ? "error" : item.badgeVariant;

                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        onMouseEnter={() => {
                          if (item.key.startsWith("orders")) void prefetchSellerOrders();
                          else if (item.key.startsWith("products")) void prefetchSellerProducts(0, 10, "ALL");
                          else if (item.key.startsWith("flash-sale")) void prefetchFlashSaleData();
                          else if (item.key === "vouchers") void prefetchSellerVouchers();
                          else if (item.key === "profile") void prefetchSellerProfile();
                          else if (item.key === "reviews") void prefetchSellerReviews();
                          else if (item.key === "wallet") void prefetchSellerWallet();
                        }}
                        onClick={() => {
                          if (isOrdersItem) {
                            markAllAsSeen();
                          }
                        }}
                        className={cn(
                          "flex items-center justify-between px-space-sm py-1.5 rounded-lg transition-colors font-body-md text-[13px]",
                          isActive
                            ? "bg-emerald-50 text-emerald-700 font-semibold border-l-[3px] border-emerald-500 rounded-r-lg rounded-l-none"
                            : "text-secondary hover:bg-surface-container-low hover:text-on-surface"
                        )}
                      >
                        <div className="flex items-center gap-space-sm min-w-0">
                          <MaterialSymbol
                            name={item.icon}
                            size="[18px]"
                            className={cn(
                              "shrink-0",
                              isActive ? "text-emerald-600" : "text-secondary"
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>

                        {displayBadge && (
                          <span
                            className={cn(
                              "font-label-sm text-[10px] px-1.5 py-0.5 rounded-full font-bold shrink-0",
                              badgeStyle === "error"
                                ? "bg-error text-on-error"
                                : badgeStyle === "seller"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-surface-container text-secondary"
                            )}
                          >
                            {displayBadge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer Quick Links */}
      <div className="p-space-sm border-t border-outline-variant/20 flex-shrink-0">
        <Link
          href="/"
          className="flex items-center gap-space-xs px-space-sm py-2 rounded-lg text-secondary hover:bg-surface-container-low hover:text-on-surface font-body-md text-body-sm transition-colors"
        >
          <MaterialSymbol name="open_in_new" size="[18px]" className="text-outline" />
          <span>Về trang mua sắm</span>
        </Link>
      </div>
    </aside>
  );
}
