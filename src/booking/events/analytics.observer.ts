import type {
  BookingConfirmedEvent,
  BookingObserver,
} from "./booking-observer.js";

export class AnalyticsBookingObserver
  implements BookingObserver
{
  async update(
    event: BookingConfirmedEvent,
  ): Promise<void> {
    console.log(
      `[Analytics] Booking confirmed: ${event.bookingId} for user ${event.userId}`,
    );
  }
}