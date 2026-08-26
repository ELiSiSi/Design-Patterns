import { describe, expect, it, vi } from "vitest";

import { CancelBookingHandler } from "./cancel-booking.handler.js";

import type { BookingCancellationService } from "../../shared/contracts/booking-cancellation.js";

import type { CancelBookingCommand } from "./cancel-booking.command.js";
describe("CancelBookingCommand", () => {
  it("should execute the cancellation command", async () => {
    const service: BookingCancellationService = {
      cancel: vi.fn().mockResolvedValue(undefined),
    };

    const handler = new CancelBookingHandler(service);

    const command: CancelBookingCommand = {
      bookingId: "BOOK-123",
      reason: "Customer request",
    };

    await handler.execute(command);

    expect(service.cancel).toHaveBeenCalledWith(
      "BOOK-123",
      "Customer request",
    );
  });
});