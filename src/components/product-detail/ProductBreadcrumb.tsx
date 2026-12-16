/**
 * ProductBreadcrumb – Section 2.
 * Renders breadcrumb: Trang chủ > Category > Product Name
 * Stitch markup: `<nav class="flex items-center gap-1 text-body-sm text-outline">`
 * with `chevron_right` Material Symbol between segments.
 */
"use client";

import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export interface ProductBreadcrumbProps {
  categoryName: string;
  productName: string;
  className?: string;
}

export function ProductBreadcrumb({
  categoryName,
  productName,
  className,
}: ProductBreadcrumbProps) {
  const t = useTranslations("productDetail.breadcrumb");

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn(
        "flex items-center gap-1 text-body-sm text-outline",
        className,
      )}
    >
      <NextLink
        href="/"
        className="transition-colors hover:text-primary"
      >
        {t("home")}
      </NextLink>

      <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-outline" />

      <span
        aria-disabled="true"
        title="Tính năng sắp ra mắt"
        className="opacity-50 cursor-not-allowed pointer-events-none select-none"
      >
        {categoryName}
      </span>

      <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-outline" />

      <span className="line-clamp-1 font-medium text-on-surface">
        {productName}
      </span>
    </nav>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={cn("h-4 w-4", className)}
    >
      <path
        fillRule="evenodd"
        d="M8.72 18.78a.75.75 0 0 1 0-1.06L14.44 12 8.72 6.28a.75.75 0 0 1 1.06-1.06l6 6a.75.75 0 0 1 0 1.06l-6 6a.75.75 0 0 1-1.06 0Z"
        clipRule="evenodd"
      />
    </svg>
  );
}