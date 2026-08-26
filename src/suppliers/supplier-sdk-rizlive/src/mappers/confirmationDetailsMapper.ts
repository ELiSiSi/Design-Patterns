import type {
  ConfirmationDetailsResponse,
} from '@rehletna/contracts';

export interface RizliveConfirmationRequestPayload {
  Authentication: {
    AgentCode: string;
    UserName: string;
  };

  Confirmation: {
    BookingId: string;
    BookingCode: string;
  };
}

export function mapConfirmationDetailsRequestToRizlive(
  input: {
    bookingId: string;
    bookingCode: string;
  },
  supplierData: {
    agentCode: string;
    userName: string;
  },
): RizliveConfirmationRequestPayload {
  if (!input.bookingId) {
    throw new Error(
      'RizLive bookingId is required.',
    );
  }

  if (!input.bookingCode) {
    throw new Error(
      'RizLive bookingCode is required.',
    );
  }

  return {
    Authentication: {
      AgentCode: supplierData.agentCode,
      UserName: supplierData.userName,
    },

    Confirmation: {
      BookingId: input.bookingId,
      BookingCode: input.bookingCode,
    },
  };
}

export function mapConfirmationDetailsResponseFromRizlive(
  input: any,
  partnerOrderId: string,
): ConfirmationDetailsResponse {
  const confirmation =
    input.confirmationDetails ?? {};

  return {
    supplierCode: 'RIZLIVE',

    partnerOrderId,

    confirmationStatus:
      typeof confirmation.ConfirmationStatus ===
      'string'
        ? confirmation.ConfirmationStatus
        : undefined,

    hotelConfirmationNumber:
      typeof confirmation.HotelConfirmationNo ===
      'string'
        ? confirmation.HotelConfirmationNo
        : undefined,

    confirmationNote:
      typeof confirmation.ConfirmationNote ===
      'string'
        ? confirmation.ConfirmationNote
        : undefined,

    hotelTelephoneNo:
      typeof confirmation.HotelTelephoneNo ===
      'string'
        ? confirmation.HotelTelephoneNo
        : undefined,

    hotelStaffName:
      typeof confirmation.HotelStaffName ===
      'string'
        ? confirmation.HotelStaffName
        : undefined,

    supplierData: {
      raw: input.raw,
    },
  };
}