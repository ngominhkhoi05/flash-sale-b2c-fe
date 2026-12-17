"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface CartCheckboxProps {
  checked: boolean;
  /** Chọn một phần (vd shop có vài item được tick) — hiển thị dấu "−". */
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: () => void;
  "aria-label": string;
  className?: string;
}

/** Checkbox native dùng trong /cart (item, shop, chọn tất cả). */
export function CartCheckbox({
  checked,
  indeterminate = false,
  disabled = false,
  onChange,
  className,
  ...rest
}: CartCheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate && !checked;
  }, [indeterminate, checked]);

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      aria-label={rest["aria-label"]}
      className={cn(
        "h-4 w-4 shrink-0 cursor-pointer rounded border-outline-variant accent-primary",
        "disabled:cursor-not-allowed disabled:opacity-40",
        className,
      )}
    />
  );
}
