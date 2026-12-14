import Link from "next/link";
import { MaterialSymbol } from "@/components/ui/material-symbol";

export const metadata = {
  title: "Chính sách bảo mật – Vibe Mart",
  description:
    "Chính sách bảo mật dữ liệu thử nghiệm, phạm vi lưu trữ thông tin và miễn trừ trách nhiệm cho đồ án sinh viên Vibe Mart.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-[960px] px-4 py-10 md:px-8">
      <div className="mb-8 flex flex-col gap-3">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <MaterialSymbol name="arrow_back" size="[18px]" label="Quay lại" />
          Về trang chủ
        </Link>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MaterialSymbol name="lock" size="[24px]" label="Chính sách bảo mật" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-on-surface md:text-3xl">
              Chính sách bảo mật dữ liệu (Môi trường đồ án)
            </h1>
            <p className="text-sm text-on-surface-variant">
              Minh bạch về dữ liệu lưu trữ, xử lý và giới hạn bảo mật trên Vibe Mart
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
          <div className="flex items-start gap-3">
            <MaterialSymbol name="school" size="[24px]" label="Học thuật" className="mt-0.5 shrink-0 text-amber-700" />
            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="text-base font-bold text-amber-900">
                Khuyến cáo quan trọng cho đồ án sinh viên
              </h2>
              <p>
                Đây là hệ thống do sinh viên phát triển phục vụ <strong>môn học Project và Kiểm thử phần mềm</strong>.
                Vui lòng <strong>không sử dụng mật khẩu thật, số CMND/CCCD thật hoặc thông tin thẻ ngân hàng thật</strong>{" "}
                khi thao tác trên trang web.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-on-surface">
            1. Dữ liệu hệ thống đang thu thập &amp; lưu trữ
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-on-surface-variant">
            <li>
              <strong>Thông tin tài khoản:</strong> Họ tên, email, số điện thoại, vai trò (Buyer/Seller/Admin) và mật
              khẩu đã mã hóa (hoặc thông tin định danh cơ bản khi đăng nhập qua Google OAuth2) lưu tại cơ sở dữ liệu
              PostgreSQL.
            </li>
            <li>
              <strong>Dữ liệu phiên &amp; giữ chỗ Flash Sale:</strong> Token xác thực JWT, trạng thái giữ chỗ tồn kho
              trong 15 phút được lưu tạm thời trên Redis và bộ nhớ trình duyệt (localStorage / session).
            </li>
            <li>
              <strong>Thông tin đơn hàng &amp; địa chỉ nhận hàng:</strong> Địa chỉ giao hàng thử nghiệm, lịch sử đơn mua,
              voucher đã lưu và thông báo đồng bộ giữa Người mua – Người bán.
            </li>
            <li>
              <strong>Thông tin thẻ tín dụng trên giao diện thanh toán:</strong> Chỉ dùng để minh họa/kiểm thử luồng
              UI checkout; hệ thống <strong>không</strong> lưu trữ số thẻ, CVV hay gửi dữ liệu thẻ tới bất kỳ cổng
              thanh toán ngân hàng thật nào.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-on-surface">
            2. Miễn trừ trách nhiệm về bảo mật &amp; Dữ liệu còn thiếu
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-on-surface-variant">
            <li>
              <strong>Chưa đạt chuẩn vận hành thương mại (Production Compliance):</strong> Hệ thống chưa tích hợp chứng
              nhận PCI-DSS thực tế, chưa có xác thực 2 lớp (2FA/OTP SMS), chưa có kiểm toán bảo mật độc lập (PenTest
              chứng nhận) và chưa kết nối cơ chế mã hóa đầu cuối cho tin nhắn.
            </li>
            <li>
              <strong>Quyền xóa / đặt lại dữ liệu:</strong> Dữ liệu trong môi trường demo/localhost có thể bị xóa hoặc
              khởi tạo lại (reset seed) phục vụ báo cáo môn học mà không cần báo trước.
            </li>
            <li>
              <strong>Miễn trừ trách nhiệm:</strong> Nhóm sinh viên thực hiện được miễn trừ mọi trách nhiệm nếu người
              dùng tự ý cung cấp dữ liệu cá nhân nhạy cảm hoặc tài khoản tài chính thật vào môi trường kiểm thử này.
            </li>
          </ul>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-container-low p-5">
          <p className="text-sm text-on-surface-variant">
            Tham khảo thêm{" "}
            <Link href="/terms" className="font-semibold text-primary hover:underline">Điều khoản sử dụng</Link> và{" "}
            <Link href="/quy-che-hoat-dong" className="font-semibold text-primary hover:underline">Quy chế hoạt động</Link>.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-container"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
