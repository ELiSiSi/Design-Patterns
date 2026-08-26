import {
  SupplierApiError,

  type BookingRequest,
  type BookingResponse,

  type BookingDetailsRequest,
  type BookingDetailsResponse,

  type CancelBookingRequest,
  type CancelBookingResponse,

  type CancellationPolicyRequest,
  type CancellationPolicyResponse,

  type CancellationPolicyAfterBookingRequest,
  type CancellationPolicyAfterBookingResponse,

  type CanonicalHotelSearchRequest,
  type CanonicalHotelSearchResult,
  type CanonicalPreBookResponse,

  type HotelSupplierAdapter,
  type PreBookRequest,

    HotelDetailsResponse,
  ConfirmationDetailsResponse,

  HotelDetailsRequest,
  ConfirmationDetailsRequest,
} from '@rehletna/contracts';


import {
  mapHotelDetailsRequestToRizlive,
  mapHotelDetailsResponseFromRizlive,
} from './mappers/hotelDetailsMapper.js';

import {
  mapConfirmationDetailsRequestToRizlive,
  mapConfirmationDetailsResponseFromRizlive,
} from './mappers/confirmationDetailsMapper.js';

import { RizliveClient } from './client.js';
import type { RizliveConfig } from './config.js';
import type { SupplierDestinationResolver } from './destination-resolver.js';
import type {
  RizliveCancellationPolicyData,
} from './mappers/cancellationPolicyRequestMapper.js';

import { mapBookingRequestToRizLive } from './mappers/bookingRequestMapper.js';
import { mapBookingResponseFromRizLive } from './mappers/bookingResponseMapper.js';
import {
  mapBookingDetailsRequestToRizlive,
  mapBookingDetailsResponseFromRizlive,
} from './mappers/bookingDetailsMapper.js';

import {
  mapCancellationRequestToRizlive,
} from './mappers/cancellationRequestMapper.js';

import {
  mapCancellationResponseFromRizlive,
} from './mappers/cancellationResponseMapper.js';


import { mapPreBookRequestToRizLive } from './mappers/prebookRequestMapper.js';
import { mapPreBookResponseFromRizLive } from './mappers/prebookResponseMapper.js';
import {
  mapCancellationPolicyRequestToRizLive,
} from './mappers/cancellationPolicyRequestMapper.js';

import {
  mapCancellationPolicyResponseFromRizLive,
} from './mappers/cancellationPolicyResponseMapper.js';


import {
  mapCancellationPolicyAfterBookingRequestToRizlive,
  mapCancellationPolicyAfterBookingResponseFromRizlive,
} from './mappers/cancellationAfterBookingMapper.js';

import { mapRequest } from './mappers/requestMapper.js';
import { mapResponse } from './mappers/responseMapper.js';

import { RizliveResponseSchema } from './schemas/responseSchema.js';

import type { EtgRate } from './types.js';

import {
  buildRizliveRequestXml,
  parseRizliveBookingResponseXml,
  parseRizlivePrebookResponseXml,
  parseRizliveResponseXml,
  parseRizliveCancellationPolicyResponseXml,
  parseBookingDetailsResponseXml,
  parseCancellationResponseXml,
  parseRizliveCancellationPolicyAfterBookingResponseXml,
parseRizliveHotelDetailsResponseXml,
parseRizliveConfirmationDetailsResponseXml,
} from './xml.js';

const SUPPLIER_CODE = 'RIZLIVE';



export interface SupplierHotelContentResolver {
  resolveBatch(params: {
    supplierCode: string;
    supplierHotelIds: string[];
    language: string;
  }): Promise<
    Record<
      string,
      {
        name?: string;
        cityName?: string;
        countryCode?: string;
        starRating?: number;
        latitude?: number;
        longitude?: number;
        isClosed?: boolean;
        isDeleted?: boolean;
      }
    >
  >;
}

export interface RizliveAdapterDeps {
  readonly config: RizliveConfig;
  readonly destinationResolver: SupplierDestinationResolver;
  readonly contentResolver: SupplierHotelContentResolver;
  readonly fetchImpl?: typeof fetch;
}

export class RizliveAdapter implements HotelSupplierAdapter {
  readonly supplierCode = SUPPLIER_CODE;

  private readonly client: RizliveClient;

  private readonly config: RizliveConfig;

  private readonly destinationResolver: SupplierDestinationResolver;

  private readonly contentResolver: SupplierHotelContentResolver;

