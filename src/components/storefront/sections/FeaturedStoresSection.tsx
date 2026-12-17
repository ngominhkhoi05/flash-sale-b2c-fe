"use client";

/**
 * FeaturedStoresSection – Stitch "SHOP NỔI BẬT (VIBE MALL)" (Section #6).
 *
 * Data: GET /api/v1/stores/featured — tối đa 4 shop OFFICIAL_MALL đã duyệt, kèm
 * rating / lượt theo dõi / số sản phẩm / ảnh sản phẩm bán chạy thật từ BE.
 *
 * Không fallback sang danh sách sản phẩm: tiêu đề section là "shop", hiển thị
 * sản phẩm ngẫu nhiên dưới tiêu đề này gây hiểu nhầm → dùng empty state.
 */
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { useFeaturedStores } from "@/features/homepage/hooks";
import type { FeaturedStoreResponse } from "@/features/homepage/api";

const STORE_LIMIT = 4;
const THUMBNAIL_LIMIT = 3;

function SectionHeader() {
  const t = useTranslations("storefront.home");
  return (
    <div className="flex items-center justify-between pb-5 border-b border-surface-container">
      <div className="flex items-center gap-2">
        <span className="px-2 py-0.5 rounded bg-primary text-on-primary text-label-sm font-bold">
          {t("stores.mallBadge")}
        </span>
        <h2 className="text-headline-md text-on-surface font-bold">{t("stores.title")}</h2>
      </div>
      <span
        aria-disabled="true"
        title="Tính năng sắp ra mắt"
        className="text-label-md text-primary opacity-50 cursor-not-allowed pointer-events-none select-none flex items-center gap-1"
      >
        {t("stores.seeAll")}
        <MaterialSymbol name="chevron_right" size="sm" />
      </span>
    </div>
  );
}

function StoreCard({ store }: { store: FeaturedStoreResponse }) {
  const t = useTranslations("storefront.home");
  const initials = store.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const thumbnails = (store.productThumbnails ?? []).slice(0, THUMBNAIL_LIMIT);
  const hasRating = (store.totalRatings ?? 0) > 0;

  return (
    <div
      data-testid="featured-store-card"
      className="flex flex-col gap-4 rounded-xl border border-surface-container p-4 bg-surface-container-lowest"
    >
      <div className="flex items-center gap-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-surface-container flex items-center justify-center text-label-md font-bold text-on-surface-variant">
          {store.logoUrl ? (
            <Image src={store.logoUrl} alt={store.name} fill sizes="48px" className="object-cover" unoptimized />
          ) : (
            <span>{initials}</span>
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-bold text-on-surface">{store.name}</p>
          <p className="text-label-sm text-on-surface-variant">
            {hasRating && (
              <span className="text-amber-500">
                {t("stores.ratingPrefix")} {store.rating.toFixed(1)}
                {" · "}
              </span>
            )}
            {store.followers} {t("stores.followersSuffix")}
            {" · "}
            {store.totalProducts} {t("stores.productsSuffix")}
          </p>
        </div>
      </div>

      {thumbnails.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {thumbnails.map((url, i) => (
            <div key={url} className="relative aspect-square overflow-hidden rounded-lg bg-surface-container">
              <Image
                src={url}
                alt={`${store.name} ${i + 1}`}
                fill
                sizes="96px"
                className="object-cover"
                unoptimized
              />
            </div>
          ))}
        </div>
      )}

      <Link
        href={`/stores/${store.id}`}
        className="mt-auto rounded-lg border border-primary py-2 text-center text-label-md font-semibold text-primary hover:bg-primary hover:text-on-primary transition-colors"
      >
        {t("stores.viewShop")}
      </Link>
    </div>
  );
}

export function FeaturedStoresSection() {
  const t = useTranslations("storefront.home");
  const { data: stores, isLoading } = useFeaturedStores(STORE_LIMIT);

  if (isLoading) {
    return (
      <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
        <SectionHeader />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 pt-5">
          {Array.from({ length: STORE_LIMIT }).map((_, i) => (
            <div key={i} className="h-56 rounded-xl bg-surface-container animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  const visible = (stores ?? []).slice(0, STORE_LIMIT);

  return (
    <section className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
      <SectionHeader />
      {visible.length === 0 ? (
        <div className="py-12 text-center text-on-surface-variant">
          <p>{t("stores.empty")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 pt-5">
          {visible.map((store) => (
            <StoreCard key={store.id} store={store} />
          ))}
        </div>
      )}
    </section>
  );
}
