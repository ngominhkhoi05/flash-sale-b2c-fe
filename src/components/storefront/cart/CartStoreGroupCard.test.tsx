/**
 * CartStoreGroupCard — footer shop phản ánh các item ĐANG CHỌN (2026-12-17):
 * trước đây footer luôn hiện số cả shop trong khi summary tính theo lựa chọn.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { TestWrapper } from "@/__tests__/test-wrapper";
import type { BackendCartStoreGroup } from "@/features/cart";
import { CartStoreGroupCard } from "./CartStoreGroupCard";

function item(id: number, price: number) {
  return {
    id,
    productId: id * 10,
    variantId: id * 100,
    sku: `SKU-${id}`,
    storeId: 1,
    storeName: "TechZone",
    productName: `SP ${id}`,
    variantName: "Đen - L",
    imageUrl: null,
    price,
    stockQuantity: 50,
    quantity: 1,
    itemSubtotal: price,
  };
}

const GROUP: BackendCartStoreGroup = {
  storeId: 1,
  storeName: "TechZone",
  storeBadge: "",
  estimatedDeliveryLabel: "Giao vào 19 Th12 - 21 Th12",
  shippingMethodLabel: "Tiêu chuẩn",
  shippingFee: 0,
  items: [item(1, 199_000), item(2, 149_000)],
  storeSubtotal: 348_000,
};

function renderCard(props: Partial<React.ComponentProps<typeof CartStoreGroupCard>>) {
  return render(
    <TestWrapper>
      <CartStoreGroupCard
        group={GROUP}
        onUpdateQty={vi.fn()}
        onRemoveItem={vi.fn()}
        {...props}
      />
    </TestWrapper>,
  );
}

describe("CartStoreGroupCard footer theo lựa chọn", () => {
  it("không truyền selectedGroup -> số của cả shop (BE)", () => {
    renderCard({});
    expect(screen.getByTestId("cart-store-subtotal").textContent).toMatch(/348\.000/);
    expect(screen.getByTestId("cart-store-shipping").textContent).toMatch(/Miễn phí/);
  });

  it("chọn một phần -> tạm tính + phí ship của phần đã chọn", () => {
    renderCard({
      selectedIds: new Set([1]),
      onToggleItem: vi.fn(),
      selectedGroup: { ...GROUP, items: [GROUP.items[0]], storeSubtotal: 199_000, shippingFee: 30_000 },
    });
    expect(screen.getByTestId("cart-store-subtotal").textContent).toMatch(/199\.000/);
    expect(screen.getByTestId("cart-store-shipping").textContent).toMatch(/30\.000/);
  });

  it("không chọn item nào của shop -> tạm tính 0₫, ẩn phí ship", () => {
    renderCard({ selectedIds: new Set(), onToggleItem: vi.fn(), selectedGroup: null });
    expect(screen.getByTestId("cart-store-subtotal").textContent).toBe("0₫");
    expect(screen.queryByTestId("cart-store-shipping")).not.toBeInTheDocument();
  });
});
