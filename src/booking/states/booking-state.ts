import type { Booking } from "../booking.js";

export interface BookingState {
  readonly name: string;

  prebook(booking: Booking): void;

  confirm(booking: Booking): void;

  cancel(booking: Booking): void;
}