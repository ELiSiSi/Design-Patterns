import type { BookingState } from "./states/booking-state.js";

export class Booking {
  constructor(
    private state: BookingState,
  ) {}

  setState(state: BookingState): void {
    this.state = state;
  }

  getStateName(): string {
    return this.state.name;
  }

  confirm(): void {
    this.state.confirm(this);
  }

  prebook(): void {
    this.state.prebook(this);
  }

  cancel(): void {
    this.state.cancel(this);
  }
}