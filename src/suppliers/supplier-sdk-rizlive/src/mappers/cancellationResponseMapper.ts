import type {
  CancellationResponse,
} from '@rehletna/contracts';

export function mapCancellationResponseFromRizlive(
  input: any,
): CancellationResponse {
  return {
    bookingId:
      String(input.BookingId ?? ''),

    bookingCode:
      String(input.BookingCode ?? ''),

    status:
      String(input.Status ?? '').toLowerCase() ===
      'true',

    cancellationCharges:
      input.CancellationCharges !== undefined
        ? Number(input.CancellationCharges)
        : undefined,

    currency:
      input.Currency,

    error:
      input.Error,

    raw:
      input.raw,
  };
}