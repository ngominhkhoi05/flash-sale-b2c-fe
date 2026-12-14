import { ConfirmOrderContent } from "@/components/storefront/checkout/ConfirmOrderContent";

export const metadata = {
  title: "Xác nhận đơn hàng – Vibe Mart",
  description: "Kiểm tra thông tin đơn hàng trước khi tiến hành thanh toán.",
};

export default async function CheckoutConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ orderCode?: string }>;
}) {
  const params = await searchParams;
  return <ConfirmOrderContent orderCode={params.orderCode} />;
}
