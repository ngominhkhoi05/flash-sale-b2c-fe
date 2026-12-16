/**
 * Smoke + state test cho FlashSaleReminderButton.
 */

import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FlashSaleReminderButton } from "./FlashSaleReminderButton";

describe("FlashSaleReminderButton", () => {
  it("renders disabled 'Nhắc tôi' button with opacity-50", () => {
    render(<FlashSaleReminderButton />);
    const btn = screen.getByRole("button", { name: /nhắc tôi/i });
    expect(btn).toBeDisabled();
    expect(btn.className).toContain("opacity-50");
  });

  it("does not toggle to 'Đã đặt nhắc hẹn' on click when disabled", async () => {
    const user = userEvent.setup();
    render(<FlashSaleReminderButton />);
    const btn = screen.getByRole("button", { name: /nhắc tôi/i });
    await user.click(btn);
    expect(screen.queryByText(/đã đặt nhắc hẹn/i)).not.toBeInTheDocument();
  });
});
