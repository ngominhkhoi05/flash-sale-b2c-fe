"use client";

import { useTranslations } from "next-intl";

import { MaterialSymbol } from "@/components/ui/material-symbol";
import { cn } from "@/lib/utils";

/** Phương thức thanh toán hỗ trợ cho đơn Flash Sale (Batch C #3: không có thẻ tín dụng). */
export type ConfirmPaymentMethod = "ZALOPAY" | "COD";

const METHODS: { value: ConfirmPaymentMethod; icon: string; labelKey: "zalopay" | "cod"; hintKey: "zalopayHint" | "codHint" }[] = [
  { value: "ZALOPAY", icon: "qr_code_2", labelKey: "zalopay", hintKey: "zalopayHint" },
  { value: "COD", icon: "local_shipping", labelKey: "cod", hintKey: "codHint" },
];

interface ConfirmPaymentMethodsProps {
  value: ConfirmPaymentMethod;
  onChange: (value: ConfirmPaymentMethod) => void;
  disabled?: boolean;
}

export function ConfirmPaymentMethods({ value, onChange, disabled }: ConfirmPaymentMethodsProps) {
  const t = useTranslations("storefront.checkout.confirm");

  return (
    <section className="bg-surface-container-lowest rounded-xl p-5 border border-outline-variant/30 space-y-3">
      <div className="flex items-center gap-2">
        <MaterialSymbol name="payments" size="[20px]" className="text-primary" />
        <h2 className="text-base font-semibold text-on-surface">{t("paymentTitle")}</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {METHODS.map((m) => {
          const active = value === m.value;
          return (
            <button
              key={m.value}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onChange(m.value)}
              className={cn(
                "p-3.5 rounded-xl border text-left transition-colors flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                active
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-outline-variant/40 hover:bg-surface-container",
              )}
            >
              <MaterialSymbol
                name={m.icon}
                size="[22px]"
                className={active ? "text-primary" : "text-on-surface-variant"}
              />
              <span>
                <span className="block text-sm font-semibold text-on-surface">{t(m.labelKey)}</span>
                <span className="block text-xs text-on-surface-variant mt-0.5">{t(m.hintKey)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
