export interface BookingCancellationService {
  cancel(
    bookingId: string,
    reason?: string,
  ): Promise<void>;
}
