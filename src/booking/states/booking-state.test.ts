import { describe, expect, it } from "vitest";

import { Booking } from "../booking.js";
import { PendingState } from "./pending.state.js";

describe("Booking State Pattern", () => {
  it("should move from pending to prebooked", () => {
    const booking = new Booking(
      new PendingState(),
    );

    expect(booking.getStateName()).toBe("pending");

    booking.prebook();

    expect(booking.getStateName()).toBe(
      "prebooked",
    );
  });

  it("should move from prebooked to confirmed", () => {
    const booking = new Booking(
      new PendingState(),
    );

    booking.prebook();
    booking.confirm();

    expect(booking.getStateName()).toBe(
      "confirmed",
    );
  });

  it("should move from confirmed to cancelled", () => {
    const booking = new Booking(
      new PendingState(),
    );

    booking.prebook();
    booking.confirm();
    booking.cancel();

    expect(booking.getStateName()).toBe(
      "cancelled",
    );
  });

  it("should not allow confirming a pending booking", () => {
    const booking = new Booking(
      new PendingState(),
    );

    expect(() => booking.confirm()).toThrow(
      "Cannot confirm a pending booking before prebook",
    );
  });

  it("should not allow cancelling an already cancelled booking", () => {
    const booking = new Booking(
      new PendingState(),
    );

    booking.prebook();
    booking.confirm();
    booking.cancel();

    expect(() => booking.cancel()).toThrow(
      "Booking is already cancelled",
    );
  });
});