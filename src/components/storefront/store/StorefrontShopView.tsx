"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { ErrorState } from "@/components/common/ErrorState";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import { formatVND } from "@/lib/utils";
import type { VoucherResponse } from "@/features/homepage/api";

interface PublicStoreDetail {
  id: number;
  userId: number;
  storeName: string;
  logoUrl: string | null;
  description: string | null;
  status: string;
  /** Hạng gian hàng từ BE — nhãn MALL chỉ dành cho OFFICIAL_MALL. */
  tier?: StoreTier | null;
  createdAt: string;
}

type StoreTier = "NORMAL" | "PREFERRED" | "OFFICIAL_MALL";

interface StoreProductItem {
  id: number;
  storeId: number;
  storeName: string;
  categoryId: number;
  categoryName: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  totalSold?: number;
  status: string;
}

interface StoreProductsPage {
  items: StoreProductItem[];
  totalElements: number;
}

type SortKey = "newest" | "bestseller" | "price-asc" | "price-desc";

interface StorefrontShopViewProps {
  storeId: number;
}

export function StorefrontShopView({ storeId }: StorefrontShopViewProps) {
  const t = useTranslations("storefront.shop");
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [keyword, setKeyword] = useState("");
  const [isFollowed, setIsFollowed] = useState(false);

  const storeQuery = useQuery<PublicStoreDetail>({
    queryKey: ["public-store", storeId],
    queryFn: () =>
      apiFetch<PublicStoreDetail>(`/api/v1/stores/${storeId}`, { method: "GET" }),
    enabled: Number.isFinite(storeId) && storeId > 0,
    staleTime: 60_000,
  });

  const productsQuery = useQuery<StoreProductsPage>({
    queryKey: ["public-store-products", storeId],
    queryFn: () =>
      apiFetch<StoreProductsPage>("/api/v1/products", {
        method: "GET",
        query: { storeId, page: 0, size: 40 },
      }),
    enabled: Number.isFinite(storeId) && storeId > 0,
    staleTime: 30_000,
  });

  const vouchersQuery = useQuery<VoucherResponse[]>({
    queryKey: ["public-store-vouchers", storeId],
    queryFn: async () => {
      try {
        const res = await apiFetch<VoucherResponse[]>(`/api/v1/vouchers/store/${storeId}`, {
          method: "GET",
        });
        return Array.isArray(res) ? res : [];
      } catch {
        return [];
      }
    },
    enabled: Number.isFinite(storeId) && storeId > 0,
    staleTime: 60_000,
  });

  const filteredProducts = useMemo(() => {
    const raw = productsQuery.data?.items ?? [];
    const q = keyword.trim().toLowerCase();
    const matched = q
      ? raw.filter((p) => p.name.toLowerCase().includes(q))
      : raw;

    return [...matched].sort((a, b) => {
      if (sortBy === "bestseller") return (b.totalSold ?? 0) - (a.totalSold ?? 0);
      if (sortBy === "price-asc") return a.minPrice - b.minPrice;
      if (sortBy === "price-desc") return b.minPrice - a.minPrice;
      return b.id - a.id;
    });
  }, [productsQuery.data, keyword, sortBy]);

  if (storeQuery.isLoading) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 py-6 space-y-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (storeQuery.isError || !storeQuery.data) {
    return (
      <div className="max-w-[720px] mx-auto px-4 py-12">
        <ErrorState
          title="Không tìm thấy gian hàng"
          message="Gian hàng này không tồn tại hoặc đang tạm ngưng hoạt động."
          onRetry={() => {
            void storeQuery.refetch();
          }}
        />
      </div>
    );
  }

  const store = storeQuery.data;
  const tier: StoreTier = store.tier ?? "NORMAL";
  const vouchers = vouchersQuery.data ?? [];
  const totalProducts = productsQuery.data?.totalElements ?? filteredProducts.length;
  const initials = store.storeName
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="bg-surface min-h-screen pb-14">
      {/* 1. Shopee-style Shop Header Banner */}
      <div className="bg-surface-container-lowest border-b border-outline-variant/30">
        <div className="max-w-[1240px] mx-auto px-4 py-6 space-y-5">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs text-on-surface-variant">
            <Link href="/" className="hover:text-primary transition-colors">
              Trang chủ
            </Link>
            <MaterialSymbol name="chevron_right" size="[14px]" />
            <span className="font-semibold text-on-surface">{store.storeName}</span>
          </nav>

          {/* Shop Identity + Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            {/* Left Shop Card */}
            <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 text-white p-5 shadow-md flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 rounded-full bg-white/15 border-2 border-white/40 flex items-center justify-center font-bold text-xl shrink-0 overflow-hidden">
                  {store.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={store.logoUrl}
                      alt={store.storeName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{initials || "VM"}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-lg font-bold truncate">{store.storeName}</h1>
                    {tier === "OFFICIAL_MALL" && (
                      <span className="px-2 py-0.5 rounded bg-red-600 text-[10px] font-black uppercase tracking-wider">
                        {t("mallBadge")}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-emerald-300 flex items-center gap-1 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                    Đang hoạt động
                  </p>
                  {store.description && (
                    <p className="text-xs text-white/75 mt-1.5 line-clamp-2">
                      {store.description}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled
                aria-disabled="true"
                title="Tính năng sắp ra mắt"
                onClick={() => {
                  setIsFollowed((prev) => !prev);
                  toast.success(
                    isFollowed ? "Đã bỏ theo dõi gian hàng" : `Đã theo dõi ${store.storeName}`,
                  );
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors shrink-0 opacity-50 cursor-not-allowed pointer-events-none ${
                  isFollowed
                    ? "bg-white/15 border-white/40 text-white"
                    : "bg-white text-slate-900 border-white"
                }`}
              >
                {isFollowed ? "✓ Đang theo dõi" : "+ Theo dõi"}
              </button>
            </div>

            {/* Right Shop Metrics */}
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4 px-2">
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-surface-container-low/60 border border-outline-variant/20">
                <MaterialSymbol name="inventory_2" size="[22px]" className="text-primary" />
                <div>
                  <p className="text-xs text-on-surface-variant">Sản phẩm</p>
                  <p className="text-base font-bold text-primary">{totalProducts}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-surface-container-low/60 border border-outline-variant/20">
                <MaterialSymbol name="verified" size="[22px]" className="text-emerald-600" />
                <div>
                  <p className="text-xs text-on-surface-variant">Trạng thái</p>
                  <p className="text-base font-bold text-emerald-700">{t(`tier.${tier}`)}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-surface-container-low/60 border border-outline-variant/20 col-span-2 sm:col-span-1">
                <MaterialSymbol name="calendar_today" size="[22px]" className="text-primary" />
                <div>
                  <p className="text-xs text-on-surface-variant">Tham gia</p>
                  <p className="text-base font-bold text-on-surface">
                    {new Date(store.createdAt).toLocaleDateString("vi-VN")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1240px] mx-auto px-4 pt-6 space-y-6">
        {/* 2. Shop Vouchers (nếu có) */}
        {vouchers.length > 0 && (
          <section className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-outline-variant/30 space-y-3">
            <h2 className="text-sm font-bold text-on-surface uppercase tracking-wide flex items-center gap-2">
              <MaterialSymbol name="confirmation_number" size="[18px]" className="text-primary" />
              <span>Mã giảm giá của Shop</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {vouchers.map((v) => (
                <div
                  key={v.id}
                  className="p-3.5 rounded-xl bg-primary-fixed/30 border border-primary/20 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-primary">{v.code}</p>
                    <p className="text-xs text-on-surface-variant">
                      Giảm {v.discountType === "PERCENT" ? `${v.discountValue}%` : formatVND(v.discountValue)} · Đơn tối thiểu {formatVND(v.minOrderAmount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(v.code);
                      toast.success(`Đã sao chép mã ${v.code}`);
                    }}
                    className="px-3 py-1 rounded-lg bg-primary text-on-primary text-xs font-bold hover:bg-primary-hover cursor-pointer shrink-0"
                  >
                    Lưu mã
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Filter Bar & Product Grid */}
        <section className="space-y-4">
          <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant/30 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-on-surface-variant mr-1">
                Sắp xếp theo:
              </span>
              {(
                [
                  ["newest", "Mới nhất"],
                  ["bestseller", "Bán chạy"],
                  ["price-asc", "Giá thấp → cao"],
                  ["price-desc", "Giá cao → thấp"],
                ] as [SortKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSortBy(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    sortBy === key
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-low text-on-surface hover:bg-surface-container"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm sản phẩm trong shop..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-outline-variant/40 text-sm focus:outline-primary bg-surface"
              />
              <MaterialSymbol
                name="search"
                size="[18px]"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
              />
            </div>
          </div>

          {productsQuery.isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-72 rounded-xl" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl p-12 text-center border border-outline-variant/30">
              <MaterialSymbol name="inventory_2" size="[36px]" className="text-outline mx-auto mb-2" />
              <p className="text-sm font-semibold text-on-surface">
                Chưa có sản phẩm nào phù hợp
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {filteredProducts.map((p) => (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  className="bg-surface-container-lowest rounded-xl overflow-hidden border border-outline-variant/30 shadow-xs hover:shadow-md hover:border-primary/50 transition-all flex flex-col group"
                >
                  <div className="aspect-square bg-surface-container-low overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.imageUrl || "/images/placeholder-product.png"}
                      alt={p.name}
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.dataset.fallbackApplied) {
                          target.dataset.fallbackApplied = "1";
                          target.src = "/images/placeholder-product.png";
                        }
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <h3 className="text-xs sm:text-sm font-semibold text-on-surface line-clamp-2 group-hover:text-primary transition-colors">
                      {p.name}
                    </h3>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-primary">
                        {formatVND(p.minPrice)}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                        <span>Đã bán {p.totalSold ?? 0}</span>
                        <span>Còn {p.totalStock}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
