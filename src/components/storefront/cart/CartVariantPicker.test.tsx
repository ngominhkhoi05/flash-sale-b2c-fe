/**
 * CartVariantPicker — chọn lại phân loại cho 1 dòng giỏ hàng (2026-12-17).
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TestWrapper } from "@/__tests__/test-wrapper";
import type { BackendCartItem } from "@/features/cart";
import { CartVariantPicker } from "./CartVariantPicker";

const mockUseProductDetailById = vi.fn();
vi.mock("@/features/products", () => ({
  useProductDetailById: (id: number | null) => mockUseProductDetailById(id),
}));

function variant(id: number, variantName: string, stockQuantity: number, status = "ACTIVE") {
  return {
    id,
    productId: 11,
    sku: `SKU-${id}`,
    variantName,
    attributes: {},
    originalPrice: 149_000 + (id === 52 ? 10_000 : 0),
    stockQuantity,
    imageUrl: null,
    status,
    isDisabled: false,
    version: 1,
    createdAt: "",
  };
}

const ITEM: BackendCartItem = {
  id: 7,
  productId: 11,
  variantId: 50,
  sku: "SKU-50",
  storeId: 1,
  storeName: "TechZone",
  productName: "Áo thun nam",
  variantName: "Trắng, XL",
  imageUrl: null,
  price: 149_000,
  stockQuantity: 10,
  quantity: 2,
  itemSubtotal: 298_000,
};

function renderPicker(item: BackendCartItem = ITEM) {
  const onConfirm = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <TestWrapper>
      <CartVariantPicker open item={item} onOpenChange={onOpenChange} onConfirm={onConfirm} />
    </TestWrapper>,
  );
  return { onConfirm, onOpenChange };
}

beforeEach(() => {
  mockUseProductDetailById.mockReset();
  mockUseProductDetailById.mockReturnValue({
    data: {
      id: 11,
      variants: [
        variant(50, "Trắng, XL", 10),
        variant(51, "Vàng, S", 3),
        variant(52, "Vàng, M", 10),
        variant(53, "Đỏ, L", 0),
        variant(54, "Xanh, L", 5, "INACTIVE"),
      ],
    },
    isLoading: false,
    isError: false,
  });
});

describe("CartVariantPicker", () => {
  it("tải chi tiết sản phẩm theo productId của dòng giỏ", () => {
    renderPicker();
    expect(mockUseProductDetailById).toHaveBeenCalledWith(11);
  });

  it("đánh dấu variant hiện tại; variant hết hàng/ngừng bán bị khoá", () => {
    renderPicker();
    expect(screen.getByRole("radio", { name: /Trắng, XL/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /Đỏ, L/ })).toBeDisabled();
    expect(screen.getByRole("radio", { name: /Xanh, L/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Xác nhận" })).toBeDisabled();
  });

  it("chọn variant khác -> hiện giá + tồn kho, xác nhận gửi (variantId, quantity)", async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderPicker();
    await user.click(screen.getByRole("radio", { name: /Vàng, M/ }));
    expect(screen.getByTestId("variant-picker-price").textContent).toMatch(/159\.000/);
    expect(screen.getByText("Còn 10 sản phẩm")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Xác nhận" }));
    expect(onConfirm).toHaveBeenCalledWith(52, 2);
  });

  it("số lượng hiện tại vượt tồn kho variant mới -> kẹp + báo trước", async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderPicker({ ...ITEM, quantity: 5 });
    await user.click(screen.getByRole("radio", { name: /Vàng, S/ }));
    expect(screen.getByText("Số lượng sẽ điều chỉnh còn 3 theo tồn kho")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Xác nhận" }));
    expect(onConfirm).toHaveBeenCalledWith(51, 3);
  });

  it("lỗi tải sản phẩm -> thông báo lỗi", () => {
    mockUseProductDetailById.mockReturnValue({ data: undefined, isLoading: false, isError: true });
    renderPicker();
    expect(screen.getByText("Không tải được danh sách phân loại")).toBeInTheDocument();
  });
});
