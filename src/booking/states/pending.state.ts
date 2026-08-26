import type { BookingState } from "./booking-state.js";
import type { Booking } from "../booking.js";
import { PrebookedState } from "./prebooked.state.js";

export class PendingState implements BookingState {
  readonly name = "pending";

  prebook(booking: Booking): void {
    booking.setState(new PrebookedState());
  }

  confirm(_booking: Booking): void {
    throw new Error(
      "Cannot confirm a pending booking before prebook",
    );
  }

  cancel(_booking: Booking): void {
    console.log("Pending booking cancelled");
  }
}