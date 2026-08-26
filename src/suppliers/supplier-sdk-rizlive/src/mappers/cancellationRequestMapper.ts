import type {
  CancellationRequest,
} from '@rehletna/contracts';

export interface RizliveCancellationRequestPayload {
  Authentication: {
    AgentCode: string;
    UserName: string;
  };

  Cancellation: {
    BookingId: string;
    BookingCode: string;
  };
}

export function mapCancellationRequestToRizlive(
  input: CancellationRequest,
  supplierData: {
    agentCode: string;
    userName: string;
  },
): RizliveCancellationRequestPayload {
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

    Cancellation: {
      BookingId: input.bookingId,
      BookingCode: input.bookingCode,
    },
  };
}