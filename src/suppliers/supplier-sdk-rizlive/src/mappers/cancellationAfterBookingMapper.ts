import type {
  CancellationPolicyAfterBookingRequest,
  CancellationPolicyAfterBookingResponse,
} from '@rehletna/contracts';

export interface RizliveCancellationAfterBookingData {
  agentCode: string;
  userName: string;
  bookingId: string;
  bookingCode: string;
}

export interface RizliveCancellationAfterBookingRequestPayload {
  Authentication: {
    AgentCode: string;
    UserName: string;
  };

  BookingId: string;
  BookingCode: string;
}

export function mapCancellationPolicyAfterBookingRequestToRizlive(
  _input: CancellationPolicyAfterBookingRequest,
  supplierData: RizliveCancellationAfterBookingData,
): RizliveCancellationAfterBookingRequestPayload {
  if (!supplierData.bookingId) {
    throw new Error(
      'RizLive bookingId is required.',
    );
  }

  if (!supplierData.bookingCode) {
    throw new Error(
      'RizLive bookingCode is required.',
    );
  }

  return {
    Authentication: {
      AgentCode:
        supplierData.agentCode,
      UserName:
        supplierData.userName,
    },

    BookingId:
      supplierData.bookingId,

    BookingCode:
      supplierData.bookingCode,
  };
}

export function mapCancellationPolicyAfterBookingResponseFromRizlive(
  input: {
    error?: string;
    cancellationInformations?: Array<{
      StartDate?: string;
      EndDate?: string;
      ChargeType?: string;
      ChargeAmount?: number;
      Currency?: string;
    }>;
  },
  partnerOrderId: string,
): CancellationPolicyAfterBookingResponse {
  if (input.error) {
    throw new Error(
      `RizLive cancellation policy after booking error: ${input.error}`,
    );
  }

  const informations =
    input.cancellationInformations ?? [];

  const freeInformation =
    informations.find(
      (item) =>
        Number(item.ChargeAmount ?? 0) === 0,
    );

  const penalties =
    informations
      .filter(
        (item) =>
          Number(item.ChargeAmount ?? 0) > 0,
      )
      .map((item) => ({
        from: item.StartDate ?? '',
        amountMinor: Math.round(
          Number(item.ChargeAmount ?? 0) * 100,
        ),
        currency:
          item.Currency ?? 'SAR',
      }));

  return {
    supplierCode: 'RIZLIVE',
    partnerOrderId,

    cancellation: {
      refundable:
        Boolean(freeInformation),

      ...(freeInformation?.EndDate
        ? {
            freeCancellationUntil:
              freeInformation.EndDate,
          }
        : {}),

      penalties,
    },

    supplierData: {
      raw: input,
    },
  };
}