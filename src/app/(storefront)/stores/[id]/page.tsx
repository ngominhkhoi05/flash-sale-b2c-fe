import { StorefrontShopView } from "@/components/storefront/store/StorefrontShopView";

export const metadata = {
  title: "Gian hàng chính hãng – Vibe Mart",
  description: "Xem thông tin gian hàng, voucher và toàn bộ sản phẩm của shop trên Vibe Mart.",
};

export default async function StorePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const storeId = Number(id);
  return <StorefrontShopView storeId={storeId} />;
}
