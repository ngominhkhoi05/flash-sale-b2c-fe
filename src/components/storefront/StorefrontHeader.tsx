"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { cn } from "@/lib/utils";
import { ROUTES, MAINTENANCE_FEATURE_CODES } from "@/lib/constants";
import { useAuth } from "@/hooks/useAuth";
import { useCartCount } from "@/features/cart";
import { useLogoutMutation } from "@/features/auth";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { HeaderNotificationBell } from "@/components/storefront/notifications/HeaderNotificationBell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ImageSearchModal } from "@/components/storefront/search";
import { useScrollHeader } from "@/hooks/useScrollHeader";

export type StorefrontNavKey =
  | "home"
  | "flash-sale"
  | "category"
  | "featured-brands"
  | "best-sellers"
  | "voucher"
  | null;

export interface StorefrontHeaderProps {
  activeNav?: StorefrontNavKey;
  variant?: "default" | "compact";
  className?: string;
}

/**
 * StorefrontHeader – thiết kế Stitch "Trang chủ Storefront".
 *
 * Cấu trúc 2 tầng:
 * 1. Top bar (nhỏ, biến mất khi scroll — dùng `hidden sm:block` để ẩn mobile)
 * 2. Header chính sticky (logo + search + cart + user avatar)
 * 3. Nav pills (dưới header, 1 hàng scroll ngang)
 *
 * Nav pills nằm ở `main` content, không phải trong `<header>` — theo Stitch layout.
 * Component này chỉ render phần `header` sticky.
 */
