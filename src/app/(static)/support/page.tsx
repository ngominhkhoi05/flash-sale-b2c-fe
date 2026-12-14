"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MaterialSymbol } from "@/components/ui/material-symbol";
import { ROUTES } from "@/lib/constants";

type FaqCategory =
  | "Tất cả"
  | "Tài khoản & Địa chỉ"
  | "Flash Sale & Giữ chỗ"
  | "Đặt hàng & Thanh toán"
  | "Đơn hàng & Đổi trả"
  | "Kênh Người bán & Đồ án";

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, "Tất cả">;
  question: string;
  answer: string;
}

const CATEGORIES: FaqCategory[] = [
  "Tất cả",
  "Tài khoản & Địa chỉ",
  "Flash Sale & Giữ chỗ",
  "Đặt hàng & Thanh toán",
  "Đơn hàng & Đổi trả",
  "Kênh Người bán & Đồ án",
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "acc-1",
    category: "Tài khoản & Địa chỉ",
    question: "Làm thế nào để đăng nhập hoặc tạo tài khoản trên Vibe Mart?",
    answer:
      "Bạn có thể bấm 'Đăng nhập' hoặc 'Đăng ký' ở góc trên bên phải để tạo tài khoản bằng Email/Số điện thoại, hoặc dùng nút đăng nhập nhanh qua Google OAuth2. Khi bấm 'Mua ngay' mà chưa đăng nhập, hệ thống sẽ tự động chuyển bạn tới trang đăng nhập và quay lại sản phẩm sau khi hoàn tất.",
  },
  {
    id: "acc-2",
    category: "Tài khoản & Địa chỉ",
    question: "Tôi quản lý và chọn địa chỉ nhận hàng như thế nào?",
    answer:
      "Truy cập 'Tài khoản của tôi' -> 'Sổ địa chỉ' (/account/addresses) để thêm mới, chỉnh sửa hoặc đặt địa chỉ mặc định (gồm Họ tên, SĐT, Tỉnh/Thành, Quận/Huyện, Phường/Xã và địa chỉ chi tiết). Bạn cũng có thể đổi nhanh địa chỉ ngay tại trang Xác nhận đơn hàng trước khi thanh toán.",
  },
  {
    id: "fs-1",
    category: "Flash Sale & Giữ chỗ",
    question: "Cơ chế giữ chỗ Flash Sale 15 phút hoạt động ra sao?",
    answer:
      "Khi bạn bấm 'Mua ngay' sản phẩm Flash Sale, hệ thống dùng khóa nguyên tử Redis để giữ suất tồn kho giá sốc cho riêng bạn trong vòng 15 phút. Nếu bạn hoàn tất thanh toán trước khi đồng hồ đếm ngược kết thúc, đơn hàng được xác nhận; nếu quá hạn 15 phút, suất giữ chỗ sẽ tự động hủy và hoàn lại kho cho người khác.",
  },
  {
    id: "fs-2",
    category: "Flash Sale & Giữ chỗ",
    question: "Tại sao tôi thấy sản phẩm Flash Sale báo hết hàng dù chưa hết giờ?",
    answer:
      "Mỗi phiên Flash Sale giới hạn số lượng suất bán nhất định. Khi toàn bộ suất đã được giữ chỗ hoặc thanh toán hết, hệ thống sẽ khóa nút mua để chống bán vượt tồn kho (overselling). Bạn có thể chờ nếu có đơn hết hạn giữ chỗ hoàn kho hoặc chuyển sang mua ở khung giờ tiếp theo.",
  },
  {
    id: "pay-1",
    category: "Đặt hàng & Thanh toán",
    question: "Quy trình đặt hàng qua trang Xác nhận đơn hàng gồm những bước nào?",
    answer:
      "Sau khi bấm 'Mua ngay' hoặc thanh toán từ Giỏ hàng, bạn sẽ đi qua trang Xác nhận đơn hàng (/checkout/confirm) để kiểm tra sản phẩm, phân loại/số lượng, địa chỉ nhận hàng, áp dụng Voucher (nếu có) và chọn phương thức thanh toán trước khi chuyển sang bước hoàn tất thanh toán.",
  },
  {
    id: "pay-2",
    category: "Đặt hàng & Thanh toán",
    question: "Vibe Mart hỗ trợ những phương thức thanh toán nào?",
    answer:
      "Hệ thống hỗ trợ 3 phương thức: (1) Thanh toán qua mã ZaloPay QR động, (2) Thanh toán bằng Thẻ Tín dụng / Ghi nợ (Visa, Mastercard, JCB - giao diện mô phỏng), và (3) Thanh toán khi nhận hàng (COD).",
  },
  {
    id: "ord-1",
    category: "Đơn hàng & Đổi trả",
    question: "Tôi theo dõi trạng thái đơn hàng và thông báo ở đâu?",
    answer:
      "Bạn vào mục 'Đơn mua của tôi' (/orders) để xem chi tiết từng trạng thái (Chờ thanh toán, Đã xác nhận, Đang giao, Hoàn thành, Đã hủy). Ngoài ra, bạn có thể rê chuột vào biểu tượng chuông thông báo trên thanh điều hướng để xem nhanh hoặc bấm vào để mở Trung tâm Thông báo (/account/notifications).",
  },
  {
    id: "ord-2",
    category: "Đơn hàng & Đổi trả",
    question: "Chính sách đổi trả và hủy đơn trên hệ thống như thế nào?",
    answer:
      "Đơn hàng ở trạng thái Chờ thanh toán hoặc Chờ xác nhận có thể hủy trực tiếp. Sau khi nhận hàng, sản phẩm lỗi kỹ thuật hoặc giao sai phân loại được hỗ trợ đổi trả trong vòng 7 ngày theo Chính sách bảo hành & Đổi trả (/help/return-policy).",
  },
  {
    id: "sel-1",
    category: "Kênh Người bán & Đồ án",
    question: "Kênh Người bán có đồng bộ trực tiếp với trang Người mua không?",
    answer:
      "Có. Khi Người mua đặt đơn thành công, đơn hàng xuất hiện ngay tại Kênh Người bán (/seller/orders). Khi Người bán xác nhận đơn, chuyển sang 'Đang giao' hoặc hủy đơn, trạng thái tại trang 'Đơn mua của tôi' và chuông thông báo của Người mua sẽ được cập nhật đồng bộ.",
  },
  {
    id: "sel-2",
    category: "Kênh Người bán & Đồ án",
    question: "Vibe Mart có phải là sàn thương mại điện tử thật không?",
    answer:
      "Không. Đây là sản phẩm đồ án của nhóm sinh viên phục vụ môn học Project và Kiểm thử phần mềm (Software Testing). Toàn bộ dữ liệu sản phẩm, tồn kho và thanh toán thẻ/QR đều phục vụ mục đích học tập, demo và kiểm thử, không phát sinh giao dịch tiền thật.",
  },
];

