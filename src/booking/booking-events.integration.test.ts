import { describe, expect, it, vi } from "vitest";

import { BookingService } from "./booking-service.js";
import { BookingEventPublisher } from "./events/booking-event-publisher.js";
import { EmailBookingObserver } from "./events/email.observer.js";
import { CrmBookingObserver } from "./events/crm.observer.js";
import { AnalyticsBookingObserver } from "./events/analytics.observer.js";

describe("Booking + Observer Integration", () => {
  it("should publish booking confirmation to all observers", async () => {
    const publisher = new BookingEventPublisher();

    const emailObserver =
      new EmailBookingObserver();

    const crmObserver =
      new CrmBookingObserver();

    const analyticsObserver =
      new AnalyticsBookingObserver();

    const emailSpy = vi.spyOn(
      emailObserver,
      "update",
    );

    const crmSpy = vi.spyOn(
      crmObserver,
      "update",
    );

    const analyticsSpy = vi.spyOn(
      analyticsObserver,
      "update",
    );

    publisher.subscribe(emailObserver);
    publisher.subscribe(crmObserver);
    publisher.subscribe(analyticsObserver);

    const bookingService =
      new BookingService(publisher);

    bookingService.createBooking(
      "BOOK-100",
    );

    bookingService.prebook(
      "BOOK-100",
    );

    await bookingService.confirm(
      "BOOK-100",
      "USER-100",
    );

    const event = {
      bookingId: "BOOK-100",
      userId: "USER-100",
    };

    expect(emailSpy).toHaveBeenCalledWith(event);
    expect(crmSpy).toHaveBeenCalledWith(event);
    expect(analyticsSpy).toHaveBeenCalledWith(event);
  });
});