import type {
  BookingConfirmedEvent,
  BookingObserver,
} from "./booking-observer.js";

export class CrmBookingObserver
  implements BookingObserver
{
  async update(
    event: BookingConfirmedEvent,
  ): Promise<void> {
    console.log(
      `[CRM] Booking confirmed: ${event.bookingId} for user ${event.userId}`,
    );
  }
}