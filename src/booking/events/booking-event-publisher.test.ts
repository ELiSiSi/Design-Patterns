import { describe, expect, it, vi } from "vitest";

import { BookingEventPublisher } from "./booking-event-publisher.js";

import type {
  BookingConfirmedEvent,
  BookingObserver,
} from "./booking-observer.js";

describe("BookingEventPublisher", () => {
  it("should notify all observers when a booking is confirmed", async () => {
    const publisher = new BookingEventPublisher();

    const emailObserver: BookingObserver = {
      update: vi.fn().mockResolvedValue(undefined),
    };

    const crmObserver: BookingObserver = {
      update: vi.fn().mockResolvedValue(undefined),
    };

    const analyticsObserver: BookingObserver = {
      update: vi.fn().mockResolvedValue(undefined),
    };

    publisher.subscribe(emailObserver);
    publisher.subscribe(crmObserver);
    publisher.subscribe(analyticsObserver);

    const event: BookingConfirmedEvent = {
      bookingId: "BOOK-123",
      userId: "USER-456",
    };

    await publisher.publish(event);

    expect(emailObserver.update).toHaveBeenCalledWith(event);
    expect(crmObserver.update).toHaveBeenCalledWith(event);
    expect(analyticsObserver.update).toHaveBeenCalledWith(event);
  });

  it("should stop notifying an unsubscribed observer", async () => {
    const publisher = new BookingEventPublisher();

    const emailObserver: BookingObserver = {
      update: vi.fn().mockResolvedValue(undefined),
    };

    const crmObserver: BookingObserver = {
      update: vi.fn().mockResolvedValue(undefined),
    };

    publisher.subscribe(emailObserver);
    publisher.subscribe(crmObserver);

    publisher.unsubscribe(emailObserver);

    const event: BookingConfirmedEvent = {
      bookingId: "BOOK-789",
      userId: "USER-999",
    };

    await publisher.publish(event);

    expect(emailObserver.update).not.toHaveBeenCalled();
    expect(crmObserver.update).toHaveBeenCalledWith(event);
  });
});