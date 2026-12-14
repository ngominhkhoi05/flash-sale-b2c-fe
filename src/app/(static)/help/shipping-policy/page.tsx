import Link from "next/link";
import { MaterialSymbol } from "@/components/ui/material-symbol";

export const metadata = {
  title: "Chính sách vận chuyển & Giao nhận – Vibe Mart",
  description:
    "Thông tin về đối tác vận chuyển, thời gian giao hàng dự kiến, phí vận chuyển và quy trình theo dõi đơn hàng trên Vibe Mart.",
};

export default function ShippingPolicyPage() {
  return (
    <div className="bg-surface min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 space-y-6">
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-sm border border-outline-variant/30 space-y-3">
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <Link href="/" className="hover:text-primary">Trang chủ</Link>
            <span>/</span>
            <Link href="/support" className="hover:text-primary">Hỗ trợ</Link>
            <span>/</span>
            <span className="font-semibold text-on-surface">Chính sách vận chuyển & Giao nhận</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-on-surface">
            Chính sách vận chuyển & Giao nhận
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Vibe Mart hợp tác cùng các đơn vị vận chuyển uy tín (GHTK, GHN, Viettel Post, J&amp;T Express) để giao hàng nhanh chóng và minh bạch trên toàn quốc.
          </p>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-sm border border-outline-variant/30 space-y-6 text-sm text-on-surface">
          <section className="space-y-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <MaterialSymbol name="schedule" size="[20px]" className="text-primary" />
              1. Thời gian xử lý & Giao hàng dự kiến
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-on-surface-variant">
              <li><strong>Thời gian Shop xác nhận &amp; đóng gói</strong>: Trong vòng 24 giờ làm việc kể từ khi đơn hàng chuyển sang trạng thái <em>Chờ shop xác nhận</em>.</li>
              <li><strong>Nội thành TP.HCM &amp; Hà Nội</strong>: Giao hàng trong <strong>1 – 2 ngày</strong> làm việc.</li>
              <li><strong>Các tỉnh thành khác</strong>: Giao hàng trong <strong>2 – 5 ngày</strong> làm việc tùy khoảng cách địa lý.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <MaterialSymbol name="local_shipping" size="[20px]" className="text-primary" />
              2. Quy trình cập nhật trạng thái giao nhận
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              Mọi thay đổi trạng thái từ người bán được đồng bộ theo thời gian thực tới tài khoản của bạn:
              <strong className="text-on-surface"> Chờ shop xác nhận → Shop đã xác nhận • Đang chuẩn bị → Đang giao (kèm mã vận đơn) → Hoàn thành</strong>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <MaterialSymbol name="inventory" size="[20px]" className="text-primary" />
              3. Quy định kiểm tra hàng khi nhận
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-on-surface-variant">
              <li>Quý khách vui lòng quay video mở hộp (unboxing) để làm bằng chứng đối chiếu nếu có phát sinh hư hỏng, thiếu hàng hoặc sai mẫu mã.</li>
              <li>Nếu bưu kiện có dấu hiệu rách vỡ, móp méo nghiêm trọng bên ngoài, quý khách có quyền từ chối nhận hàng và liên hệ ngay Hotline <strong>1900 8888</strong>.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
