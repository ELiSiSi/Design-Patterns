export interface CancelBookingCommand {
  readonly bookingId: string;
  readonly reason?: string;
}