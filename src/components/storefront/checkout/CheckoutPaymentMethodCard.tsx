/**
 * CheckoutPaymentMethodCard – card chọn phương thức thanh toán (ZaloPay vs COD).
 * Stitch reference: ui-code-dump.md L302–360.
 */
"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { MaterialSymbol, type MaterialSymbolName } from "@/components/ui/material-symbol";
import type { PaymentMethod } from "@/features/checkout";

interface CheckoutPaymentMethodCardProps {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  disabled?: boolean;
}

type PaymentCardKey =
  | "zaloPay"
  | "zaloPayDesc"
  | "zaloPayHint"
  | "recommended"
  | "cod"
  | "codDesc"
  | "codHint";

/** Nhãn lấy từ `storefront.checkout.paymentCard` (vi/en). */
const OPTIONS: Array<{
  value: PaymentMethod;
  labelKey: PaymentCardKey;
  icon: MaterialSymbolName;
  iconClassName: string;
  descriptionKey: PaymentCardKey;
  highlightKey?: PaymentCardKey;
  hintKey?: PaymentCardKey;
}> = [
  {
    value: "ZALOPAY",
    labelKey: "zaloPay",
    icon: "qr_code_2",
    iconClassName: "text-primary",
    descriptionKey: "zaloPayDesc",
    highlightKey: "recommended",
    hintKey: "zaloPayHint",
  },
  {
    value: "COD",
    labelKey: "cod",
    icon: "payments",
    iconClassName: "text-on-surface-variant",
    descriptionKey: "codDesc",
    hintKey: "codHint",
  },
];

export function CheckoutPaymentMethodCard({
  value,
  onChange,
  disabled = false,
}: CheckoutPaymentMethodCardProps) {
  const t = useTranslations("storefront.checkout.paymentCard");
  return (
    <div
      className="w-full bg-white rounded-xl p-5 shadow-sm border border-slate-200/80 flex flex-col gap-4"
      data-testid="checkout-payment-method-card"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MaterialSymbol
            name="credit_card"
            size="xl"
            className="text-primary"
          />
          <h3 className="font-semibold text-base text-on-surface">
            {t("title")}
          </h3>
        </div>
        <div className="hidden sm:flex items-center gap-1 text-xs text-secondary">
          <MaterialSymbol name="security" size="base" />
          <span>{t("secure")}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {OPTIONS.map((option) => {
          const isActive = value === option.value;
          return (
            <label
              key={option.value}
              className={cn(
                "relative rounded-xl p-4 cursor-pointer flex flex-col justify-between gap-2 transition-all",
                isActive
                  ? "bg-surface-container-low shadow-sm ring-2 ring-primary"
                  : "bg-white shadow-sm border border-slate-200 hover:bg-surface-container-low",
                disabled && "opacity-60 cursor-not-allowed",
              )}
              data-testid={`payment-option-${option.value}`}
              data-active={isActive}
            >
              <input
                type="radio"
                name="payment_method"
                value={option.value}
                checked={isActive}
                disabled={disabled}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />

              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center shrink-0",
                      isActive
                        ? "bg-primary"
                        : "bg-surface-container-high",
                    )}
                  >
                    <span
                      className={cn(
                        "w-2.5 h-2.5 rounded-full",
                        isActive
                          ? "bg-on-primary"
                          : "bg-transparent",
                      )}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <MaterialSymbol
                      name={option.icon}
                      size="2xl"
                      className={option.iconClassName}
                    />
                    <span
                      className={cn(
                        "font-bold text-sm text-on-surface",
                        !isActive && "font-semibold",
                      )}
                    >
                      {t(option.labelKey)}
                    </span>
                  </div>
                </div>
                {option.highlightKey && (
                  <span className="bg-secondary text-on-secondary font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full">
                    {t(option.highlightKey)}
                  </span>
                )}
              </div>

              <p className="font-normal text-xs text-on-surface-variant pl-8">
                {t(option.descriptionKey)}
              </p>

              {option.hintKey && (
                <div className="pl-8 pt-1 flex items-center gap-2">
                  <span
                    className={cn(
                      "font-medium text-xs px-2 py-0.5 rounded",
                      isActive
                        ? "bg-surface-container-high text-primary"
                        : "text-on-surface-variant",
                    )}
                  >
                    {t(option.hintKey)}
                  </span>
                </div>
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
}
