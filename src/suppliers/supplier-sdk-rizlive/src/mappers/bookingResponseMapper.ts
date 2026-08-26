// packages/supplier-sdk-rizlive/src/mappers/bookingResponseMapper.ts

import type { BookingResponse } from '@rehletna/contracts';

import type { BookHotelResponse } from '../types.js';

export function mapBookingResponseFromRizLive(
  input: BookHotelResponse,
  partnerOrderId: string,
  idempotencyKey: string,
): BookingResponse {
  const details = input.BookingDetails;

  return {
    supplierCode: 'rizlive',
    partnerOrderId,
    idempotencyKey,

    status: mapBookingStatus(details.BookingStatus),

    supplierBookingId: details.BookingId,
    confirmationNumber: details.BookingCode,

    price: {
      amount: details.BookingPrice,
      currency: details.BookingCurrency,
    },

    supplierData: {
      bookingId: details.BookingId,
      bookingCode: details.BookingCode,
      bookingStatus: details.BookingStatus,
      bookingPrice: details.BookingPrice,
      bookingCurrency: details.BookingCurrency,
    },
  };
}

function mapBookingStatus(status: string): BookingResponse['status'] {
  switch (status.trim().toLowerCase()) {
    case 'confirmed':
      return 'confirmed';

    case 'pending':
      return 'pending';

    case 'requires_action':
      return 'requires_action';

    case 'failed':
    case 'rejected':
    case 'cancelled':
    case 'canceled':
      return 'failed';

    default:
      return 'pending';
  }
}
