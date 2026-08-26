import {
  SupplierApiError,
  SupplierAuthError,
  SupplierRateLimitError,
  SupplierTimeoutError,
} from '@rehletna/contracts';

const SUPPLIER_CODE = 'RIZLIVE';

export interface RizliveRetryDecision {
  readonly retryable: boolean;
  readonly reason:
    | 'auth'
    | 'validation'
    | 'no_availability'
    | 'transient'
    | 'bad_response'
    | 'unknown';
}

export function classifyRizliveError(
  errorMessage: string,
): RizliveRetryDecision {
  const code = errorMessage
    .trim()
    .toLowerCase();



  if (
    code.includes('invalid ip address or ip address does not match',) ||
    code.includes('x-api-key is not correct or ip address is not whitelisted',) ||
    code.includes(
      'api key you provided in your xml request is invalid or incorrect',
    ) ||
    code.includes(
      'please double-check the api key',
    ) ||
    code.includes('agent not found') ||
    code.includes(
      'you are not an authorized user',
    ) ||
    code.includes(
      'credentials you’re using are not correct',
    ) ||
    code.includes(
      "credentials you're using are not correct",
    ) ||
    code.includes(
      'please provide agentcode',
    ) ||
    code.includes(
      'please provide username',
    ) ||
    code.includes('xml credentials') ||
    code.includes('api key') ||
    code.includes('invalid or incorrect') ||
    (code.includes('ip') &&
      code.includes('whitelisted'))
  ) {
    return {
      retryable: false,
      reason: 'auth',
    };
  }

      /*
      * ----------------------------------------------------------
      * RATE LIMIT
      * ----------------------------------------------------------
      *
      * RezLive documents:
      * "Sorry, but it seems you've exceeded your rate limit..."
      * "User is blocked for XX Seconds, As exceeded rate limit..."
      *
      * This is handled separately from normal API errors because
      * the contracts layer has a dedicated SupplierRateLimitError.
      *
      * The classifier itself keeps the reason as transient because
      * the caller may retry after the supplier's block period.
      */

  if (
    code.includes(
      "you've exceeded your rate limit",
    ) ||
    code.includes(
      'exceeded your rate limit',
    ) ||
    code.includes(
      'user is blocked for',
    ) ||
    code.includes(
      'as exceeded rate limit',
    )
  ) {
    return {
      retryable: true,
      reason: 'transient',
    };
  }


  if (
    code.includes(
      'xml request is incorrect',
    ) ||
    code.includes(
      'please provide booking information',
    ) ||
    code.includes(
      'arrival date must be greater than or same as current date',
    ) ||
    code.includes(
      'please enter arrival date',
    ) ||
    code.includes(
      'departure date must be greater than current date',
    ) ||
    code.includes(
      'departure date must be greater than arrival date',
    ) ||
    code.includes(
      'please provide departure date',
    ) ||
    code.includes(
      'please provide country code',
    ) ||
    code.includes(
      'please provide country code in uppercase',
    ) ||
    code.includes(
      'please provide city code',
    ) ||
    code.includes(
      'please provide hotel rating',
    ) ||
    code.includes(
      'please provide guestnationality',
    ) ||
    code.includes(
      'please provide room detail',
    ) ||
    code.includes(
      'please provide maximum three-room detail',
    ) ||
    code.includes(
      'please provide room type detail',
    ) ||
    code.includes(
      'please provide number of adults for all rooms',
    ) ||
    code.includes(
      'please provide number of children for all rooms',
    ) ||
    code.includes(
      'please provide child age',
    ) ||
    code.includes(
      'please provide all children’s age',
    ) ||
    code.includes(
      "please provide all children's age",
    ) ||
    code.includes(
      'please provide child age between 2 to 12',
    ) ||
    code.includes(
      'please provide only integer value in child age',
    ) ||
    code.includes(
      'please provide only integer in child age',
    ) ||
    code.includes(
      'please enter correct bookingkey',
    ) ||
    code.includes(
      'please provide pre-booking information',
    ) ||
    code.includes(
      'please provide hotelid',
    ) ||
    code.includes(
      'please provide currency code',
    ) ||
    code.includes(
      'please enter correct room type detail as room wise',
    ) ||
    code.includes(
      'please enter totalrooms',
    ) ||
    code.includes(
      'please provide total rates',
    ) ||
    code.includes(
      'please enter correct totalrate',
    ) ||
    code.includes(
      "please provide room's booking key",
    ) ||
    code.includes(
      'please provide booking key',
    ) ||
    code.includes(
      'please provide number of adults in all rooms',
    ) ||
    code.includes(
      'please provide age for children',
    ) ||
    code.includes(
      'please enter valid hotel id',
    ) ||
    code.includes(
      'maximum 6 guest are allowed in one room',
    )
  ) {
    return {
      retryable: false,
      reason: 'validation',
    };
  }



  if (
    code.includes('no record found')
  ) {
    return {
      retryable: false,
      reason: 'no_availability',
    };
  }



  if (
    code.includes(
      'an error occurred during execution',
    ) ||
    code.includes(
      'please try again later',
    )
  ) {
    return {
      retryable: true,
      reason: 'transient',
    };
  }



  return {
    retryable: false,
    reason: 'unknown',
  };
}


export function mapRizliveEmbeddedError(
  errorCode: string,
): { noAvailability: true } | never {
  const normalizedError = errorCode.trim();

  const decision =
    classifyRizliveError(normalizedError);

  const message =
    `Rizlive error: ${normalizedError}`;

  switch (decision.reason) {
    case 'auth':
      throw new SupplierAuthError(
        SUPPLIER_CODE,
        message,
      );

    case 'no_availability':
      return {
        noAvailability: true,
      };

    case 'transient':
      throw new SupplierApiError(
        SUPPLIER_CODE,
        normalizedError,
        message,
        true,
      );

    case 'validation':
      throw new SupplierApiError(
        SUPPLIER_CODE,
        normalizedError,
        message,
        false,
      );

    case 'bad_response':
    case 'unknown':
    default:
      throw new SupplierApiError(
        SUPPLIER_CODE,
        normalizedError,
        message,
        false,
      );
  }
}

export function mapRizliveHttpError(
  httpStatus: number,
): never {

  if (httpStatus === 0) {
    throw new SupplierTimeoutError(
      SUPPLIER_CODE,
      'Rizlive network failure or timeout',
    );
  }


  if (
    httpStatus === 401 ||
    httpStatus === 403
  ) {
    throw new SupplierAuthError(
      SUPPLIER_CODE,
      `HTTP_${httpStatus}`,
    );
  }


  if (httpStatus === 429) {
    throw new SupplierRateLimitError(
      SUPPLIER_CODE,
      `HTTP_${httpStatus}`,
    );
  }

  if (
    httpStatus >= 500 &&
    httpStatus < 600
  ) {
    throw new SupplierApiError(
      SUPPLIER_CODE,
      `HTTP_${httpStatus}`,
      `Rizlive server error ${httpStatus}`,
      true,
    );
  }


  throw new SupplierApiError(
    SUPPLIER_CODE,
    `HTTP_${httpStatus}`,
    `Rizlive unexpected HTTP ${httpStatus}`,
    false,
  );
}


export const classifyEtgError =
  classifyRizliveError;

export const mapEtgEmbeddedError =
  mapRizliveEmbeddedError;

export const mapHttpError =
  mapRizliveHttpError;