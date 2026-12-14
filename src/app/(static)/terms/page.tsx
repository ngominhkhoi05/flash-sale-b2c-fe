import Link from "next/link";
import { MaterialSymbol } from "@/components/ui/material-symbol";

export const metadata = {
  title: "Điều khoản sử dụng & Miễn trừ trách nhiệm – Vibe Mart",
  description:
    "Điều khoản sử dụng, tuyên bố sản phẩm đồ án sinh viên UTC2 và miễn trừ trách nhiệm của hệ thống Vibe Mart.",
};

const IMPLEMENTED_FEATURES = [
  "Luồng mua sắm B2C: Trang chủ, Tìm kiếm sản phẩm, Chi tiết sản phẩm, Trang gian hàng Shop (/shop/[id]), Đánh giá sản phẩm.",
  "Săn Flash Sale theo khung giờ với cơ chế giữ chỗ tồn kho nguyên tử qua Redis (15 phút) và đếm ngược thời gian thực.",
  "Giỏ hàng, Trang xác nhận đơn hàng (/checkout/confirm), Quản lý sổ địa chỉ nhận hàng và Áp dụng Voucher.",
  "Thanh toán đa phương thức: ZaloPay QR (sandbox/mô phỏng), Thẻ tín dụng/ghi nợ (giao diện mô phỏng) và COD.",
  "Đồng bộ đơn hàng & Thông báo giữa Người mua và Kênh Người bán (/seller/*): quản lý sản phẩm, xác nhận đơn, chuyển trạng thái giao hàng, quản lý voucher và hồ sơ shop.",
  "Xác thực người dùng bằng JWT, Đăng ký/Đăng nhập và Google OAuth2.",
];

const MISSING_FEATURES = [
  "Chưa tích hợp cổng thanh toán thương mại thật (ZaloPay Production, Visa/Mastercard/3D-Secure thật); không thực hiện trừ tiền thật.",
  "Chưa kết nối API đơn vị vận chuyển thực tế (GHN, GHTK, Viettel Post, J&T); trạng thái giao vận được mô phỏng qua Kênh Người bán.",
  "Chưa có tính năng Chat trực tuyến (Real-time Messaging) giữa Người mua và Người bán.",
  "Chưa có ứng dụng di động iOS/Android chính thức; một số tính năng phụ như Tìm kiếm bằng hình ảnh mới ở mức thử nghiệm.",
  "Chưa có quy trình xác minh danh tính eKYC, xuất hóa đơn VAT điện tử hay đăng ký Bộ Công Thương.",
];

export default function TermsPage() {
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
            <MaterialSymbol name="gavel" size="[24px]" label="Điều khoản sử dụng" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-on-surface md:text-3xl">
              Điều khoản sử dụng &amp; Miễn trừ trách nhiệm
            </h1>
            <p className="text-sm text-on-surface-variant">
              Áp dụng cho nền tảng học tập &amp; kiểm thử Vibe Mart (Flash Sale B2C)
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* Tuyên bố đồ án sinh viên */}
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
          <div className="flex items-start gap-3">
            <MaterialSymbol name="school" size="[24px]" label="Đồ án sinh viên" className="mt-0.5 shrink-0 text-amber-700" />
            <div className="space-y-2 text-sm leading-relaxed">
              <h2 className="text-base font-bold text-amber-900">
                1. Tuyên bố về mục đích học thuật (Sản phẩm của sinh viên)
              </h2>
              <p>
                <strong>Vibe Mart</strong> là sản phẩm phần mềm do nhóm sinh viên thực hiện nhằm phục vụ cho
                <strong> môn học Project và Kiểm thử phần mềm (Software Testing)</strong>. Hệ thống{" "}
                <strong>không phải</strong> là sàn thương mại điện tử hoạt động thương mại thực tế và không đại diện
                cho bất kỳ doanh nghiệp bán lẻ nào.
              </p>
            </div>
          </div>
        </section>

        {/* Miễn trừ trách nhiệm */}
        <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-on-surface">
            <MaterialSymbol name="shield_alert" size="[20px]" label="Miễn trừ" className="text-red-600" />
            2. Tuyên bố miễn trừ trách nhiệm
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-on-surface-variant">
            <li>
              <strong>Không phát sinh giao dịch tài chính thật:</strong> Mọi đơn hàng, số tiền hiển thị, mã QR ZaloPay
              hay biểu mẫu thẻ tín dụng đều là dữ liệu mô phỏng phục vụ kiểm thử chức năng và hiệu năng. Hệ thống không
              thu tiền và không giao nhận hàng hóa thật.
            </li>
            <li>
              <strong>Dữ liệu thử nghiệm:</strong> Toàn bộ sản phẩm, giá bán, tồn kho Flash Sale, voucher, tên Shop và
              đánh giá đều là dữ liệu giả lập (seed/test data) và có thể bị đặt lại (reset) bất kỳ lúc nào trong quá
              trình kiểm thử.
            </li>
            <li>
              <strong>Trách nhiệm của người dùng:</strong> Người dùng truy cập thử nghiệm tự chịu trách nhiệm nếu tự ý
              nhập thông tin cá nhân nhạy cảm, mật khẩu dùng chung với các dịch vụ khác, hoặc thông tin thẻ ngân hàng
              thật vào hệ thống demo.
            </li>
            <li>
              <strong>Giới hạn trách nhiệm của nhóm phát triển:</strong> Nhóm sinh viên thực hiện và đơn vị đào tạo
              được miễn trừ hoàn toàn trách nhiệm pháp lý, tài chính hoặc bồi thường thiệt hại trực tiếp/gián tiếp phát
              sinh từ việc sử dụng hệ thống ngoài mục đích học tập, báo cáo đồ án và kiểm thử.
            </li>
          </ul>
        </section>

        {/* Hiện trạng tính năng & Phần còn thiếu */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
              <MaterialSymbol name="check_circle" size="[20px]" label="Đã hoàn thiện" className="text-emerald-600" />
              3. Các chức năng hệ thống đã có
            </h2>
            <ul className="space-y-2 text-sm leading-relaxed text-on-surface-variant">
              {IMPLEMENTED_FEATURES.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
              <MaterialSymbol name="info" size="[20px]" label="Còn thiếu" className="text-amber-600" />
              4. Những phần còn thiếu / Giới hạn hiện tại
            </h2>
            <ul className="space-y-2 text-sm leading-relaxed text-on-surface-variant">
              {MISSING_FEATURES.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-container-low p-5">
          <p className="text-sm text-on-surface-variant">
            Xem thêm <Link href="/privacy" className="font-semibold text-primary hover:underline">Chính sách bảo mật</Link> và{" "}
            <Link href="/quy-che-hoat-dong" className="font-semibold text-primary hover:underline">Quy chế hoạt động</Link>.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-container"
          >
            Quay lại mua sắm thử nghiệm
          </Link>
        </div>
      </div>
    </div>
  );
}
