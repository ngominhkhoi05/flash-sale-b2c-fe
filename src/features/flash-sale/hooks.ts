/**
 * Hooks cho Flash Sale feature.
 *
 * Hiện tại chỉ re-export useFlashSaleSlots từ homepage hooks (đã có sẵn).
 * Tương lai có thể thêm useFlashSaleItemById, useSetReminder, ...
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cancelReservation } from "./api";

export { useFlashSaleSlots } from "@/features/homepage/hooks";
export {
  pickActiveSlot,
  pickUpcomingSlot,
  computeSoldPercent,
  computeDiscountPercent,
  isSoldOut,
  isAlmostSoldOut,
  filterItemsByCategory,
} from "./selectors";

/**
 * useCancelReservation – huỷ giữ chỗ Flash Sale
 * (DELETE /flash-sales/reservations/{reservationId}; reservationId = orderCode).
 */
export function useCancelReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderCode: string) => cancelReservation(orderCode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}
