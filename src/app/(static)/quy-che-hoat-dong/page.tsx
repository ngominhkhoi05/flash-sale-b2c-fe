import Link from "next/link";
import { MaterialSymbol } from "@/components/ui/material-symbol";

export const metadata = {
  title: "Quy chế hoạt động – Vibe Mart",
  description:
    "Quy chế vận hành mô phỏng giữa Người mua, Người bán và Hệ thống trên đồ án sinh viên Vibe Mart.",
};

export default function OperationRulesPage() {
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
            <MaterialSymbol name="policy" size="[24px]" label="Quy chế hoạt động" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-on-surface md:text-3xl">
              Quy chế hoạt động (Mô hình đồ án B2C Flash Sale)
            </h1>
            <p className="text-sm text-on-surface-variant">
              Quy định vai trò Người mua – Người bán – Sàn và những hạng mục còn thiếu so với sàn thương mại thật
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
          <div className="flex items-start gap-3">
            <MaterialSymbol name="school" size="[24px]" label="Sinh viên UTC2" className="mt-0.5 shrink-0 text-amber-700" />
            <div className="space-y-1.5 text-sm leading-relaxed">
              <h2 className="text-base font-bold text-amber-900">
                Thông báo sản phẩm phục vụ môn học
              </h2>
              <p>
                <strong>Vibe Mart</strong> là dự án học tập của sinh viên phục vụ môn học{" "}
                <strong>Project và Kiểm thử phần mềm</strong>. Hệ thống <strong>không đăng ký Bộ Công Thương</strong>,
                không tổ chức hoạt động thương mại điện tử hợp pháp ngoài phạm vi mô phỏng và báo cáo đồ án.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-on-surface">
            1. Quy chế phối hợp các vai trò trong hệ thống
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg bg-surface-container-low p-4">
              <h3 className="mb-1.5 font-semibold text-on-surface">Người mua (Buyer)</h3>
              <p className="text-sm leading-relaxed text-on-surface-variant">
                Đăng nhập tài khoản, tìm kiếm sản phẩm, giữ chỗ Flash Sale trong 15 phút, chọn địa chỉ, đặt hàng qua
                ZaloPay QR / Thẻ mô phỏng / COD và theo dõi trạng thái đơn tại <code>/orders</code>.
              </p>
            </div>
            <div className="rounded-lg bg-surface-container-low p-4">
              <h3 className="mb-1.5 font-semibold text-on-surface">Người bán (Seller)</h3>
              <p className="text-sm leading-relaxed text-on-surface-variant">
                Quản lý qua Kênh Người bán (<code>/seller</code>): đăng sản phẩm, tham gia khung giờ Flash Sale, tạo
                voucher, xác nhận đơn mới, cập nhật giao hàng/hủy đơn để đồng bộ sang Người mua.
              </p>
            </div>
            <div className="rounded-lg bg-surface-container-low p-4">
              <h3 className="mb-1.5 font-semibold text-on-surface">Hệ thống (Platform)</h3>
              <p className="text-sm leading-relaxed text-on-surface-variant">
                Điều phối giữ chỗ tồn kho nguyên tử bằng Redis để chống bán quá số lượng (overselling) khi có lượng truy
                cập đồng thời cao, đồng thời đồng bộ thông báo đơn hàng.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-on-surface">
            2. Miễn trừ trách nhiệm &amp; Các hạng mục chưa hoàn thiện
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-on-surface-variant">
            <li>
              <strong>Miễn trừ trách nhiệm giao dịch:</strong> Không có sự ràng buộc pháp lý thương mại, không bảo đảm
              chất lượng hàng hóa vật lý, không giải quyết khiếu nại tài chính thật vì toàn bộ là dữ liệu mô phỏng.
            </li>
            <li>
              <strong>Chưa có thanh toán &amp; đối soát thật:</strong> Chưa kết nối ví/ngân hàng Production, chưa có cơ
              chế ký quỹ (escrow) và quyết toán doanh thu thật cho Seller.
            </li>
            <li>
              <strong>Chưa có vận chuyển &amp; tra soát vận đơn thật:</strong> Chưa tích hợp webhook từ các hãng vận
              chuyển (GHN, GHTK, Viettel Post) mà cập nhật trạng thái trực tiếp từ phía Seller.
            </li>
            <li>
              <strong>Chưa có kiểm duyệt &amp; pháp lý sàn:</strong> Chưa có xác thực giấy phép kinh doanh của Shop,
              chưa có hệ thống khiếu nại/trọng tài tranh chấp tự động hay Chat real-time.
            </li>
          </ul>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-container-low p-5">
          <p className="text-sm text-on-surface-variant">
            Xem thêm{" "}
            <Link href="/terms" className="font-semibold text-primary hover:underline">Điều khoản sử dụng</Link> và{" "}
            <Link href="/privacy" className="font-semibold text-primary hover:underline">Chính sách bảo mật</Link>.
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