  constructor(deps: RizliveAdapterDeps) {
    this.config = deps.config;

    this.destinationResolver = deps.destinationResolver;

    this.contentResolver = deps.contentResolver;

    this.client = new RizliveClient({
      config: deps.config,
      fetchImpl: deps.fetchImpl,
    });
  }

  // Search

  async search(
    input: CanonicalHotelSearchRequest,
  ): Promise<CanonicalHotelSearchResult[]> {
    return this.searchInternal(input);
  }

  async searchByHotelIds(
    input: CanonicalHotelSearchRequest,
    supplierHotelIds: readonly string[],
  ): Promise<CanonicalHotelSearchResult[]> {
    if (supplierHotelIds.length === 0) {
      throw new SupplierApiError(
        SUPPLIER_CODE,
        'MISSING_HOTEL_IDS',
        'At least one Rizlive hotel ID is required for a targeted search.',
        false,
      );
    }

    return this.searchInternal(input, supplierHotelIds);
  }

  private async searchInternal(
    input: CanonicalHotelSearchRequest,
    supplierHotelIds?: readonly string[],
  ): Promise<CanonicalHotelSearchResult[]> {
    console.log('[RIZLIVE] searchInternal START');

    const destination = input.destinationId ?? input.city;

    if (!destination) {
      throw new SupplierApiError(
        SUPPLIER_CODE,
        'NO_DESTINATION',
        'No destination provided for Rizlive search.',
        false,
      );
    }

    console.log('[RIZLIVE] before destination resolve');

    const resolved = await this.destinationResolver.resolve({
      destinationId: input.destinationId,
      city: input.city,
      supplierCode: SUPPLIER_CODE,
    });

    console.log('[RIZLIVE] after destination resolve', resolved);

    if (!resolved) {
      throw new SupplierApiError(
        SUPPLIER_CODE,
        'DESTINATION_NOT_MAPPED',
        `No Rizlive city mapping for destination "${destination}".`,
        false,
      );
    }

    const cityId = Number.parseInt(
      resolved.supplierDestinationId,
      10,
    );

    if (!Number.isFinite(cityId)) {
      throw new SupplierApiError(
        SUPPLIER_CODE,
        'BAD_CITY_ID',
        `Rizlive city id is not numeric: "${resolved.supplierDestinationId}".`,
        false,
      );
    }

    console.log('[RIZLIVE] before mapRequest');

    const requestPayload = mapRequest(
      input,
      cityId,
      {
        agentCode: this.config.RIZLIVE_AGENT_CODE,
        username: this.config.RIZLIVE_USERNAME,
        countryCode: resolved.countryCode,
        roomType: 'Room-1',
      },
      supplierHotelIds,
    );

    console.log('[RIZLIVE] after mapRequest');

    const xmlBody = this.buildXmlString(requestPayload);

    console.log('[RIZLIVE] before client.post');

    const searchPath =
      supplierHotelIds && supplierHotelIds.length > 0
        ? '/action/findhotelbyid'
        : '/action/findhotel';

    const result = await this.client.post(
      searchPath,
      xmlBody,
    );

    console.log('[RIZLIVE] after client.post');

    if (result.noAvailability) {
      return [];
    }

    const parseStart = Date.now();

    const parsedData: EtgRate =
      this.parseXmlResponse(result.data);

    console.log('[RIZLIVE] parseXmlResponse duration', {
      elapsedMs: Date.now() - parseStart,
    });

    const mapStart = Date.now();

    const mappedResults = await mapResponse(
      parsedData,
      this.contentResolver,
      'en',
      {
        cityId: resolved.supplierDestinationId,
        countryCode: resolved.countryCode,
      },
    );

    console.log('[RIZLIVE] mapResponse duration', {
      elapsedMs: Date.now() - mapStart,
      resultCount: mappedResults.length,
    });

    return mappedResults;
  }

