/**
 * /checkout page (Server Component) — parse `?items=` từ /cart thành
 * `selectedItemIds` cho CheckoutPageContent (2026-12-17).
 */
import { describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";

vi.mock("@/components/storefront/checkout/CheckoutPageContent", () => ({
  CheckoutPageContent: () => null,
}));

import CheckoutPage from "./page";

type Props = { selectedItemIds: number[] | null };

describe("CheckoutPage", () => {
  it("?items=11,12 -> selectedItemIds [11, 12]", async () => {
    const el = (await CheckoutPage({
      searchParams: Promise.resolve({ items: "11,12" }),
    })) as ReactElement<Props>;
    expect(el.props.selectedItemIds).toEqual([11, 12]);
  });

  it("không có ?items -> null (thanh toán cả giỏ)", async () => {
    const el = (await CheckoutPage({
      searchParams: Promise.resolve({}),
    })) as ReactElement<Props>;
    expect(el.props.selectedItemIds).toBeNull();
  });
});
