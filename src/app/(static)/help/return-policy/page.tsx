import Link from "next/link";
import { MaterialSymbol } from "@/components/ui/material-symbol";

export const metadata = {
  title: "Chính sách bảo hành & Đổi trả – Vibe Mart",
  description:
    "Quy định về điều kiện đổi trả trong 7 ngày, hoàn tiền, hủy đơn và bảo hành chính hãng trên Vibe Mart.",
};

export default function ReturnPolicyPage() {
  return (
    <div className="bg-surface min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 space-y-6">
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-sm border border-outline-variant/30 space-y-3">
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <Link href="/" className="hover:text-primary">Trang chủ</Link>
            <span>/</span>
            <Link href="/support" className="hover:text-primary">Hỗ trợ</Link>
            <span>/</span>
            <span className="font-semibold text-on-surface">Chính sách bảo hành & Đổi trả</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-on-surface">
            Chính sách bảo hành & Đổi trả
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Vibe Mart cam kết bảo vệ quyền lợi người mua với chính sách đổi trả minh bạch trong vòng 7 ngày và bảo hành chính hãng từ gian hàng.
          </p>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 shadow-sm border border-outline-variant/30 space-y-6 text-sm text-on-surface">
          <section className="space-y-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <MaterialSymbol name="verified_user" size="[20px]" className="text-primary" />
              1. Điều kiện chấp nhận đổi trả (trong vòng 7 ngày)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-on-surface-variant">
              <li>Sản phẩm bị lỗi kỹ thuật từ nhà sản xuất hoặc hư hỏng trong quá trình vận chuyển.</li>
              <li>Gian hàng giao sai mẫu mã, phân loại (màu sắc, kích thước) hoặc thiếu số lượng so với đơn đã đặt.</li>
              <li>Sản phẩm còn nguyên tem mác, hộp/phụ kiện đi kèm và chưa qua sử dụng (trừ trường hợp kiểm tra lỗi kỹ thuật).</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <MaterialSymbol name="cancel" size="[20px]" className="text-primary" />
              2. Chính sách hủy đơn & Hoàn tiền
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-on-surface-variant">
              <li>Bạn có thể chủ động <strong>Hủy đơn</strong> trực tiếp tại trang <em>Đơn mua của tôi</em> (/orders) khi đơn đang ở trạng thái <em>Chờ thanh toán</em> hoặc <em>Chờ shop xác nhận</em>.</li>
              <li>Với đơn đã thanh toán qua ZaloPay/Thẻ và được hủy hợp lệ, hệ thống sẽ đối soát hoàn tiền về phương thức thanh toán ban đầu trong <strong>3 – 5 ngày làm việc</strong>.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold flex items-center gap-2">
              <MaterialSymbol name="support_agent" size="[20px]" className="text-primary" />
              3. Hỗ trợ bảo hành & Khiếu nại
            </h2>
            <p className="text-on-surface-variant leading-relaxed">
              Mọi thắc mắc về bảo hành sản phẩm hoặc yêu cầu hỗ trợ đổi trả, vui lòng liên hệ tổng đài{" "}
              <strong className="text-primary">1900 8888</strong> hoặc email{" "}
              <strong className="text-primary">cskh@vibemart.vn</strong> kèm mã đơn hàng và video mở hộp.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