export default function SupportFaqPage() {
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>("Tất cả");
  const [searchQuery, setSearchQuery] = useState("");
  const [openIds, setOpenIds] = useState<string[]>(["fs-1", "pay-1"]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchCat = selectedCategory === "Tất cả" || item.category === selectedCategory;
      const matchQuery =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [selectedCategory, searchQuery]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="mx-auto w-full max-w-[960px] px-4 py-10 md:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-3">
        <Link
          href={ROUTES.HOME}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <MaterialSymbol name="arrow_back" size="[18px]" label="Quay lại" />
          Về trang chủ
        </Link>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MaterialSymbol name="help" size="[24px]" label="Trung tâm trợ giúp" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-on-surface md:text-3xl">
              Trung tâm trợ giúp &amp; Câu hỏi thường gặp (FAQ)
            </h1>
            <p className="text-sm text-on-surface-variant">
              Giải đáp nhanh về tài khoản, săn Flash Sale, thanh toán, đơn hàng và Kênh Người bán
            </p>
          </div>
        </div>
      </div>

      {/* Search box */}
      <div className="mb-5 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
        <div className="relative">
          <MaterialSymbol
            name="search"
            size="[20px]"
            label="Tìm kiếm"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Nhập từ khóa cần tìm (ví dụ: Flash Sale, ZaloPay, hoàn tiền, địa chỉ...)"
            className="w-full rounded-lg border border-outline-variant bg-surface py-2.5 pl-10 pr-4 text-sm text-on-surface outline-none transition-colors focus:border-primary"
          />
        </div>

        {/* Category pills */}
        <div className="mt-3 flex flex-wrap gap-2">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Accordion FAQ List */}
      <div className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center">
            <p className="text-sm font-medium text-on-surface">
              Không tìm thấy câu hỏi phù hợp với &ldquo;{searchQuery}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("Tất cả");
              }}
              className="mt-3 rounded-lg bg-primary/10 px-4 py-2 text-xs font-semibold text-primary hover:bg-primary/20 cursor-pointer"
            >
              Xem tất cả câu hỏi
            </button>
          </div>
        ) : (
          filteredFaqs.map((item) => {
            const isOpen = openIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-container-low/60 cursor-pointer"
                >
                  <div className="space-y-1">
                    <span className="inline-block rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                      {item.category}
                    </span>
                    <h2 className="text-sm font-semibold text-on-surface md:text-base">
                      {item.question}
                    </h2>
                  </div>
                  <MaterialSymbol
                    name={isOpen ? "expand_less" : "expand_more"}
                    size="[22px]"
                    label={isOpen ? "Thu gọn" : "Mở rộng"}
                    className="shrink-0 text-on-surface-variant"
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-outline-variant/60 bg-surface-container-low/30 px-5 py-4 text-sm leading-relaxed text-on-surface-variant">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Quick links & Contact */}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-bold text-on-surface">
            Tài liệu hướng dẫn &amp; Chính sách chi tiết
          </h3>
          <div className="flex flex-col gap-2 text-sm">
            <Link href="/help/shopping-guide" className="text-primary hover:underline">
              → Hướng dẫn đặt hàng &amp; Thanh toán
            </Link>
            <Link href="/help/shipping-policy" className="text-primary hover:underline">
              → Chính sách vận chuyển &amp; Giao nhận
            </Link>
            <Link href="/help/return-policy" className="text-primary hover:underline">
              → Chính sách bảo hành &amp; Đổi trả
            </Link>
            <Link href="/terms" className="text-primary hover:underline">
              → Điều khoản sử dụng &amp; Miễn trừ trách nhiệm
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-primary/20 bg-primary/5 p-5">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-on-surface">
            <MaterialSymbol name="support_agent" size="[20px]" label="Hỗ trợ" className="text-primary" />
            Vẫn cần hỗ trợ thêm?
          </h3>
          <p className="mb-3 text-sm text-on-surface-variant">
            Đội ngũ hỗ trợ đồ án Vibe Mart sẵn sàng tiếp nhận phản hồi kiểm thử và lỗi phát sinh.
          </p>
          <p className="text-sm font-semibold text-on-surface">
            Hotline: <span className="text-primary">1900 8888</span> · Email:{" "}
            <span className="text-primary">cskh@vibemart.vn</span>
          </p>
        </div>
      </div>
    </div>
  );
}