  // PreBook / Revalidate

async preBook(
  input: PreBookRequest,
): Promise<CanonicalPreBookResponse> {
  const supplierData = input.supplierData ?? {};

  const bookingKey = this.getRequiredSupplierString(
    supplierData.bookingKey ?? input.rateKey,
    'bookingKey',
  );

  const searchSessionId =
    this.getRequiredSupplierString(
      supplierData.searchSessionId,
      'searchSessionId',
    );

  const cityId =
    supplierData.cityId ??
    supplierData.city;

  const countryCode =
    supplierData.destinationCountryCode ??
    supplierData.countryCode;

  const hotelName =
    supplierData.hotelName ??
    supplierData.name;

  const hotelAddress =
    supplierData.hotelAddress ??
    supplierData.address;

  const preBookInput: PreBookRequest = {
    ...input,

    supplierData: {
      ...supplierData,

      agentCode:
        this.config.RIZLIVE_AGENT_CODE,

      userName:
        this.config.RIZLIVE_USERNAME,

      searchSessionId,

      bookingKey,

      roomType:
        typeof supplierData.roomType ===
        'string'
          ? supplierData.roomType
          : undefined,

      destinationCountryCode:
        typeof countryCode === 'string'
          ? countryCode
          : undefined,

      cityId:
        cityId !== undefined &&
        cityId !== null
          ? String(cityId)
          : undefined,

      city:
        typeof supplierData.city ===
        'string'
          ? supplierData.city
          : undefined,

      hotelName:
        hotelName !== undefined &&
        hotelName !== null
          ? String(hotelName)
          : undefined,

      hotelAddress:
        hotelAddress !== undefined &&
        hotelAddress !== null
          ? String(hotelAddress)
          : undefined,
    },
  };

  const requestPayload =
    mapPreBookRequestToRizLive(
      preBookInput,
    );

  const xmlRequest =
    this.buildXmlString(
      requestPayload,
    );

  console.log(
    '[RIZLIVE] prebook request XML',
    xmlRequest,
  );

  const result =
    await this.client.post(
      '/action/prebook',
      xmlRequest,
    );

  console.log(
    '[RIZLIVE] prebook raw response',
    result.data,
  );

  const parsedResponse =
    parseRizlivePrebookResponseXml(
      result.data,
    );

  const mappedResponse =
    mapPreBookResponseFromRizLive(
      parsedResponse,
    );

  const cancellationPolicies =
    mappedResponse.supplierData.policies ?? [];

  return {
    ...mappedResponse,

    supplierData: {
      ...mappedResponse.supplierData,

      policies:
        cancellationPolicies,

      raw: {
        ...mappedResponse.supplierData.raw,

        bookingKey,

        cancellationPolicies,
      },
    },
  };
}
// Cancellation Policy

async getCancellationPolicy(
  input: CancellationPolicyRequest,
): Promise<CancellationPolicyResponse> {

  const supplierData: RizliveCancellationPolicyData = {
    agentCode:
      this.config.RIZLIVE_AGENT_CODE,

    userName:
      this.config.RIZLIVE_USERNAME,

    ...(
      input.supplierData ?? {}
    ),

    searchSessionId:
      input.searchSessionId,

    arrivalDate:
      input.arrivalDate,

    departureDate:
      input.departureDate,

    hotelId:
      input.hotelId,

    countryCode:
      input.countryCode,

    city:
      input.city,

    guestNationality:
      input.guestNationality,

    currency:
      input.currency,

    rooms:
      input.rooms.map((room) => ({
        bookingKey:
          room.bookingKey,

        adults:
          room.adults,

        children:
          room.children,

        childrenAges:
          room.childrenAges ?? [],

        type:
          room.type ?? '',
      })),
  };

  const payload =
    mapCancellationPolicyRequestToRizLive(
      input,
      supplierData,
    );

  const xml =
    this.buildXmlString(
      payload,
      'CancellationPolicyRequest',
    );

  console.log(
    '[RIZLIVE] cancellation policy request',
    JSON.stringify(
      supplierData,
      null,
      2,
    ),
  );

  const result =
    await this.client.post(
      '/action/getcancellationpolicy',
      xml,
    );

  console.log(
    '[RIZLIVE] cancellation policy raw response',
    result.data,
  );

  const parsed =
    parseRizliveCancellationPolicyResponseXml(
      result.data,
    );

  return mapCancellationPolicyResponseFromRizLive(
    parsed,
    input.offerId,
  );
}
  // Booking

async book(input: BookingRequest): Promise<BookingResponse> {
  const supplierData = input.supplierData ?? {};

  const bookingInput: BookingRequest = {
    ...input,

    supplierData: {
      ...supplierData,

      agentCode: this.config.RIZLIVE_AGENT_CODE,
      userName: this.config.RIZLIVE_USERNAME,
    },
  };

  const requestPayload =
    mapBookingRequestToRizLive(bookingInput);

  const xmlBody =
    this.buildXmlString(requestPayload);



  const result = await this.client.post(
    '/action/bookhotel',
    xmlBody,
  );



  const parsedResponse =
    parseRizliveBookingResponseXml(
      result.data,
    );



  const errorMsg =
    (parsedResponse as any).error ??
    (parsedResponse as any).ErrorMessage;

  if (errorMsg) {
    throw new SupplierApiError(
      SUPPLIER_CODE,
      'BOOKING_FAILED',
      String(errorMsg),
      false,
    );
  }

  if (!parsedResponse.BookingDetails) {
    throw new SupplierApiError(
      SUPPLIER_CODE,
      'BOOKING_FAILED',
      'Rizlive returned an invalid booking response.',
      false,
    );
  }

  const mappedResponse =
    mapBookingResponseFromRizLive(
      parsedResponse,
      input.partnerOrderId,
      input.idempotencyKey,
    );


  return mappedResponse;
}

//  getBooking Details
async getBookingDetails(
  input: BookingDetailsRequest,
): Promise<BookingDetailsResponse> {
  const supplierData: Record<string, unknown> = {
    agentCode: this.config.RIZLIVE_AGENT_CODE,
    userName: this.config.RIZLIVE_USERNAME,
    ...(input.supplierData ?? {}),
  };

  const bookingId =
    typeof input.supplierBookingId === 'string'
      ? input.supplierBookingId
      : typeof supplierData.bookingId === 'string'
        ? supplierData.bookingId
        : '';

  const bookingCode =
    typeof supplierData.bookingCode === 'string'
      ? supplierData.bookingCode
      : '';

  const payload =
    mapBookingDetailsRequestToRizlive(
      {
        bookingId,
        bookingCode,
      },
      {
        agentCode:
          this.config.RIZLIVE_AGENT_CODE,
        userName:
          this.config.RIZLIVE_USERNAME,
      },
    );

  const xml = this.buildXmlString(
    payload,
    'GetBookingRequest',
  );

  console.log(
    '[RIZLIVE] get booking details request XML',
    xml,
  );

  const result =
    await this.client.post(
      '/action/getbookingdetails',
      xml,
    );

  console.log(
    '[RIZLIVE] get booking details raw response',
    result.data,
  );

  const parsed =
    parseBookingDetailsResponseXml(
      result.data,
    );

  return mapBookingDetailsResponseFromRizlive(
    parsed,
    input.partnerOrderId,
  );
}
//  cancel Booking
async cancelBooking(
  input: CancelBookingRequest,
): Promise<CancelBookingResponse> {
  const supplierData: Record<string, unknown> = {
    ...(input.supplierData ?? {}),
  };

  const bookingId =
    typeof input.supplierBookingId === 'string'
      ? input.supplierBookingId
      : typeof supplierData.bookingId === 'string'
        ? supplierData.bookingId
        : '';

  const bookingCode =
    typeof supplierData.bookingCode === 'string'
      ? supplierData.bookingCode
      : '';

  if (!bookingId) {
    throw new Error(
      'RizLive bookingId is required.',
    );
  }

  if (!bookingCode) {
    throw new Error(
      'RizLive bookingCode is required.',
    );
  }

  const payload =
    mapCancellationRequestToRizlive(
      {
        bookingId,
        bookingCode,
      },
      {
        agentCode:
          this.config.RIZLIVE_AGENT_CODE,

        userName:
          this.config.RIZLIVE_USERNAME,
      },
    );

  const xml =
    this.buildXmlString(
      payload,
      'CancellationRequest',
    );

  console.log(
    '[RIZLIVE] cancellation request',
    {
      bookingId,
      bookingCode,
    },
  );

  const result =
    await this.client.post(
      '/action/cancelhotel',
      xml,
    );

  console.log(
    '[RIZLIVE] cancellation raw response',
    result.data,
  );


if (
  typeof result.data !== 'string' ||
  result.data.trim() === ''
) {
  return {
    supplierCode: 'RIZLIVE',
    partnerOrderId: input.partnerOrderId,
    supplierBookingId: bookingId,
    status: 'cancelled',
    supplierData: {
      bookingId,
      bookingCode,
      response: 'EMPTY',
      message:
        'RIZLIVE returned an empty cancellation response. Local cancellation state will be used.',
    },
  };
}

  const parsed =
    parseCancellationResponseXml(
      result.data,
    );

  const rizliveResponse =
    mapCancellationResponseFromRizlive(
      parsed,
    );


  const errorMessage =
    typeof rizliveResponse.error === 'string'
      ? rizliveResponse.error
      : '';

  const alreadyCancelled =
    errorMessage
      .toLowerCase()
      .includes(
        'already cancelled',
      ) ||
    errorMessage
      .toLowerCase()
      .includes(
        'already canceled',
      );

  return {
    supplierCode:
      'RIZLIVE',

    partnerOrderId:
      input.partnerOrderId,

    supplierBookingId:
      input.supplierBookingId ??
      bookingId,

    status:
      rizliveResponse.status ||
      alreadyCancelled
        ? 'cancelled'
        : 'failed',

    supplierData: {
      bookingId:
        rizliveResponse.bookingId,

      bookingCode:
        rizliveResponse.bookingCode,

      cancellationCharges:
        rizliveResponse.cancellationCharges,

      currency:
        rizliveResponse.currency,

      error:
        rizliveResponse.error,

      raw:
        rizliveResponse.raw,
    },
  };
}
  // XML Helpers

private buildXmlString(
 payload: unknown,
 rootTag = 'HotelFindRequest'
): string {
  return buildRizliveRequestXml(
    payload,
    rootTag,
  );
}

