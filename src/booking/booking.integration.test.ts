import { describe, expect, it } from "vitest";

import { BookingService } from "./booking-service.js";
import {
  CancelBookingHandler,
} from "./commands/cancel-booking.handler.js";

import { BookingEventPublisher } from "./events/booking-event-publisher.js";

describe("Booking Command + State Integration", () => {
  it("should cancel a confirmed booking through a command", async () => {
    const eventPublisher =
      new BookingEventPublisher();

    const bookingService =
      new BookingService(eventPublisher);

    bookingService.createBooking("BOOK-123");

    bookingService.prebook("BOOK-123");

    await bookingService.confirm(
      "BOOK-123",
      "USER-456",
    );

    const handler =
      new CancelBookingHandler(
        bookingService,
      );

    await handler.execute({
      bookingId: "BOOK-123",
      reason: "Customer request",
    });

    const booking =
      bookingService.getBooking("BOOK-123");

    expect(booking.getStateName()).toBe(
      "cancelled",
    );
  });

  it("should reject cancelling a missing booking", async () => {
    const eventPublisher =
      new BookingEventPublisher();

    const bookingService =
      new BookingService(eventPublisher);

    const handler =
      new CancelBookingHandler(
        bookingService,
      );

    await expect(
      handler.execute({
        bookingId: "UNKNOWN",
        reason: "Customer request",
      }),
    ).rejects.toThrow(
      "Booking not found: UNKNOWN",
    );
  });
});