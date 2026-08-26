import type { BookingCancellationService } from "../shared/contracts/booking-cancellation.js";

import { Booking } from "./booking.js";
import { PendingState } from "./states/pending.state.js";
import { BookingEventPublisher } from "./events/booking-event-publisher.js";
import type { BookingConfirmedEvent } from "./events/booking-observer.js";

export class BookingService
  implements BookingCancellationService
{
  private readonly bookings = new Map<
    string,
    Booking
  >();

  constructor(
    private readonly eventPublisher: BookingEventPublisher,
  ) {}

  createBooking(
    bookingId: string,
  ): Booking {
    const booking = new Booking(
      new PendingState(),
    );

    this.bookings.set(
      bookingId,
      booking,
    );

    return booking;
  }

  getBooking(
    bookingId: string,
  ): Booking {
    const booking =
      this.bookings.get(bookingId);

    if (!booking) {
      throw new Error(
        `Booking not found: ${bookingId}`,
      );
    }

    return booking;
  }

  prebook(
    bookingId: string,
  ): void {
    const booking =
      this.getBooking(bookingId);

    booking.prebook();
  }

  async confirm(
    bookingId: string,
    userId: string,
  ): Promise<void> {
    const booking =
      this.getBooking(bookingId);

    booking.confirm();

    const event: BookingConfirmedEvent = {
      bookingId,
      userId,
    };

    await this.eventPublisher.publish(event);
  }

  async cancel(
    bookingId: string,
    reason?: string,
  ): Promise<void> {
    const booking =
      this.getBooking(bookingId);

    console.log(
      `[Booking] cancelling ${bookingId}: ${
        reason ?? "no reason provided"
      }`,
    );

    booking.cancel();
  }
}