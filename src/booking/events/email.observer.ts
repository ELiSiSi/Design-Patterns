import type {
  BookingConfirmedEvent,
  BookingObserver,
} from "./booking-observer.js";

export class EmailBookingObserver
  implements BookingObserver
{
  async update(
    event: BookingConfirmedEvent,
  ): Promise<void> {
    console.log(
      `[Email] Booking confirmed: ${event.bookingId} for user ${event.userId}`,
    );
  }
}