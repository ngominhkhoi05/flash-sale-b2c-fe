import Link from "next/link";
import { MaterialSymbol } from "@/components/ui/material-symbol";

export const metadata = {
  title: "Hướng dẫn đặt hàng & Thanh toán – Vibe Mart",
  description:
    "Hướng dẫn chi tiết quy trình đặt hàng, giữ chỗ Flash Sale và thanh toán qua ZaloPay QR, Thẻ Tín dụng hoặc COD trên Vibe Mart.",
};

const STEPS = [
  {
    step: "Bước 1",
    title: "Đăng ký / Đăng nhập tài khoản",
    desc: "Truy cập trang Đăng nhập (/login) hoặc Đăng ký (/register) bằng Email, Số điện thoại hoặc Google OAuth2 để bắt đầu mua sắm.",
    icon: "person" as const,
  },
  {
    step: "Bước 2",
    title: "Tìm kiếm sản phẩm hoặc săn Flash Sale",
    desc: "Tìm sản phẩm qua thanh tìm kiếm, danh mục, tìm kiếm bằng hình ảnh hoặc truy cập mục Flash Sale (/flash-sale) để chọn sản phẩm giá sốc theo khung giờ vàng.",
    icon: "bolt" as const,
  },
  {
    step: "Bước 3",
    title: "Thêm vào giỏ hoặc Mua ngay (Giữ chỗ Flash Sale)",
    desc: "Bấm 'Thêm vào giỏ' để mua nhiều sản phẩm cùng lúc, hoặc bấm 'Mua ngay' trên sản phẩm Flash Sale. Hệ thống sử dụng khóa nguyên tử Redis để giữ chỗ tồn kho cho bạn trong 15 phút.",
    icon: "shopping_cart" as const,
  },
  {
    step: "Bước 4",
    title: "Xác nhận thông tin & Địa chỉ nhận hàng",
    desc: "Tại trang Xác nhận đơn hàng, kiểm tra hoặc thêm mới địa chỉ nhận hàng (Họ tên, SĐT, Tỉnh/Thành, Quận/Huyện, Phường/Xã, Địa chỉ cụ thể) và áp dụng mã giảm giá (Voucher toàn sàn / Voucher của Shop).",
    icon: "location_on" as const,
  },
  {
    step: "Bước 5",
    title: "Chọn phương thức thanh toán",
    desc: "Bạn có thể chọn 1 trong 3 hình thức: (1) Quét mã ZaloPay QR động, (2) Thẻ Tín dụng / Ghi nợ (Visa, Mastercard, JCB), hoặc (3) Thanh toán khi nhận hàng (COD).",
    icon: "payments" as const,
  },
  {
    step: "Bước 6",
    title: "Theo dõi đơn hàng & Đánh giá",
    desc: "Theo dõi trạng thái đơn hàng cập nhật tức thì tại mục 'Đơn mua của tôi' (/orders) và 'Trung tâm Thông báo' (/account/notifications). Sau khi nhận hàng thành công, bạn có thể gửi đánh giá kèm hình ảnh cho sản phẩm.",
    icon: "local_shipping" as const,
  },
];

export default function ShoppingGuidePage() {
  return (
    <div className="bg-surface min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 space-y-8">
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-sm border border-outline-variant/30 space-y-3">
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <Link href="/" className="hover:text-primary">Trang chủ</Link>
            <span>/</span>
            <Link href="/support" className="hover:text-primary">Hỗ trợ</Link>
            <span>/</span>
            <span className="font-semibold text-on-surface">Hướng dẫn đặt hàng & Thanh toán</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-on-surface">
            Hướng dẫn đặt hàng & Thanh toán
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Quy trình đặt hàng chuẩn trên hệ thống thương mại điện tử Flash Sale B2C — Vibe Mart, đảm bảo giữ chỗ tồn kho chính xác và thanh toán an toàn.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-outline-variant/30 flex items-start gap-4"
            >
              <div className="w-11 h-11 rounded-xl bg-primary-fixed/40 text-primary flex items-center justify-center shrink-0">
                <MaterialSymbol name={item.icon} size="[22px]" />
              </div>
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  {item.step}
                </span>
                <h2 className="text-base font-bold text-on-surface">{item.title}</h2>
                <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-2 text-sm text-amber-950">
          <h2 className="font-bold flex items-center gap-2">
            <MaterialSymbol name="info" size="[18px]" className="text-amber-700" />
            Lưu ý quan trọng khi săn Flash Sale
          </h2>
          <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
            <li>Đơn Flash Sale giữ chỗ tối đa <strong>15 phút</strong>. Nếu quá thời hạn chưa xác nhận hoặc thanh toán, hệ thống tự động hủy đơn và hoàn tồn kho về phiên Flash Sale.</li>
            <li>Mỗi tài khoản có giới hạn số lượng mua tối đa trên từng sản phẩm Flash Sale theo quy định của từng phiên.</li>
            <li>Nếu gặp sự cố thanh toán QR, bạn có thể chuyển sang thanh toán COD ngay tại màn hình xác nhận hoặc trang lỗi thanh toán.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
