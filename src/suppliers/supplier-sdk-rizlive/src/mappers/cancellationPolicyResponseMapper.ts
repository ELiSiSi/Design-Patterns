import type {
  CancellationPolicyResponse,
  CancellationPenalty,
} from '@rehletna/contracts';

export interface RizliveCancellationInformation {
  StartDate?: string;
  EndDate?: string;
  ChargeType?: string;
  ChargeAmount?: number | string;
  Currency?: string;
}

export interface RizliveCancellationPolicyParsed {
  error?: string;

  cancellationInformations?: {
    CancellationInformation?:
      | RizliveCancellationInformation
      | RizliveCancellationInformation[];

    Info?: string;
  };
}

export function mapCancellationPolicyResponseFromRizLive(
  input: RizliveCancellationPolicyParsed,
  offerId: string,
): CancellationPolicyResponse {
  if (input.error) {
    throw new Error(
      `RizLive cancellation policy error: ${input.error}`,
    );
  }

  const informationNode =
    input.cancellationInformations
      ?.CancellationInformation;

  const informations: RizliveCancellationInformation[] =
    !informationNode
      ? []
      : Array.isArray(informationNode)
        ? informationNode
        : [informationNode];

  const penalties: CancellationPenalty[] =
    informations
      .filter((item) => {
        const amount =
          Number(item.ChargeAmount ?? 0);

        return amount > 0;
      })
      .map((item) => ({
        from:
          item.StartDate ?? '',

        amountMinor:
          Math.round(
            Number(
              item.ChargeAmount ?? 0,
            ) * 100,
          ),

        currency:
          item.Currency ?? '',
      }));

  const freeCancellationInformation =
    informations.find((item) => {
      return (
        Number(
          item.ChargeAmount ?? 0,
        ) === 0
      );
    });

  return {
    offerId,

    cancellation: {
      refundable:
        informations.some(
          (item) =>
            Number(
              item.ChargeAmount ?? 0,
            ) === 0,
        ),

      freeCancellationUntil:
        freeCancellationInformation?.EndDate,

      penalties,
    },
  };
}