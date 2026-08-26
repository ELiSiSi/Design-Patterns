import type { CancelBookingCommand } from "./cancel-booking.command.js";
import type { BookingCancellationService } from "../../shared/contracts/booking-cancellation.js";

export class CancelBookingHandler {
  constructor(
    private readonly service: BookingCancellationService,
  ) {}

  async execute(
    command: CancelBookingCommand,
  ): Promise<void> {
    await this.service.cancel(
      command.bookingId,
      command.reason,
    );
  }
}