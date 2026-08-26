import type { BookingState } from "./booking-state.js";
import type { Booking } from "../booking.js";

export class CancelledState implements BookingState {
  readonly name = "cancelled";

  prebook(_booking: Booking): void {
    throw new Error(
      "Cannot prebook a cancelled booking",
    );
  }

  confirm(_booking: Booking): void {
    throw new Error(
      "Cannot confirm a cancelled booking",
    );
  }

  cancel(_booking: Booking): void {
    throw new Error(
      "Booking is already cancelled",
    );
  }
}