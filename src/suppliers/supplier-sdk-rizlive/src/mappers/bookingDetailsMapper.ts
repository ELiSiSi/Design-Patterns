import type {
  BookingDetailsResponse,
  GetBookingDetailsRequest,
} from '@rehletna/contracts';

export interface RizliveGetBookingRequestPayload {
  Authentication: {
    AgentCode: string;
    UserName: string;
  };

  BookingId: string;
  BookingCode: string;
}

export function mapBookingDetailsRequestToRizlive(
  input: GetBookingDetailsRequest,
  supplierData: {
    agentCode: string;
    userName: string;
  },
): RizliveGetBookingRequestPayload {
  if (!input.bookingId) {
    throw new Error(
      'RizLive bookingId is required',
    );
  }

  if (!input.bookingCode) {
    throw new Error(
      'RizLive bookingCode is required',
    );
  }

  return {
    Authentication: {
      AgentCode: supplierData.agentCode,
      UserName: supplierData.userName,
    },

    BookingId: input.bookingId,
    BookingCode: input.bookingCode,
  };
}

export function mapBookingDetailsResponseFromRizlive(
  input: any,
  partnerOrderId: string,
): BookingDetailsResponse {
  const booking = input.booking ?? {};

  const bookingId =
    typeof booking.BookingId === 'string'
      ? booking.BookingId
      : undefined;

  const bookingCode =
    typeof booking.BookingCode === 'string'
      ? booking.BookingCode
      : undefined;

  const bookingStatusRaw =
    typeof booking.BookingStatus === 'string'
      ? booking.BookingStatus.toLowerCase()
      : '';

  const status =
    bookingStatusRaw.includes('confirm')
      ? 'confirmed'
      : bookingStatusRaw.includes('cancel')
        ? 'failed'
        : 'pending';

  const totalRate =
    booking.RateInfo?.TotalRate !== undefined
      ? Number(booking.RateInfo.TotalRate)
      : undefined;

  const currency =
    typeof booking.RateInfo?.CurrencyCode === 'string'
      ? booking.RateInfo.CurrencyCode
      : undefined;

  return {
    supplierCode: 'RIZLIVE',

    partnerOrderId,

    ...(bookingId
      ? {
          supplierBookingId: bookingId,
        }
      : {}),

    ...(typeof booking.BookingConfirmationNo ===
    'string'
      ? {
          confirmationNumber:
            booking.BookingConfirmationNo,
        }
      : {}),

    status,

    ...(bookingCode
      ? {
          bookingCode,
        }
      : {}),

    ...(totalRate !== undefined && currency
      ? {
          price: {
            amount: String(totalRate),
            currency,
          },
        }
      : {}),

    supplierData: {
      bookingId,
      bookingCode,
      bookingStatus:
        booking.BookingStatus,
      checkIn:
        booking.CheckIn,
      checkOut:
        booking.CheckOut,
      bookingDate:
        booking.Bookingdate,
      hotel:
        booking.HotelInfo,
      rooms:
        booking.RoomInfo,
      raw:
        input.raw,
    },
  };
}