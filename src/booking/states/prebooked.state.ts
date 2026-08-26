import type { BookingState } from "./booking-state.js";
import type { Booking } from "../booking.js";
import { ConfirmedState } from "./confirmed.state.js";

export class PrebookedState implements BookingState {
  readonly name = "prebooked";

  prebook(_booking: Booking): void {
    throw new Error(
      "Booking is already prebooked",
    );
  }

  confirm(booking: Booking): void {
    booking.setState(new ConfirmedState());
  }

  cancel(_booking: Booking): void {
    console.log("Prebooked booking cancelled");
  }
}