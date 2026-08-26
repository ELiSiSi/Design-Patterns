import type { BookingState } from "./booking-state.js";
import type { Booking } from "../booking.js";
import { CancelledState } from "./cancelled.state.js";

export class ConfirmedState implements BookingState {
  readonly name = "confirmed";

  prebook(_booking: Booking): void {
    throw new Error(
      "Cannot prebook an already confirmed booking",
    );
  }

  confirm(_booking: Booking): void {
    throw new Error(
      "Booking is already confirmed",
    );
  }

  cancel(booking: Booking): void {
    booking.setState(new CancelledState());

    console.log("Confirmed booking cancelled");
  }
}