export function StorefrontHeader({
  activeNav,
  variant = "default",
  className,
}: StorefrontHeaderProps) {
  const pathname = usePathname() ?? "";
  const t = useTranslations("storefront.header");
  const { isAuthenticated, user } = useAuth();
  // Cart count chỉ fetch khi đã đăng nhập (tránh 401 spam khi user chưa login)
  const { data: cartCount = 0 } = useCartCount(isAuthenticated);
  const { mutate: logout, isPending: isLoggingOut } = useLogoutMutation();
  const [isImageSearchOpen, setIsImageSearchOpen] = useState(false);
  const [isFocusedInside, setIsFocusedInside] = useState(false);

  const isVisible = useScrollHeader({
    threshold: 80,
    forceVisible: isImageSearchOpen || isFocusedInside,
  });

  const detected: StorefrontNavKey = (() => {
    if (pathname.startsWith(ROUTES.FLASH_SALE)) return "flash-sale";
    if (pathname.startsWith(ROUTES.VOUCHERS)) return "voucher";
    // Trang /categories chưa có → pill "Danh mục" dẫn về /maintenance?feature=category.
    // Khi user đang ở /maintenance với feature=category thì vẫn tô active "Danh mục".
    if (
      pathname.startsWith("/categories") ||
      pathname.includes(`feature=${MAINTENANCE_FEATURE_CODES.CATEGORY}`)
    )
      return "category";
    if (
      pathname.startsWith("/featured-brands") ||
      pathname.includes(`feature=${MAINTENANCE_FEATURE_CODES.FEATURED_BRANDS}`)
    )
      return "featured-brands";
    if (
      pathname.startsWith("/best-sellers") ||
      pathname.includes(`feature=${MAINTENANCE_FEATURE_CODES.BEST_SELLERS}`)
    )
      return "best-sellers";
    if (pathname === ROUTES.HOME || pathname === "/") return "home";
    return null;
  })();
  const active = activeNav !== undefined ? activeNav : detected;

  if (variant === "compact") {
    return (
      <header
        onFocusCapture={() => setIsFocusedInside(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsFocusedInside(false);
          }
        }}
        data-visible={isVisible}
        className={cn(
          "sticky top-0 z-50 w-full border-b border-outline-variant bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] transition-transform duration-300 ease-in-out will-change-transform",
          !isVisible && "-translate-y-full",
          isVisible && "translate-y-0",
          className
        )}
      >
        <div className="mx-auto flex h-12 max-w-[1240px] items-center gap-3 px-4">
            <Link href={ROUTES.HOME} className="flex items-center gap-2 shrink-0">
              <Image
                alt="Vibe Mart"
                src="/images/vibe-mart-logo-lockup-light.png"
                width={120}
                height={40}
                priority
                className="shrink-0"
              />
            </Link>
            <div className="ml-auto flex items-center gap-3">
            <Link
              href={ROUTES.SEARCH}
              aria-label={t("searchPlaceholder")}
              className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded-full hover:bg-surface-container-low flex items-center justify-center"
            >
              <MaterialSymbol name="search" size="2xl" />
            </Link>
            <button
              type="button"
              onClick={() => setIsImageSearchOpen(true)}
              aria-label="Tìm kiếm bằng hình ảnh"
              className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded-full hover:bg-surface-container-low flex items-center justify-center"
            >
              <MaterialSymbol name="photo_camera" size="2xl" />
            </button>
            <Link
              href={ROUTES.CART}
              aria-label={t("nav.cart")}
              className="relative p-2 text-on-surface-variant hover:text-primary transition-colors"
            >
              <MaterialSymbol name="shopping_cart" size="2xl" />
              {cartCount > 0 && (
                <span
                  data-testid="cart-count-badge"
                  className="absolute -top-0.5 -right-0.5 bg-tertiary text-on-tertiary text-label-sm w-4 h-4 rounded-full flex items-center justify-center font-bold"
                >
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="p-1 rounded-full hover:bg-surface-container-low transition-colors"
                    aria-label={t("userMenu.openMenu")}
                  >
                    {user?.avatarUrl ? (
                      <Image
                        alt={user.fullName || t("greeting")}
                        src={user.avatarUrl}
                        width={32}
                        height={32}
                        className="w-8 h-8 rounded-full object-cover ring-2 ring-surface-container-high"
                      />
                    ) : (
                      <Image
                        alt="Ảnh đại diện mặc định"
                        src="/images/default-avatar.jpg"
                        width={32}
                        height={32}
                        className="w-8 h-8 rounded-full object-cover ring-2 ring-surface-container-high"
                      />
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-[200px]">
                  <DropdownMenuItem asChild>
                    <Link
                      href={ROUTES.ACCOUNT}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <MaterialSymbol name="person" size="base" />
                      <span>{t("userMenu.myAccount")}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={isLoggingOut}
                    onSelect={(event) => {
                      event.preventDefault();
                      logout();
                    }}
                    className="text-tertiary focus:text-tertiary cursor-pointer"
                  >
                    <MaterialSymbol name="logout" size="base" />
                    <span>
                      {isLoggingOut
                        ? t("userMenu.loggingOut")
                        : t("userMenu.logout")}
                    </span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                href={ROUTES.LOGIN}
                aria-label={t("nav.login")}
                className="p-2 text-on-surface-variant hover:text-primary transition-colors rounded-full hover:bg-surface-container-low flex items-center justify-center"
              >
                <MaterialSymbol name="person" size="2xl" />
              </Link>
            )}
          </div>
        </div>
        <ImageSearchModal open={isImageSearchOpen} onOpenChange={setIsImageSearchOpen} />
      </header>
    );
  }

  return (
    <header
      onFocusCapture={() => setIsFocusedInside(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocusedInside(false);
        }
      }}
      data-visible={isVisible}
      className={cn(
        "sticky top-0 z-50 w-full transition-transform duration-300 ease-in-out will-change-transform",
        !isVisible && "-translate-y-full",
        isVisible && "translate-y-0",
        className
      )}
    >
      {/* ── Top Bar ──────────────────────────────────────────────── */}
      {/*
        Stitch `33db6dd8` "Trang chủ Storefront - Vibe Mart":
        - outer: bg-surface-container-low, text-[11px] (size 11), py-1.5
        - inner: font-label-md (chỉ set weight=600, KHÔNG set size)
        - icons: 14px (download/headset_mic/language) + 12px (expand_more)
        - border-b border-surface-container
        Bug trước: inner có `text-label-md` (size 12px) ghi đè outer `text-[11px]`
        → text topbar hiển thị 12px, lệch so với design. Fix: bỏ `text-label-md`
        ở inner, dùng `font-label-md` (chỉ weight, theo Stitch).
      */}
      <div className="hidden sm:block border-b border-surface-container bg-surface-container-low text-[11px] text-on-surface-variant py-1.5">
        <div className="max-w-[1240px] mx-auto px-4 lg:px-5 flex items-center justify-between font-label-md">
          {/* Left links */}
          <div className="flex items-center gap-3">
            <Link href="/seller" className="hover:text-primary transition-colors">
              {t("sellerChannel")}
            </Link>
            <span className="text-outline-variant">|</span>
            <span
              aria-disabled="true"
              title="Tính năng sắp ra mắt"
              className="opacity-50 cursor-not-allowed pointer-events-none select-none"
            >
              {t("becomeSeller")}
            </span>
            <span className="text-outline-variant">|</span>
            <span
              aria-disabled="true"
              title="Tính năng sắp ra mắt"
              className="opacity-50 cursor-not-allowed pointer-events-none select-none flex items-center gap-1"
            >
              <MaterialSymbol name="download" size="[14px]" />
              {t("downloadApp")}
            </span>
            <span className="text-outline-variant">|</span>
            <span className="flex items-center gap-1.5">
              <span>{t("connectLabel")}</span>
              <span
                aria-disabled="true"
                title="Tính năng sắp ra mắt"
                className="font-bold opacity-50 cursor-not-allowed pointer-events-none select-none"
              >
                Facebook
              </span>
              <span
                aria-disabled="true"
                title="Tính năng sắp ra mắt"
                className="font-bold opacity-50 cursor-not-allowed pointer-events-none select-none"
              >
                Zalo
              </span>
            </span>
          </div>
          {/* Right links */}
          <div className="flex items-center gap-3">
            <Link
              href="tel:19008888"
              className="hover:text-primary flex items-center gap-1 transition-colors"
            >
              <MaterialSymbol name="headset_mic" size="[14px]" />
              {t("supportPhone")}
            </Link>
            <span className="text-outline-variant">|</span>
            <span
              aria-disabled="true"
              title="Tính năng sắp ra mắt"
              className="flex items-center gap-1 text-on-surface-variant opacity-50 cursor-not-allowed pointer-events-none select-none"
            >
              <MaterialSymbol name="language" size="[14px]" />
              <span>{t("language")}</span>
              <MaterialSymbol name="expand_more" size="[12px]" />
            </span>
          </div>
        </div>
      </div>

      {/* ── Main Header ─────────────────────────────────────────── */}
      <div className="border-b border-outline-variant bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="max-w-[1240px] mx-auto px-4 lg:px-5 py-2 lg:py-3">
          <div className="flex items-center justify-between gap-3 lg:gap-5">
            {/* Logo */}
            <Link
              href={ROUTES.HOME}
              className="flex items-center gap-2 shrink-0"
              data-path="home"
            >
              <Image
                alt="Vibe Mart"
                src="/images/vibe-mart-logo-lockup-light.png"
                width={120}
                height={40}
                priority
                // className "h-9 w-auto object-contain" set height=36px,
                // width=intrinsic (theo tỉ lệ 120:40). KHÔNG set inline
                // style.width/height=auto — nếu set, inline style sẽ thắng
                // className và logo render theo intrinsic size (~1200x400px)
                // → phóng to chiếm gần hết header (bug db8b4c8, fix 2026-10-18).
                className="h-9 w-auto object-contain"
              />
            </Link>

            {/* Search bar */}
            <form
              action={ROUTES.SEARCH}
              method="get"
              className="flex-1 max-w-2xl mx-2 lg:mx-0"
            >
              <div className="relative flex items-center">
                <input
                  className="w-full h-10 pl-4 pr-20 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary text-body-md"
                  placeholder={t("searchPlaceholder")}
                  type="text"
                  name="q"
                  aria-label={t("searchPlaceholder")}
                />
                <button
                  type="button"
                  onClick={() => setIsImageSearchOpen(true)}
                  className="absolute right-11 top-1 h-8 w-8 text-on-surface-variant hover:text-primary rounded-lg flex items-center justify-center transition-colors"
                  aria-label="Tìm kiếm bằng hình ảnh"
                  title="Tìm kiếm bằng hình ảnh"
                >
                  <MaterialSymbol name="photo_camera" size="base" />
                </button>
                <button
                  className="absolute right-1 top-1 h-8 w-10 bg-primary hover:bg-primary-container text-on-primary rounded-lg flex items-center justify-center transition-colors"
                  type="submit"
                  aria-label={t("searchPlaceholder")}
                >
                  <MaterialSymbol name="search" size="base" />
                </button>
              </div>
            </form>

            {/* Right icons + user */}
            <div className="flex items-center gap-3 lg:gap-4 shrink-0">
              {/* Notifications (hover popup + click to /account/notifications) */}
              <HeaderNotificationBell />

              {/* Cart */}
              <Link
                href={ROUTES.CART}
                className="relative p-2 text-on-surface-variant hover:text-primary transition-colors"
                aria-label={t("nav.cart")}
              >
                <MaterialSymbol name="shopping_cart" size="2xl" />
                {cartCount > 0 && (
                  <span
                    data-testid="cart-count-badge"
                    className="absolute -top-0.5 -right-0.5 bg-tertiary text-on-tertiary text-label-sm w-4 h-4 rounded-full flex items-center justify-center font-bold"
                  >
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>

              {/* User area: avatar dropdown khi auth, nút "Đăng nhập" khi chưa auth */}
              {isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-2 pl-2 rounded-full hover:bg-surface-container-low transition-colors"
                      aria-label={t("userMenu.openMenu")}
                    >
                      <div className="text-right hidden sm:block">
                        <div className="text-label-lg text-on-surface leading-tight font-semibold">
                          {user?.fullName || t("greeting")}
                        </div>
                      </div>
                      {user?.avatarUrl ? (
                        <Image
                          alt={user.fullName || t("greeting")}
                          src={user.avatarUrl}
                          width={32}
                          height={32}
                          className="w-8 h-8 rounded-full object-cover ring-2 ring-surface-container-high"
                        />
                      ) : (
                        <Image
                          alt="Ảnh đại diện mặc định"
                          src="/images/default-avatar.jpg"
                          width={32}
                          height={32}
                          className="w-8 h-8 rounded-full object-cover ring-2 ring-surface-container-high"
                        />
                      )}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-[200px]">
                    <DropdownMenuItem asChild>
                      <Link
                        href={ROUTES.ACCOUNT}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <MaterialSymbol name="person" size="base" />
                        <span>{t("userMenu.myAccount")}</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      disabled={isLoggingOut}
                      onSelect={(event) => {
                        event.preventDefault();
                        logout();
                      }}
                      className="text-tertiary focus:text-tertiary cursor-pointer"
                    >
                      <MaterialSymbol name="logout" size="base" />
                      <span>
                        {isLoggingOut
                          ? t("userMenu.loggingOut")
                          : t("userMenu.logout")}
                      </span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link
                  href={ROUTES.LOGIN}
                  className="ml-2 flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-on-primary transition-colors hover:bg-primary-hover"
                  data-testid="header-login-link"
                >
                  <MaterialSymbol name="person" size="base" />
                  <span className="text-label-lg font-semibold">
                    {t("nav.login")}
                  </span>
                </Link>
              )}
            </div>
          </div>

          {/* ── Nav Pills ────────────────────────────────────────── */}
          <div className="h-11 flex items-center overflow-x-auto border-t border-outline-variant mt-2 pt-1 scrollbar-hide">
            <nav className="flex items-center gap-1 shrink-0">
              {[
                {
                  key: "home" as const,
                  href: ROUTES.HOME,
                  label: t("nav.home"),
                  disabled: false,
                },
                {
                  key: "flash-sale" as const,
                  href: ROUTES.FLASH_SALE,
                  label: t("nav.flashSale"),
                  icon: <MaterialSymbol name="bolt" size="[16px]" fill />,
                  disabled: false,
                },
                {
                  key: "category" as const,
                  href: ROUTES.MAINTENANCE(MAINTENANCE_FEATURE_CODES.CATEGORY),
                  label: t("nav.newArrivals"),
                  disabled: true,
                },
                {
                  key: "featured-brands" as const,
                  href: ROUTES.MAINTENANCE(MAINTENANCE_FEATURE_CODES.FEATURED_BRANDS),
                  label: t("nav.featuredBrands"),
                  disabled: true,
                },
                {
                  key: "best-sellers" as const,
                  href: ROUTES.MAINTENANCE(MAINTENANCE_FEATURE_CODES.BEST_SELLERS),
                  label: t("nav.bestSellers"),
                  disabled: true,
                },
                {
                  key: "voucher" as const,
                  href: ROUTES.VOUCHERS,
                  label: t("nav.voucherPromo"),
                  disabled: false,
                },
              ].map((item) => {
                const isActive = !item.disabled && Boolean(active && item.key && active === item.key);
                // Tách base classes (chứa text-label-lg cho font-size) ra
                // NGOÀI cn(twMerge) để tailwind-merge không strip text-label-lg
                // khi color branch dùng text-on-primary/text-tertiary. tailwind-merge
                // group tất cả class "text-*" cùng prefix → conflict resolution sẽ
                // giữ class text-* cuối, làm mất font-size token.
                // (Lỗi này đã được user báo qua DevTools: "có thẻ a không có font-size"
                // khi active state được apply.)
                const baseClasses = clsx(
                  "px-4 py-1.5 rounded-full transition-all text-label-lg font-semibold",
                  item.icon && "inline-flex items-center gap-1"
                );
                if (item.disabled) {
                  return (
                    <span
                      key={item.href + item.label}
                      aria-disabled="true"
                      title="Tính năng sắp ra mắt"
                      className={`${baseClasses} bg-transparent text-on-surface-variant opacity-50 cursor-not-allowed pointer-events-none select-none`}
                    >
                      {item.icon}
                      {item.label}
                    </span>
                  );
                }
                // tailwind-merge chỉ áp dụng cho color/state branch
                const colorClasses = twMerge(
                  isActive
                    ? "bg-primary text-on-primary"
                    : item.key === "flash-sale"
                      ? "bg-transparent text-tertiary hover:text-rose-700 hover:bg-surface-container"
                      : "bg-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                );
                return (
                  <Link
                    key={item.href + item.label}
                    aria-current={isActive ? "page" : undefined}
                    // Concat thủ công: base (clsx-only) + color (twMerge-only)
                    // để text-label-lg KHÔNG bị tailwind-merge strip.
                    className={`${baseClasses} ${colorClasses}`}
                    href={item.href}
                  >
                    {item.icon}
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </div>
      <ImageSearchModal open={isImageSearchOpen} onOpenChange={setIsImageSearchOpen} />
    </header>
  );
}
