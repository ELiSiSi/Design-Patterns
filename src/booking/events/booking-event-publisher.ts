import type {
  BookingConfirmedEvent,
  BookingObserver,
} from "./booking-observer.js";

export class BookingEventPublisher {
  private readonly observers: BookingObserver[] = [];

  subscribe(observer: BookingObserver): void {
    this.observers.push(observer);
  }

  unsubscribe(observer: BookingObserver): void {
    const index = this.observers.indexOf(observer);

    if (index !== -1) {
      this.observers.splice(index, 1);
    }
  }

  async publish(
    event: BookingConfirmedEvent,
  ): Promise<void> {
    await Promise.all(
      this.observers.map((observer) =>
        observer.update(event),
      ),
    );
  }
}