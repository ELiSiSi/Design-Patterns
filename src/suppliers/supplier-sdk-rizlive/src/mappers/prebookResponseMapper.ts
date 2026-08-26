import type { CanonicalPreBookResponse } from '@rehletna/contracts';

import type {
  EtgPrebookResponse,
  PreBookCancellationInformations,
} from '../types.js';

export function mapPreBookResponseFromRizLive(
  input: EtgPrebookResponse,
): CanonicalPreBookResponse {
  const response =
    input.PreBookingResponse;

  const details =
    response?.PreBookingDetails;

  if (!response || !details) {
    return {
      supplierCode: 'rizlive',

      status: 'failed',

      price: {
        before: {
          amount: '0',
          currency: '',
        },

        after: {
          amount: '0',
          currency: '',
        },

        difference: '0',
      },

      supplierData: {
        raw: {
          response:
            response ?? null,

          error:
            input.error ?? null,
        },
      },
    };
  }

  const booking =
    response.PreBookingRequest?.PreBooking;

  const before =
    toString(
      details.BookingBeforePrice,
    );

  const after =
    toString(
      details.BookingAfterPrice,
    );

  const difference =
    toString(
      details.Difference,
    );

  const beforeAmount =
    Number(before);

  const afterAmount =
    Number(after);

  const increasePercent =
    beforeAmount > 0
      ? ((afterAmount - beforeAmount) /
          beforeAmount) *
        100
      : undefined;

  const status =
    mapPreBookStatus(
      beforeAmount,
      afterAmount,
    );

  const currency =
    toString(
      booking?.Currency,
    ) ||
    toString(
      details.AgentCurrency,
    ) ||
    '';

  return {
    supplierCode: 'rizlive',

    status,

    price: {
      before: {
        amount: before,
        currency,
      },

      after: {
        amount: after,
        currency,
      },

      difference,

      increasePercent,
    },

    supplierData: {
      raw: {
        agentBalance:
          details.AgentBalance,

        agentCurrency:
          details.AgentCurrency,

        booking:
          booking ?? null,
      },

      policies:
        mapCancellationPolicies(
          booking?.CancellationInformations,
        ),

      paymentOptions:
        undefined,
    },
  };
}

function mapPreBookStatus(
  before: number,
  after: number,
): CanonicalPreBookResponse['status'] {
  if (
    !Number.isFinite(before) ||
    !Number.isFinite(after)
  ) {
    return 'failed';
  }

  if (before !== after) {
    return 'price_changed';
  }

  return 'confirmed';
}

function mapCancellationPolicies(
  input:
    | PreBookCancellationInformations
    | undefined,
): CanonicalPreBookResponse['supplierData']['policies'] {
  if (
    !input?.CancellationInformation
  ) {
    return undefined;
  }

  const policies =
    Array.isArray(
      input.CancellationInformation,
    )
      ? input.CancellationInformation
      : [
          input.CancellationInformation,
        ];

  return policies.map(
    (policy) => ({
      startAt:
        policy.StartDate ??
        null,

      endAt:
        policy.EndDate ??
        null,

      amount:
        toString(
          policy.ChargeAmount,
        ) || '0',

      currency:
        policy.Currency,

      chargeType:
        toString(
          policy.ChargeType,
        ) || undefined,
    }),
  );
}

function toString(
  value: unknown,
): string {
  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number') {
    return String(value);
  }

  return '';
}