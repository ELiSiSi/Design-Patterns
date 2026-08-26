import {
  SupplierApiError,
  SupplierTimeoutError,
} from '@rehletna/contracts';

import type { RizliveConfig } from './config.js';
import { mapRizliveHttpError } from './mappers/errorMapper.js';

export interface RizliveClientOptions {
  readonly config: RizliveConfig;
  readonly fetchImpl?: typeof fetch;
}

export interface RizliveCallResult {
  readonly data: string;
  readonly noAvailability?: boolean;
}

export class RizliveClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly httpTimeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: RizliveClientOptions) {
    if (!options?.config?.RIZLIVE_BASE_URL) {
      throw new Error(
        'Rizlive configuration or RIZLIVE_BASE_URL is missing in client options.',
      );
    }

    this.baseUrl = options.config.RIZLIVE_BASE_URL;
    this.apiKey = options.config.RIZLIVE_X_API_KEY;
    this.httpTimeoutMs =
      options.config.RIZLIVE_HTTP_TIMEOUT_MS ?? 10_000;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async post(
    path: string,
    body: string,
    signal?: AbortSignal,
  ): Promise<RizliveCallResult> {
    return this.request(
      path,
      body,
      signal,
      false,
    );
  }

  async preBook(
    xmlBody: string,
    signal?: AbortSignal,
  ): Promise<RizliveCallResult> {
    return this.post(
      '/action/prebook',
      xmlBody,
      signal,
    );
  }

  async cancellationPolicy(
    xmlBody: string,
    signal?: AbortSignal,
  ): Promise<RizliveCallResult> {
    return this.post(
      '/action/cancelhotel',
      xmlBody,
      signal,
    );
  }

  async getBookingDetails(
    xmlBody: string,
    signal?: AbortSignal,
  ): Promise<RizliveCallResult> {
    return this.post(
      '/action/getbookingdetails',
      xmlBody,
      signal,
    );
  }

  async getCancellationPolicyAfterBooking(
    xmlBody: string,
    signal?: AbortSignal,
  ): Promise<RizliveCallResult> {
    return this.request(
      '/action/getCancellationPolicyAfterBooking',
      xmlBody,
      signal,
      true,
    );
  }

  async getConfirmationDetails(
    xmlBody: string,
    signal?: AbortSignal,
  ): Promise<RizliveCallResult> {
    return this.post(
      '/action/getConfirmationDetails',
      xmlBody,
      signal,
    );
  }

  async getHotelDetails(
    xmlBody: string,
    signal?: AbortSignal,
  ): Promise<RizliveCallResult> {
    return this.post(
      '/action/gethoteldetails',
      xmlBody,
      signal,
    );
  }

  private async request(
    path: string,
    body: string,
    externalSignal?: AbortSignal,
    allowEmptyResponse = false,
  ): Promise<RizliveCallResult> {
    const cleanBaseUrl = this.baseUrl
      .replace(/^['"]|['"]$/g, '')
      .replace(/\/+$/, '');

    const cleanPath =
      path === ''
        ? ''
        : path.startsWith('/')
          ? path
          : `/${path}`;

    const url = `${cleanBaseUrl}${cleanPath}`;

    const internalController =
      new AbortController();

    const internalTimer = setTimeout(() => {
      internalController.abort();
    }, this.httpTimeoutMs);

    const onExternalAbort = () => {
      internalController.abort();
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        internalController.abort();
      } else {
        externalSignal.addEventListener(
          'abort',
          onExternalAbort,
          {
            once: true,
          },
        );
      }
    }

    let response: Response;

    try {
      console.log(
        '[RIZLIVE URL]',
        url,
      );

      response = await this.fetchImpl(
        url,
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/x-www-form-urlencoded',
            'x-api-key':
              this.apiKey,
            'Accept-Encoding':
              'gzip, deflate, br',
            Connection: 'close',
          },
          body: `XML=${encodeURIComponent(body)}`,
          signal:
            internalController.signal,
        },
      );
    } catch (error) {
      console.error(
        '[RIZLIVE CLIENT] fetch failed',
        {
          errorName:
            error instanceof Error
              ? error.name
              : 'Unknown',

          errorMessage:
            error instanceof Error
              ? error.message
              : String(error),

          aborted:
            internalController
              .signal.aborted,
        },
      );

      if (
        internalController
          .signal.aborted ||
        (error instanceof Error &&
          error.name ===
            'AbortError')
      ) {
        throw new SupplierTimeoutError(
          'RIZLIVE',
          'Rizlive request timed out.',
        );
      }

      throw new SupplierApiError(
        'RIZLIVE',
        'NETWORK_ERROR',
        `Rizlive network request failed: ${
          error instanceof Error
            ? error.message
            : 'unknown error'
        }`,
        true,
      );
    } finally {
      clearTimeout(
        internalTimer,
      );

      externalSignal?.removeEventListener(
        'abort',
        onExternalAbort,
      );
    }

    const rawBodyText =
      await this.readXmlResponseBody(
        response,
        internalController.signal,
        allowEmptyResponse,
      );

    console.log(
      '[RIZLIVE CLIENT] response status:',
      response.status,
    );

    console.log(
      '[RIZLIVE CLIENT] response length:',
      rawBodyText.length,
    );

    if (!response.ok) {
      mapRizliveHttpError(
        response.status,
      );
    }

    return {
      data: rawBodyText,
    };
  }

  private async readXmlResponseBody(
    response: Response,
    signal: AbortSignal,
    allowEmptyResponse = false,
  ): Promise<string> {
    if (!response.body) {
      if (allowEmptyResponse) {
        return '';
      }

      throw new SupplierApiError(
        'RIZLIVE',
        'EMPTY_RESPONSE',
        'Rizlive returned an empty response body.',
        false,
      );
    }

    const reader =
      response.body.getReader();

    const decoder =
      new TextDecoder();

    let xml = '';

    try {
      while (true) {
        if (signal.aborted) {
          throw new SupplierTimeoutError(
            'RIZLIVE',
            'Rizlive response body timed out.',
          );
        }

        const {
          done,
          value,
        } = await reader.read();

        if (done) {
          xml += decoder.decode();

          if (xml.trim() === '') {
            if (allowEmptyResponse) {
              return '';
            }

            throw new SupplierApiError(
              'RIZLIVE',
              'EMPTY_RESPONSE',
              'Rizlive returned an empty response body.',
              false,
            );
          }

          return xml;
        }

        xml += decoder.decode(
          value,
          {
            stream: true,
          },
        );

        if (
          xml.includes(
            '</HotelFindResponse>',
          ) ||
          xml.includes(
            '</PreBookingResponse>',
          ) ||
          xml.includes(
            '</BookingResponse>',
          ) ||
          xml.includes(
            '</CancellationPolicyResponse>',
          ) ||
          xml.includes(
            '</GetBookingDetailsResponse>',
          ) ||
          xml.includes(
            '</GetCancellationPolicyAfterBookingResponse>',
          ) ||
          xml.includes(
            '</GetConfirmationDetailsResponse>',
          ) ||
          xml.includes(
            '</GetHotelDetailsResponse>',
          )
        ) {
          await reader.cancel();

          return xml;
        }
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
      }
    }
  }
}