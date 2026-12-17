/**
 * Cart hooks – TanStack Query wrappers (rule api-data).
 * Query keys: ["cart", ...] (sub-key per concern).
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  type AddToCartRequest,
  type BackendCartResponse,
} from "./api";
import { useAuth } from "@/hooks/useAuth";

/** Key cho list cart items – refetch khi invalidate ["cart"]. */
export const cartKeys = {
  all: ["cart"] as const,
  items: () => [...cartKeys.all, "items"] as const,
  summary: () => [...cartKeys.all, "summary"] as const,
};

/**
 * useCart – lấy toàn bộ giỏ hàng.
 * Trả về BackendCartResponse với storeGroups.
 *
 * Guest guard: cart là protected endpoint (BE trả 401 nếu không có token).
 * Khi user chưa login, hook KHÔNG gọi API và trả về `data: undefined` để UI
 * render empty state thay vì hiển thị cart rỗng. Header vẫn có thể render
 * badge số 0 nhờ useCartCount (cũng guard guest).
 *
 * Param `enabled` cho phép caller tắt query thêm (vd: khi cần suspend).
 */
export function useCart(enabled = true) {
  const { isAuthenticated } = useAuth();
  return useQuery<BackendCartResponse>({
    queryKey: cartKeys.items(),
    queryFn: () => getCart(),
    enabled: enabled && isAuthenticated,
    staleTime: 30_000,
  });
}

/**
 * useAddToCart – mutation thêm sản phẩm vào giỏ.
 * Backend trả về BackendCartResponse (full cart sau khi thêm).
 */
export function useAddToCart(options?: {
  onSuccess?: (data: BackendCartResponse) => void;
  onError?: (error: unknown, variables: AddToCartRequest) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: AddToCartRequest) => addToCart(request),
    onSuccess: (data) => {
      // Invalidate cart queries để refresh
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
      options?.onSuccess?.(data);
    },
    onError: (error, variables) => {
      console.error("[cart.useAddToCart]", { error, variables });
      options?.onError?.(error, variables);
    },
  });
}

/**
 * useUpdateCartItem – mutation cập nhật số lượng.
 * Backend trả về BackendCartResponse (full cart sau khi cập nhật).
 */
export function useUpdateCartItem(options?: {
  onSuccess?: (data: BackendCartResponse) => void;
  onError?: (
    error: unknown,
    variables: { itemId: number; quantity: number }
  ) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) =>
      updateCartItem(itemId, { quantity }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
      options?.onSuccess?.(data);
    },
    onError: (error, variables) => {
      console.error("[cart.useUpdateCartItem]", { error, variables });
      options?.onError?.(error, variables);
    },
  });
}

/**
 * useRemoveCartItem – mutation xóa 1 sản phẩm khỏi giỏ.
 * Backend trả về ApiResponse<Void> → invalidate ["cart"] để refetch.
 */
export function useRemoveCartItem(options?: {
  onSuccess?: () => void;
  onError?: (error: unknown, variables: { itemId: number }) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId }: { itemId: number }) => removeCartItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
      options?.onSuccess?.();
    },
    onError: (error, variables) => {
      console.error("[cart.useRemoveCartItem]", { error, variables });
      options?.onError?.(error, variables);
    },
  });
}

/**
 * useChangeCartItemVariant – đổi phân loại (variant) của 1 dòng giỏ hàng.
 *
 * BE chưa có API đổi variant (PUT /cart/items/{id} chỉ nhận quantity) nên FE:
 *   1. POST /cart/items {variantId mới, quantity}  — lỗi (hết hàng…) → dừng,
 *      giỏ giữ nguyên.
 *   2. DELETE /cart/items/{itemId cũ}.
 * Nếu variant mới đã có trong giỏ, BE cộng dồn số lượng (hành vi addToCart).
 * Không atomic: bước 2 lỗi → giỏ tạm có cả 2 dòng (refetch sẽ hiển thị đúng).
 */
export function useChangeCartItemVariant(options?: {
  onSuccess?: () => void;
  onError?: (
    error: unknown,
    variables: { itemId: number; variantId: number; quantity: number },
  ) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      itemId,
      variantId,
      quantity,
    }: {
      itemId: number;
      variantId: number;
      quantity: number;
    }) => {
      await addToCart({ variantId, quantity });
      await removeCartItem(itemId);
    },
    onSuccess: () => {
      options?.onSuccess?.();
    },
    onError: (error, variables) => {
      console.error("[cart.useChangeCartItemVariant]", { error, variables });
      options?.onError?.(error, variables);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}

/**
 * useClearCart – mutation xóa toàn bộ giỏ hàng.
 * Backend trả về 204 No Content.
 */
export function useClearCart(options?: {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => clearCart(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
      options?.onSuccess?.();
    },
    onError: (error) => {
      console.error("[cart.useClearCart]", { error });
      options?.onError?.(error);
    },
  });
}

/**
 * useCartCount – số lượng item (badge trên header).
 * Select từ useCart để tránh gọi 2 query song song.
 * Dùng `select` để trả về `number` thay vì `BackendCartResponse | undefined` –
 * TanStack Query vẫn gọi queryFn 1 lần nhưng `data` luôn là number.
 *
 * Guest guard: khi user chưa login, hook trả về 0 và KHÔNG gọi API
 * (cart là protected endpoint → BE trả 401). Tránh spam error console.
 * `select` được apply với placeholderData để `data: 0` khi query bị disabled.
 */
/**
 * useCartCount – số lượng item (badge trên header).
 * Select từ useCart để tránh gọi 2 query song song.
 * Dùng `select` để trả về `number` thay vì `BackendCartResponse | undefined` –
 * TanStack Query vẫn gọi queryFn 1 lần nhưng `data` luôn là number.
 *
 * Guest guard: cart là protected endpoint (BE trả 401 nếu không có token).
 * Khi user chưa login, hook KHÔNG gọi API → `data: 0`. Khi user login,
 * hook fetch cart và trả về `data: totalItems`.
 *
 * Pattern: gọi useAuth() và useQuery() UNCONDITIONALLY (React rules of
 * hooks), rồi dùng `enabled` để skip query khi guest. Dùng `select` để
 * transform data từ BackendCartResponse → number; nếu query disabled
 * (guest), `data` mặc định undefined → trả về 0 trong custom wrapper.
 *
 * Lý do không dùng initialData 0: khi `enabled: false`, TanStack Query
 * KHÔNG apply initialData (chỉ apply khi query enabled nhưng chưa có data).
 */
export function useCartCount(enabled = true) {
  const { isAuthenticated } = useAuth();
  const query = useQuery<BackendCartResponse, Error, number>({
    queryKey: cartKeys.items(),
    queryFn: () => getCart(),
    enabled: enabled && isAuthenticated,
    staleTime: 30_000,
    select: (cart) => cart.totalItems,
  });
  // Khi query bị disabled (guest), `data` = undefined → trả 0 để UI
  // không bị 'data is undefined' khi render badge.
  if (!isAuthenticated) {
    return {
      ...query,
      data: 0,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
    };
  }
  return query;
}