  private parseXmlResponse(
    xml: string,
  ): EtgRate {
    const rawParsed =
      parseRizliveResponseXml(xml);

    const validationResult =
      RizliveResponseSchema.safeParse(
        rawParsed,
      );

    if (!validationResult.success) {
      throw new SupplierApiError(
        SUPPLIER_CODE,
        'SUPPLIER_BAD_RESPONSE',
        `Rizlive returned an invalid or malformed XML response structure: ${validationResult.error.message}`,
        false,
      );
    }

    return validationResult.data as unknown as EtgRate;
  }

  // Supplier Data Helpers

  private getRequiredSupplierString(
    value: unknown,
    fieldName: string,
  ): string {
    if (
      typeof value !== 'string' ||
      value.trim() === ''
    ) {
      throw new SupplierApiError(
        SUPPLIER_CODE,
        'MISSING_SUPPLIER_DATA',
        `Rizlive ${fieldName} is required for pre-book.`,
        false,
      );
    }

    return value;
  }

async getCancellationPolicyAfterBooking(
  input: CancellationPolicyAfterBookingRequest,
): Promise<CancellationPolicyAfterBookingResponse> {
  const supplierData: Record<string, unknown> = {
    agentCode: this.config.RIZLIVE_AGENT_CODE,
    userName: this.config.RIZLIVE_USERNAME,
    ...(input.supplierData ?? {}),
  };

  const bookingId =
    typeof input.supplierBookingId === 'string'
      ? input.supplierBookingId
      : typeof supplierData.bookingId === 'string'
        ? supplierData.bookingId
        : '';

  const bookingCode =
    typeof supplierData.bookingCode === 'string'
      ? supplierData.bookingCode
      : '';

  if (!bookingId) {
    throw new Error(
      'RizLive bookingId is required for cancellation policy after booking.',
    );
  }

  if (!bookingCode) {
    throw new Error(
      'RizLive bookingCode is required for cancellation policy after booking.',
    );
  }

  const payload =
    mapCancellationPolicyAfterBookingRequestToRizlive(
      input,
      {
        agentCode: this.config.RIZLIVE_AGENT_CODE,
        userName: this.config.RIZLIVE_USERNAME,
        bookingId,
        bookingCode,
      },
    );

  const xml = this.buildXmlString(
    payload,
    'CancellationPolicyAfterBookingRequest',
  );

  console.log(
    '[RIZLIVE] cancellation policy after booking request XML',
    xml,
  );

  const result =
    await this.client.getCancellationPolicyAfterBooking(
      xml,
    );

  console.log(
    '[RIZLIVE] cancellation policy after booking raw response',
    result.data,
  );


  if (
    typeof result.data !== 'string' ||
    result.data.trim() === ''
  ) {
    console.warn(
      '[RIZLIVE] cancellation policy after booking returned empty body; using PreBook policy fallback',
    );

    const policies = Array.isArray(
      supplierData.cancellationPolicies,
    )
      ? supplierData.cancellationPolicies
      : [];

    console.log(
      '[RIZLIVE] FALLBACK SUPPLIER DATA:',
      JSON.stringify(
        supplierData,
        null,
        2,
      ),
    );

    console.log(
      '[RIZLIVE] FALLBACK CANCELLATION POLICIES:',
      JSON.stringify(
        policies,
        null,
        2,
      ),
    );

    const normalizedPolicies =
      policies
        .filter(
          (
            policy,
          ): policy is Record<string, unknown> =>
            !!policy &&
            typeof policy === 'object' &&
            !Array.isArray(policy),
        )
        .map((policy) => ({
          startAt:
            typeof policy.startAt === 'string'
              ? policy.startAt
              : null,

          endAt:
            typeof policy.endAt === 'string'
              ? policy.endAt
              : null,

          amount:
            typeof policy.amount === 'string'
              ? policy.amount
              : String(
                  policy.amount ?? '0',
                ),

          currency:
            typeof policy.currency === 'string'
              ? policy.currency
              : undefined,

          chargeType:
            typeof policy.chargeType === 'string'
              ? policy.chargeType
              : undefined,
        }));

    const freePolicy =
      normalizedPolicies.find(
        (policy) =>
          Number(policy.amount) === 0,
      );

    const bookingPrice =
      Number(
        supplierData.bookingPrice ?? 0,
      );

    const penalties =
      normalizedPolicies
        .filter(
          (policy) =>
            Number(policy.amount) > 0,
        )
        .map((policy) => {
          const rawAmount =
            Number(policy.amount);

          const isPercentage =
            policy.chargeType?.toLowerCase() ===
            'percentage';

          const finalAmount =
            isPercentage
              ? (bookingPrice *
                  rawAmount) /
                100
              : rawAmount;

          return {
            from:
              policy.startAt ?? '',

            amountMinor:
              Math.round(
                finalAmount * 100,
              ),

            currency:
              policy.currency ?? 'SAR',
          };
        });

    return {
      supplierCode: 'RIZLIVE',

      partnerOrderId:
        input.partnerOrderId,

      cancellation: {
        refundable:
          normalizedPolicies.length > 0 &&
          Boolean(freePolicy),

        ...(freePolicy?.endAt
          ? {
              freeCancellationUntil:
                freePolicy.endAt,
            }
          : {}),

        penalties,
      },

      supplierData: {
        fallback: true,

        source:
          'RIZLIVE_PREBOOK_POLICY',

        bookingId,

        bookingCode,

        policies:
          normalizedPolicies,

        message:
          'RIZLIVE returned an empty response. Cancellation policy was built from the stored PreBook policy.',
      },
    };
  }


  const parsed =
    parseRizliveCancellationPolicyAfterBookingResponseXml(
      result.data,
    );

  return mapCancellationPolicyAfterBookingResponseFromRizlive(
    parsed,
    input.partnerOrderId,
  );
}

async getConfirmationDetails(
  input: ConfirmationDetailsRequest,
): Promise<ConfirmationDetailsResponse> {
  const supplierData =
    input.supplierData ?? {};

  const bookingId =
    typeof input.supplierBookingId === 'string'
      ? input.supplierBookingId
      : typeof supplierData.bookingId === 'string'
        ? supplierData.bookingId
        : '';

  const bookingCode =
    typeof supplierData.bookingCode === 'string'
      ? supplierData.bookingCode
      : '';

  const payload =
    mapConfirmationDetailsRequestToRizlive(
      {
        bookingId,
        bookingCode,
      },
      {
        agentCode:
          this.config.RIZLIVE_AGENT_CODE,

        userName:
          this.config.RIZLIVE_USERNAME,
      },
    );

  const xml = this.buildXmlString(
    payload,
    'HotelConfirmationRequest',
  );

  const result =
    await this.client.getConfirmationDetails(
      xml,
    );

  const parsed =
    parseRizliveConfirmationDetailsResponseXml(
      result.data,
    );

  return mapConfirmationDetailsResponseFromRizlive(
    parsed,
    input.partnerOrderId,
  );
}

async getHotelDetails(
  input: HotelDetailsRequest,
): Promise<HotelDetailsResponse> {
  const supplierData =
    input.supplierData ?? {};

  const hotelId =
    input.supplierHotelId ||
    (typeof supplierData.hotelId === 'string'
      ? supplierData.hotelId
      : '');

  const payload =
    mapHotelDetailsRequestToRizlive(
      {
        hotelId,
      },
      {
        agentCode:
          this.config.RIZLIVE_AGENT_CODE,

        userName:
          this.config.RIZLIVE_USERNAME,
      },
    );

  const xml = this.buildXmlString(
    payload,
    'HotelDetailsRequest',
  );

  const result =
    await this.client.getHotelDetails(
      xml,
    );

  const parsed =
    parseRizliveHotelDetailsResponseXml(
      result.data,
    );

  return mapHotelDetailsResponseFromRizlive(
    parsed,
    input.partnerOrderId,
  );
}
}