"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ErrorState } from "@/components/common/ErrorState";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckoutAddressCard } from "@/components/storefront/checkout/CheckoutAddressCard";
import { AddressPickerModal } from "@/components/storefront/checkout/AddressPickerModal";
import type { Address } from "@/features/checkout";
import { apiFetch } from "@/lib/api";
import {
  updateOrderPaymentMethod,
  type BackendOrderDetail,
} from "@/features/orders/api";
import { formatVND } from "@/lib/utils";

interface BackendUserAddress {
  id: number;
  contactName?: string;
  recipientName?: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  detailAddress?: string;
  street?: string;
  isDefault: boolean;
}

function mapToCheckoutAddress(a: BackendUserAddress): Address {
  return {
    id: a.id,
    recipientName: a.contactName || a.recipientName || "Khách hàng",
    phone: a.phone || "",
    street: a.detailAddress || a.street || "",
    ward: a.ward || "",
    district: a.district || "",
    city: a.province || "",
    isDefault: Boolean(a.isDefault),
  };
}

interface ConfirmOrderContentProps {
  orderCode?: string;
}

export function ConfirmOrderContent({ orderCode }: ConfirmOrderContentProps) {
  const router = useRouter();
  const qc = useQueryClient();
  const code = orderCode?.trim() ?? "";

  const [paymentMethod, setPaymentMethod] = useState<"ZALOPAY" | "COD" | "CREDIT_CARD">("ZALOPAY");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cardForm, setCardForm] = useState({
    cardNumber: "",
    cardHolder: "",
    expiry: "",
    cvv: "",
  });

  // Address states (Shopee-style picker + add new modal)
  const [selectedAddressId, setSelectedAddressId] = useState<number | undefined>(undefined);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [form, setForm] = useState({
    contactName: "",
    phone: "",
    province: "",
    district: "",
    ward: "",
    detailAddress: "",
    isDefault: true,
  });

  const query = useQuery<BackendOrderDetail[]>({
    queryKey: ["orders", "confirm", code],
    queryFn: () =>
      apiFetch<BackendOrderDetail[]>("/api/v1/orders/by-codes", {
        method: "GET",
        query: { codes: code },
      }),
    enabled: code.length > 0,
    staleTime: 1000 * 30,
  });

  const addressesQuery = useQuery<Address[]>({
    queryKey: ["user", "addresses"],
    queryFn: async () => {
      const res = await apiFetch<BackendUserAddress[]>("/api/v1/users/addresses", {
        method: "GET",
      });
      return (Array.isArray(res) ? res : []).map(mapToCheckoutAddress);
    },
    staleTime: 1000 * 30,
  });

  const orders = query.data ?? [];
  const addresses = addressesQuery.data ?? [];

  const activeAddress: Address | null = (() => {
    if (selectedAddressId !== undefined) {
      const found = addresses.find((a) => a.id === selectedAddressId);
      if (found) return found;
    }
    if (addresses.length > 0) {
      return addresses.find((a) => a.isDefault) ?? addresses[0];
    }
    const orderAddr = orders[0]?.shippingAddress;
    if (orderAddr && (orderAddr.recipientName || orderAddr.fullAddress)) {
      return {
        id: 0,
        recipientName: orderAddr.recipientName || "Khách hàng",
        phone: orderAddr.phone || "",
        street: orderAddr.fullAddress || "",
        ward: "",
        district: "",
        city: "",
        isDefault: true,
      };
    }
    return null;
  })();

  if (!code) {
    return (
      <div className="max-w-[720px] mx-auto py-10 px-4">
        <ErrorState
          title="Không tìm thấy mã đơn hàng"
          message="Vui lòng chọn sản phẩm Flash Sale để tạo đơn giữ chỗ trước khi xác nhận."
          onRetry={() => router.push("/flash-sale")}
        />
      </div>
    );
  }

  if (query.isLoading) {
    return (
      <div className="max-w-[1040px] mx-auto py-8 px-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
        <div className="lg:col-span-4">
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (query.isError || orders.length === 0) {
    return (
      <div className="max-w-[720px] mx-auto py-10 px-4">
        <ErrorState
          title="Không thể tải thông tin xác nhận đơn hàng"
          message="Đơn giữ chỗ có thể đã hết hạn hoặc bạn chưa đăng nhập đúng tài khoản đặt hàng."
          onRetry={() => {
            void query.refetch();
          }}
        />
      </div>
    );
  }

  const primaryOrder = orders[0];
  const grandDiscount = orders.reduce((s, o) => s + (o.discountAmount || 0), 0);
  const grandTotal = orders.reduce((s, o) => s + o.totalAmount, 0);
  const grandSubtotal = grandTotal + grandDiscount;

  const handleSaveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.contactName.trim() ||
      !form.phone.trim() ||
      !form.province.trim() ||
      !form.district.trim() ||
      !form.ward.trim() ||
      !form.detailAddress.trim()
    ) {
      toast.error("Vui lòng điền đầy đủ thông tin địa chỉ nhận hàng.");
      return;
    }

    try {
      setIsSavingAddress(true);
      const created = await apiFetch<BackendUserAddress>("/api/v1/users/addresses", {
        method: "POST",
        json: form,
      });
      await qc.invalidateQueries({ queryKey: ["user", "addresses"] });
      setSelectedAddressId(created.id);
      setIsAddModalOpen(false);
      setForm({
        contactName: "",
        phone: "",
        province: "",
        district: "",
        ward: "",
        detailAddress: "",
        isDefault: true,
      });
      toast.success("Đã thêm địa chỉ nhận hàng mới!");
    } catch {
      toast.error("Không thể lưu địa chỉ. Vui lòng kiểm tra lại thông tin.");
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleConfirmAndPay = async () => {
    if (!activeAddress) {
      toast.error("Vui lòng thêm địa chỉ nhận hàng trước khi xác nhận đơn.");
      setIsAddModalOpen(true);
      return;
    }

    try {
      setIsSubmitting(true);
      if (paymentMethod === "ZALOPAY") {
        router.push(`/checkout/qr?orderCode=${encodeURIComponent(code)}`);
        return;
      }

      if (paymentMethod === "CREDIT_CARD") {
        const digits = cardForm.cardNumber.replace(/\s+/g, "");
        if (digits.length < 13 || digits.length > 19 || !/^\d+$/.test(digits)) {
          toast.error("Vui lòng nhập số thẻ tín dụng hợp lệ (13–19 chữ số).");
          setIsSubmitting(false);
          return;
        }
        if (!cardForm.cardHolder.trim()) {
          toast.error("Vui lòng nhập tên chủ thẻ.");
          setIsSubmitting(false);
          return;
        }
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardForm.expiry.trim())) {
          toast.error("Ngày hết hạn không hợp lệ (định dạng MM/YY).");
          setIsSubmitting(false);
          return;
        }
        if (!/^\d{3,4}$/.test(cardForm.cvv.trim())) {
          toast.error("Mã CVV phải gồm 3–4 chữ số.");
          setIsSubmitting(false);
          return;
        }
      }

      await Promise.all(
        orders.map((o) => updateOrderPaymentMethod(o.id, paymentMethod)),
      );
      toast.success(
        paymentMethod === "CREDIT_CARD"
          ? "Thanh toán qua thẻ tín dụng thành công!"
          : "Xác nhận đặt hàng COD thành công!",
      );
      router.push(`/checkout/success?orderCode=${encodeURIComponent(code)}`);
    } catch {
      toast.error("Không thể xác nhận đơn hàng. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1040px] mx-auto py-6 px-4 space-y-5">
      {/* Header Banner */}
      <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-amber-900 text-sm">
          <MaterialSymbol name="verified_user" size="[20px]" className="text-amber-600 shrink-0" />
          <span>
            Đơn hàng <strong>{code}</strong> đang được giữ chỗ Flash Sale. Vui lòng kiểm tra thông tin và xác nhận trước khi thanh toán.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Shopee Address Card + Items + Payment Method */}
        <div className="lg:col-span-8 space-y-5">
          {/* 1. Địa chỉ nhận hàng kiểu Shopee */}
          {activeAddress ? (
            <CheckoutAddressCard
              address={activeAddress}
              onChange={() => setIsPickerOpen(true)}
            />
          ) : (
            <div className="relative bg-white rounded-xl p-5 shadow-sm border border-slate-200/80 overflow-hidden flex items-center justify-between gap-4">
              <span
                aria-hidden
                className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-secondary to-primary-container"
              />
              <div className="flex items-center gap-3">
                <MaterialSymbol name="location_on" size="xl" className="text-primary" />
                <div>
                  <h2 className="font-semibold text-base text-on-surface">
                    Địa chỉ nhận hàng
                  </h2>
                  <p className="text-sm text-on-surface-variant">
                    Bạn chưa có địa chỉ giao hàng nào. Hãy thêm địa chỉ như trên Shopee để tiếp tục.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:bg-primary-hover transition-colors shrink-0 cursor-pointer"
              >
                + Thêm địa chỉ mới
              </button>
            </div>
          )}

          {/* 2. Sản phẩm trong đơn hàng */}
          <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm border border-outline-variant/30 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div className="flex items-center gap-2">
                <MaterialSymbol name="storefront" size="[20px]" className="text-primary" />
                <h2 className="text-base font-bold text-on-surface">
                  Xác nhận sản phẩm ({orders.length} đơn hàng)
                </h2>
              </div>
              <span className="text-xs font-medium text-on-surface-variant">
                Mã đơn: {primaryOrder.orderCode}
              </span>
            </div>

            {orders.map((order) => (
              <div key={order.id} className="space-y-3">
                <div className="flex items-center justify-between text-xs text-on-surface-variant bg-surface-container-low/60 px-3 py-1.5 rounded-lg">
                  <span className="font-semibold text-on-surface">
                    {order.storeName}
                  </span>
                  <span>Mã: {order.orderCode}</span>
                </div>

                {(order.items ?? []).map((item, idx) => (
                  <div
                    key={`${order.id}-${idx}`}
                    className="flex items-center justify-between gap-4 py-2 border-b last:border-b-0 border-outline-variant/15"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/placeholder-product.png"
                        alt={item.productName}
                        className="w-14 h-14 rounded-lg object-cover border border-outline-variant/30 shrink-0 bg-surface-container-low"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-on-surface truncate">
                          {item.productName}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          Phân loại: {item.variantName} · SL: x{item.quantity}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-on-surface">
                        {formatVND(item.priceAtPurchase * item.quantity)}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {formatVND(item.priceAtPurchase)} / sp
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* 3. Chọn phương thức thanh toán */}
          <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm border border-outline-variant/30 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <MaterialSymbol name="payments" size="[20px]" className="text-primary" />
              <h2 className="text-base font-bold text-on-surface">
                Chọn phương thức thanh toán
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("ZALOPAY")}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  paymentMethod === "ZALOPAY"
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-outline-variant/40 hover:bg-surface-container-low/50"
                }`}
              >
                <MaterialSymbol
                  name="qr_code_2"
                  size="[22px]"
                  className={paymentMethod === "ZALOPAY" ? "text-primary" : "text-on-surface-variant"}
                />
                <div>
                  <p className="text-sm font-bold text-on-surface">ZaloPay QR</p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Quét mã QR động tức thì
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("CREDIT_CARD")}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  paymentMethod === "CREDIT_CARD"
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-outline-variant/40 hover:bg-surface-container-low/50"
                }`}
              >
                <MaterialSymbol
                  name="credit_card"
                  size="[22px]"
                  className={paymentMethod === "CREDIT_CARD" ? "text-primary" : "text-on-surface-variant"}
                />
                <div>
                  <p className="text-sm font-bold text-on-surface">Thẻ Tín dụng / Ghi nợ</p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Visa, Mastercard, JCB
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  paymentMethod === "COD"
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-outline-variant/40 hover:bg-surface-container-low/50"
                }`}
              >
                <MaterialSymbol
                  name="local_shipping"
                  size="[22px]"
                  className={paymentMethod === "COD" ? "text-primary" : "text-on-surface-variant"}
                />
                <div>
                  <p className="text-sm font-bold text-on-surface">Thanh toán COD</p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Trả tiền mặt khi nhận hàng
                  </p>
                </div>
              </button>
            </div>

            {paymentMethod === "CREDIT_CARD" && (
              <div className="mt-3 p-4 rounded-xl bg-surface-container-low/50 border border-outline-variant/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-on-surface">
                    Thông tin thẻ Tín dụng / Ghi nợ (Visa / Mastercard / JCB)
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Bảo mật PCI-DSS
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Số thẻ
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={19}
                      placeholder="4111 1111 1111 1111"
                      value={cardForm.cardNumber}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, "").slice(0, 16);
                        const formatted = raw.replace(/(.{4})/g, "$1 ").trim();
                        setCardForm({ ...cardForm, cardNumber: formatted });
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-primary"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Tên in trên thẻ (không dấu)
                    </label>
                    <input
                      type="text"
                      placeholder="NGUYEN VAN BUYER"
                      value={cardForm.cardHolder}
                      onChange={(e) =>
                        setCardForm({ ...cardForm, cardHolder: e.target.value.toUpperCase() })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Ngày hết hạn (MM/YY)
                    </label>
                    <input
                      type="text"
                      maxLength={5}
                      placeholder="12/28"
                      value={cardForm.expiry}
                      onChange={(e) => {
                        let v = e.target.value.replace(/[^\d]/g, "").slice(0, 4);
                        if (v.length >= 3) v = `${v.slice(0, 2)}/${v.slice(2)}`;
                        setCardForm({ ...cardForm, expiry: v });
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Mã bảo mật (CVV)
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      placeholder="123"
                      value={cardForm.cvv}
                      onChange={(e) =>
                        setCardForm({
                          ...cardForm,
                          cvv: e.target.value.replace(/\D/g, "").slice(0, 4),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-primary"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Order Summary & Confirm CTA */}
        <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl p-5 shadow-sm border border-outline-variant/30 space-y-4 sticky top-20">
          <h2 className="text-base font-bold text-on-surface border-b border-outline-variant/20 pb-3">
            Tóm tắt đơn hàng
          </h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-on-surface-variant">
              <span>Tạm tính</span>
              <span>{formatVND(grandSubtotal)}</span>
            </div>
            {grandDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Giảm giá voucher</span>
                <span>-{formatVND(grandDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-on-surface-variant">
              <span>Phí vận chuyển</span>
              <span className="text-emerald-700 font-medium">Miễn phí</span>
            </div>
            <div className="pt-3 border-t border-outline-variant/20 flex justify-between items-baseline">
              <span className="font-bold text-on-surface">Tổng thanh toán</span>
              <span className="text-xl font-bold text-primary">
                {formatVND(grandTotal)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirmAndPay}
            className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-sm shadow-sm transition-all disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
          >
            <span>
              {isSubmitting
                ? "Đang xử lý..."
                : paymentMethod === "ZALOPAY"
                ? "Xác nhận & Thanh toán QR"
                : paymentMethod === "CREDIT_CARD"
                ? "Thanh toán bằng Thẻ Tín dụng"
                : "Xác nhận đặt hàng (COD)"}
            </span>
            <MaterialSymbol name="arrow_forward" size="[18px]" />
          </button>

          <Link
            href="/flash-sale"
            className="block text-center text-xs text-on-surface-variant hover:text-on-surface py-1"
          >
            Quay lại danh sách Flash Sale
          </Link>
        </div>
      </div>

      {/* Shopee Address Picker Modal */}
      <AddressPickerModal
        open={isPickerOpen}
        addresses={addresses}
        selectedId={activeAddress?.id}
        onSelect={(addr) => {
          setSelectedAddressId(addr.id);
          setIsPickerOpen(false);
        }}
        onAddNew={() => {
          setIsPickerOpen(false);
          setIsAddModalOpen(true);
        }}
        onClose={() => setIsPickerOpen(false)}
      />

      {/* Shopee-style Add New Address Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Địa chỉ mới"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">Địa chỉ mới</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <MaterialSymbol name="close" size="[20px]" />
              </button>
            </div>

            <form onSubmit={handleSaveNewAddress} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Nguyễn Văn A"
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="0901234567"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Tỉnh / Thành phố
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="TP. Hồ Chí Minh"
                    value={form.province}
                    onChange={(e) => setForm({ ...form, province: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Quận / Huyện
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="TP. Thủ Đức"
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Phường / Xã
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Tăng Nhơn Phú A"
                    value={form.ward}
                    onChange={(e) => setForm({ ...form, ward: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Địa chỉ cụ thể
                </label>
                <input
                  type="text"
                  required
                  placeholder="Số nhà, tên đường (vd: 450 Lê Văn Việt)"
                  value={form.detailAddress}
                  onChange={(e) => setForm({ ...form, detailAddress: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-primary"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-on-surface cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                  className="rounded border-slate-300 text-primary focus:ring-primary"
                />
                <span>Đặt làm địa chỉ mặc định</span>
              </label>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-on-surface-variant hover:bg-slate-100 cursor-pointer"
                >
                  Trở lại
                </button>
                <button
                  type="submit"
                  disabled={isSavingAddress}
                  className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isSavingAddress ? "Đang lưu..." : "Hoàn thành"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
