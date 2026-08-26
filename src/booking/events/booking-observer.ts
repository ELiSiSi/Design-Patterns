export interface BookingConfirmedEvent {
  readonly bookingId: string;
  readonly userId: string;
}

export interface BookingObserver {
  update(event: BookingConfirmedEvent): Promise<void>;
}