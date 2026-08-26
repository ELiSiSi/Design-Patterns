import { XMLBuilder, XMLParser } from 'fast-xml-parser';

import type {
  BookHotelResponse,
  EtgPrebookResponse,
  EtgRate,
  EtgSearchHotel,
  PreBookCancellationInformation,
  PreBookDetailsRequest,
  PreBookRoomDetail,
  RizLiveBookingResponseBooking,
  RizLiveBookingResponseRoomDetail,
  RoomDetail,
} from './types.js';

type XmlRecord = Record<string, unknown>;

const parserOptions = {
  ignoreAttributes: true,
  parseTagValue: false,
  trimValues: true,
  processEntities: true,
};

function rejectUnsafeXml(xml: string): void {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
    throw new Error(
      'Rizlive XML must not contain DTD or entity declarations.',
    );
  }
}

function parseXml(xml: string): XmlRecord {
  rejectUnsafeXml(xml);

  return new XMLParser(parserOptions).parse(xml) as XmlRecord;
}

function record(value: unknown): XmlRecord {
  return value &&
    typeof value === 'object' &&
    !Array.isArray(value)
    ? (value as XmlRecord)
    : {};
}

function stringValue(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  const result = String(value).trim();

  return result === '' ? undefined : result;
}

function numberOrText(value: unknown): number | string {
  const text = stringValue(value) ?? '';
  const number = Number(text);

  return Number.isFinite(number) ? number : text;
}

function strictNumber(value: unknown): number {
  const text = stringValue(value) ?? '0';
  const number = Number(text);

  return Number.isFinite(number) ? number : 0;
}

function values(value: unknown): unknown[] {
  if (value === undefined || value === null) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

function parseRoom(roomNode: unknown): RoomDetail {
  const room = record(roomNode);
  const cancellation = record(room.CancellationPolicy);
  const fees = record(room.PayAtHotelFees);

  return {
    Type: stringValue(room.Type) ?? '',

    BookingKey: stringValue(room.BookingKey) ?? '',

    Adults: numberOrText(room.Adults),

    Children:
      room.Children === undefined
        ? undefined
        : numberOrText(room.Children),

    ChildrenAges: stringValue(room.ChildrenAges),

    TotalRooms: numberOrText(room.TotalRooms),

    TotalRate: numberOrText(room.TotalRate),

    BoardBasis: stringValue(room.BoardBasis) ?? '',

    RoomDescription:
      stringValue(room.RoomDescription) ?? '',

    TermsAndConditions:
      stringValue(room.TermsAndConditions),

    CancellationPolicy:
      Object.keys(cancellation).length === 0
        ? undefined
        : {
            Refundable:
              stringValue(cancellation.Refundable) ?? '',

            TillDate:
              stringValue(cancellation.TillDate),
          },

    PayAtHotelFees:
      Object.keys(fees).length === 0
        ? undefined
        : {
            Fee: values(fees.Fee).map((feeNode) => {
              const fee = record(feeNode);

              return {
                type:
                  stringValue(fee.type) ?? '',

                description:
                  stringValue(fee.description) ?? '',

                amounttype:
                  stringValue(fee.amounttype) ?? '',

                currency:
                  stringValue(fee.currency) ?? '',

                amount: numberOrText(fee.amount),
              };
            }),
          },
  };
}

function parsePreBookRoom(
  roomNode: unknown,
): PreBookRoomDetail {
  const room = record(roomNode);
  const fees = record(room.PayAtHotelFees);

  return {
    Type: stringValue(room.Type),

    BookingKey:
      stringValue(room.BookingKey) ?? '',

    Adults:
      room.Adults === undefined
        ? undefined
        : numberOrText(room.Adults),

    Children:
      room.Children === undefined
        ? undefined
        : numberOrText(room.Children),

    ChildrenAges:
      stringValue(room.ChildrenAges),

    TotalRooms:
      room.TotalRooms === undefined
        ? undefined
        : numberOrText(room.TotalRooms),

    TotalRate:
      room.TotalRate === undefined
        ? undefined
        : numberOrText(room.TotalRate),

    TermsAndConditions:
      stringValue(room.TermsAndConditions),

    PayAtHotelFees:
      Object.keys(fees).length === 0
        ? undefined
        : {
            Fee: values(fees.Fee).map((feeNode) => {
              const fee = record(feeNode);

              return {
                type:
                  stringValue(fee.type),

                description:
                  stringValue(fee.description),

                amounttype:
                  stringValue(fee.amounttype),

                currency:
                  stringValue(fee.currency),

                amount:
                  fee.amount === undefined
                    ? undefined
                    : numberOrText(fee.amount),
              };
            }),
          },
  };
}

function parseCancellationInformations(
  node: unknown,
):
  | {
      CancellationInformation:
        | PreBookCancellationInformation
        | PreBookCancellationInformation[];

      Info?: string;
    }
  | undefined {
  const cancellationNode = record(node);

  const informationNodes = values(
    cancellationNode.CancellationInformation,
  );

  if (informationNodes.length === 0) {
    return undefined;
  }

  const cancellationInformation =
    informationNodes.map(
      (
        informationNode,
      ): PreBookCancellationInformation => {
        const information = record(
          informationNode,
        );

        return {
          StartDate:
            stringValue(information.StartDate) ?? '',

          EndDate:
            stringValue(information.EndDate) ?? '',

          ChargeType:
            stringValue(information.ChargeType) ?? '',

          ChargeAmount:
            information.ChargeAmount === undefined
              ? 0
              : numberOrText(
                  information.ChargeAmount,
                ),

          Currency:
            stringValue(information.Currency) ?? '',
        };
      },
    );

  return {
    CancellationInformation:
      cancellationInformation.length === 1
        ? cancellationInformation[0]!
        : cancellationInformation,

    Info: stringValue(cancellationNode.Info),
  };
}

export function buildRizliveRequestXml(
  payload: unknown,
  rootTag: string = 'HotelFindRequest',
): string {
  const builder = new XMLBuilder({
    format: false,
    ignoreAttributes: true,
    processEntities: true,
    suppressEmptyNode: true,
  });

  return `<?xml version="1.0" encoding="UTF-8"?>${builder.build(
    {
      [rootTag]: payload,
    },
  )}`;
}

export function buildRizliveResponseXml(
  payload: unknown,
  rootTag: string = 'HotelFindResponse',
): string {
  const builder = new XMLBuilder({
    format: false,
    ignoreAttributes: true,
    processEntities: true,
    suppressEmptyNode: true,
  });

  return `<?xml version="1.0" encoding="UTF-8"?>${builder.build(
    {
      [rootTag]: payload,
    },
  )}`;
}

export function parseRizliveResponseXml(
  xml: string,
): EtgRate {
  const document = parseXml(xml);

  const response = record(
    document.HotelFindResponse ??
      document.hotelFindResponse ??
      document.Response ??
      document.response ??
      document,
  );

  const hotels = record(
    response.Hotels ?? response.hotels,
  );

  const parsedHotels: EtgSearchHotel[] =
    values(
      hotels.Hotel ?? hotels.hotel,
    ).map((hotelNode) => {
      const hotel = record(hotelNode);

      const roomDetails = record(
        hotel.RoomDetails ??
          hotel.roomDetails,
      );

      return {
        Id: numberOrText(
          hotel.Id ?? hotel.id,
        ),

        Name:
          stringValue(
            hotel.Name ?? hotel.name,
          ) ?? '',

        Rating: numberOrText(
          hotel.Rating ?? hotel.rating,
        ),

        City:
          hotel.City !== undefined ||
          hotel.city !== undefined
            ? numberOrText(
                hotel.City ?? hotel.city,
              )
            : undefined,

        CountryCode:
          stringValue(
            hotel.CountryCode ??
              hotel.countryCode,
          ),

        Price: numberOrText(
          hotel.Price ?? hotel.price,
        ),

        RoomDetails: {
          RoomDetail: values(
            roomDetails.RoomDetail ??
              roomDetails.roomDetail,
          ).map(parseRoom),
        },
      };
    });

  return {
    SearchSessionId:
      stringValue(
        response.SearchSessionId ??
          response.searchSessionId,
      ),

    ArrivalDate:
      stringValue(
        response.ArrivalDate ??
          response.arrivalDate,
      ),

    DepartureDate:
      stringValue(
        response.DepartureDate ??
          response.departureDate,
      ),

    Currency:
      stringValue(
        response.Currency ??
          response.currency,
      ),

    GuestNationality:
      stringValue(
        response.GuestNationality ??
          response.guestNationality,
      ),

    Hotels:
      parsedHotels.length > 0
        ? {
            Hotel: parsedHotels,
          }
        : undefined,

    error: stringValue(
      response.error ??
        response.Error,
    ),
  };
}

export function parseRizlivePrebookResponseXml(
  xml: string,
): EtgPrebookResponse {
  const document = parseXml(xml);

  const response = record(
    document.PreBookingResponse ??
      document.preBookingResponse ??
      document.Response ??
      document.response ??
      document,
  );

  console.log('[RIZLIVE PREBOOK PARSER] root keys', {
    documentKeys: Object.keys(document),
    responseKeys: Object.keys(response),
    hasPreBookingRequest: Boolean(
      response.PreBookingRequest ??
        response.preBookingRequest ??
        response.HotelFindRequest ??
        response.hotelFindRequest,
    ),
  });

  const requestNode = record(
    response.PreBookingRequest ??
      response.preBookingRequest ??
      response.HotelFindRequest ??
      response.hotelFindRequest,
  );

  console.log('[RIZLIVE PREBOOK PARSER] request node', {
    requestKeys: Object.keys(requestNode),
    hasPreBooking: Boolean(
      requestNode.PreBooking ??
        requestNode.preBooking ??
        requestNode.Booking ??
        requestNode.booking,
    ),
  });

  const authNode = record(
    requestNode.Authentication ??
      requestNode.authentication,
  );

  const preBookingNode = record(
    requestNode.PreBooking ??
      requestNode.preBooking ??
      requestNode.Booking ??
      requestNode.booking,
  );

  console.log('[RIZLIVE PREBOOK PARSER] preBooking node keys', {
    preBookingKeys: Object.keys(preBookingNode),
    searchSessionId: preBookingNode.SearchSessionId,
    hotelId: preBookingNode.HotelId,
    hasRoomDetails: Boolean(
      preBookingNode.RoomDetails ??
        preBookingNode.roomDetails,
    ),
  });

  const roomDetailsNode = record(
    preBookingNode.RoomDetails ??
      preBookingNode.roomDetails,
  );

  console.log('[RIZLIVE PREBOOK PARSER] roomDetailsNode keys', {
    roomDetailsKeys: Object.keys(roomDetailsNode),
    hasRoomDetail: Boolean(
      roomDetailsNode.RoomDetail ??
        roomDetailsNode.roomDetail,
    ),
  });

  const roomDetails = values(
    roomDetailsNode.RoomDetail ??
      roomDetailsNode.roomDetail,
  ).map(parsePreBookRoom);

  console.log('[RIZLIVE PREBOOK PARSER] parsed roomDetails', {
    roomDetails,
    hasCancellationInformations: Boolean(
      preBookingNode.CancellationInformations ??
        preBookingNode.cancellationInformations,
    ),
  });

  const cancellationInformations =
    parseCancellationInformations(
      preBookingNode.CancellationInformations ??
        preBookingNode.cancellationInformations,
    );

  const preBooking: PreBookDetailsRequest = {
    SearchSessionId:
      stringValue(preBookingNode.SearchSessionId),

    ArrivalDate:
      stringValue(preBookingNode.ArrivalDate),

    DepartureDate:
      stringValue(preBookingNode.DepartureDate),

    GuestNationality:
      stringValue(preBookingNode.GuestNationality),

    CountryCode:
      stringValue(preBookingNode.CountryCode),

    City:
      preBookingNode.City === undefined
        ? undefined
        : numberOrText(preBookingNode.City),

    HotelId:
      preBookingNode.HotelId === undefined
        ? undefined
        : numberOrText(preBookingNode.HotelId),

    Name:
      stringValue(preBookingNode.Name),

    Address:
      stringValue(preBookingNode.Address),

    Currency:
      stringValue(preBookingNode.Currency),

    RoomDetails:
      roomDetails.length > 0
        ? {
            RoomDetail:
              roomDetails.length === 1
                ? roomDetails[0]!
                : roomDetails,
          }
        : undefined,

    CancellationInformations:
      cancellationInformations,
  };

  const preBookingDetails = record(
    response.PreBookingDetails ??
      response.preBookingDetails,
  );

  const hasRequestData =
    Object.keys(authNode).length > 0 ||
    Object.keys(preBookingNode).length > 0;

  return {
    PreBookingResponse: {
      PreBookingRequest: hasRequestData
        ? {
            Authentication:
              Object.keys(authNode).length > 0
                ? {
                    AgentCode:
                      stringValue(
                        authNode.AgentCode ??
                          authNode.agentCode,
                      ) ?? '',

                    UserName:
                      stringValue(
                        authNode.UserName ??
                          authNode.userName,
                      ) ?? '',
                  }
                : undefined,

            PreBooking: preBooking,
          }
        : undefined,

      PreBookingDetails: {
        BookingBeforePrice:
          numberOrText(
            preBookingDetails.BookingBeforePrice,
          ),

        BookingAfterPrice:
          numberOrText(
            preBookingDetails.BookingAfterPrice,
          ),

        Difference:
          numberOrText(
            preBookingDetails.Difference,
          ),

        AgentBalance:
          preBookingDetails.AgentBalance ===
          undefined
            ? undefined
            : numberOrText(
                preBookingDetails.AgentBalance,
              ),

        AgentCurrency:
          stringValue(
            preBookingDetails.AgentCurrency,
          ),
      },
    },
  };
}

export function parseRizliveBookingResponseXml(
  xml: string,
): BookHotelResponse {
  const document = parseXml(xml);

  const root = record(
    document.BookingResponse ??
      document.bookingResponse ??
      document.Response ??
      document.response ??
      document,
  );

  const bookingRequestNode = record(
    root.BookingRequest ??
      root.bookingRequest,
  );

  const authenticationNode = record(
    bookingRequestNode.Authentication ??
      bookingRequestNode.authentication,
  );

  const bookingNode = record(
    bookingRequestNode.Booking ??
      bookingRequestNode.booking,
  );

  const roomDetailsNode = record(
    bookingNode.RoomDetails ??
      bookingNode.roomDetails,
  );

  const bookingRoomDetails:
    RizLiveBookingResponseRoomDetail[] =
    values(
      roomDetailsNode.RoomDetail ??
        roomDetailsNode.roomDetail,
    ).map((roomNode) => {
      const room = record(roomNode);

      const guestsNode = record(
        room.Guests,
      );

      const guestsList = values(
        guestsNode.Guest,
      ).map((g) => {
        const guestRec = record(g);

        return {
          Salutation:
            stringValue(
              guestRec.Salutation,
            ) ?? 'Mr',

          FirstName:
            stringValue(
              guestRec.FirstName,
            ) ?? '',

          LastName:
            stringValue(
              guestRec.LastName,
            ) ?? '',

          IsChild:
            strictNumber(
              guestRec.IsChild,
            ) as 0 | 1,
        };
      });

      return {
        Type:
          stringValue(room.Type) ?? '',

        BookingKey:
          stringValue(
            room.BookingKey,
          ) ?? '',

        Adults:
          strictNumber(room.Adults),

        Children:
          strictNumber(room.Children),

        ChildrenAges:
          stringValue(
            room.ChildrenAges,
          ),

        TotalRooms:
          strictNumber(
            room.TotalRooms,
          ),

        TotalRate:
          stringValue(
            room.TotalRate,
          ) ?? '0',

        BoardBasis:
          stringValue(
            room.BoardBasis,
          ),

        RoomDescription:
          stringValue(
            room.RoomDescription,
          ) ?? '',

        TermsAndConditions:
          stringValue(
            room.TermsAndConditions,
          ),

        CancellationPolicy: undefined,

        PayAtHotelFees: undefined,

        Refundable:
          stringValue(
            room.Refundable,
          ),

        Guests: {
          Guest: guestsList,
        },
      };
    });

  const booking:
    RizLiveBookingResponseBooking = {
    SearchSessionId:
      stringValue(
        bookingNode.SearchSessionId,
      ) ?? '',

    AgentRefNo:
      stringValue(
        bookingNode.AgentRefNo,
      ) ?? '',

    ArrivalDate:
      stringValue(
        bookingNode.ArrivalDate,
      ) ?? '',

    DepartureDate:
      stringValue(
        bookingNode.DepartureDate,
      ) ?? '',

    GuestNationality:
      stringValue(
        bookingNode.GuestNationality,
      ) ?? '',

    CountryCode:
      stringValue(
        bookingNode.CountryCode,
      ) ?? '',

    City:
      stringValue(
        bookingNode.City,
      ) ?? '',

    HotelId:
      stringValue(
        bookingNode.HotelId,
      ) ?? '',

    Name:
      stringValue(
        bookingNode.Name,
      ) ?? '',

    Address:
      stringValue(
        bookingNode.Address,
      ),

    Currency:
      stringValue(
        bookingNode.Currency,
      ) ?? '',

    RoomDetails: {
      RoomDetail:
        bookingRoomDetails,
    },
  };

  const bookingDetailsNode = record(
    root.BookingDetails ??
      root.bookingDetails,
  );

  const bookingDetails = {
    BookingId:
      stringValue(
        bookingDetailsNode.BookingId,
      ) ?? '',

    BookingCode:
      stringValue(
        bookingDetailsNode.BookingCode,
      ) ?? '',

    BookingStatus:
      stringValue(
        bookingDetailsNode.BookingStatus,
      ) ?? '',

    BookingPrice:
      stringValue(
        bookingDetailsNode.BookingPrice,
      ) ?? '',

    BookingCurrency:
      stringValue(
        bookingDetailsNode.BookingCurrency,
      ) ?? '',
  };

  return {
    BookingRequest: {
      Authentication: {
        AgentCode:
          stringValue(
            authenticationNode.AgentCode,
          ) ?? '',

        UserName:
          stringValue(
            authenticationNode.UserName,
          ) ?? '',
      },

      Booking: booking,
    },

    BookingDetails: {
      BookingId:
        bookingDetails.BookingId,

      BookingCode:
        bookingDetails.BookingCode,

      BookingStatus:
        bookingDetails.BookingStatus,

      BookingPrice:
        bookingDetails.BookingPrice,

      BookingCurrency:
        bookingDetails.BookingCurrency,
    },
  };
}
export function parseRizliveCancellationPolicyResponseXml(
  xml: string,
) {
  const document = parseXml(xml);

  const response = record(
    document.CancellationResponse ??
    document.CancellationPolicyResponse ??
    document,
  );

  return {
    error: stringValue(
      response.error ?? response.Error,
    ),

    raw: response,
  };
}


export interface RizliveCancellationPolicyParsed {
  CancellationInformations?: {
    CancellationInformation:
      | PreBookCancellationInformation
      | PreBookCancellationInformation[];

    Info?: string;
  };

  error?: string;
  raw: XmlRecord;
}

export function parseCancellationPolicyResponseXml(
  xml: string,
): RizliveCancellationPolicyParsed {
  const document = parseXml(xml);

  const response = record(
    document.CancellationPolicyResponse ??
      document.cancellationPolicyResponse ??
      document.Response ??
      document.response ??
      document,
  );

  const cancellationInformations =
    parseCancellationInformations(
      response.CancellationInformations ??
        response.cancellationInformations,
    );

  const errors = values(
    response.error ?? response.Error,
  )
    .map((value) => stringValue(value))
    .filter(
      (value): value is string =>
        Boolean(value),
    );

  return {
    CancellationInformations:
      cancellationInformations,

    error:
      errors.length > 0
        ? errors.join(',')
        : undefined,

    raw: document,
  };
}


export function extractRizliveXmlError(
  xml: string,
): string | undefined {
  try {
    const document = parseXml(xml);

    const response = record(
      document.HotelFindResponse ??
        document.hotelFindResponse ??
        document.Response ??
        document.response ??
        document.BookingResponse ??
        document.bookingResponse ??
        document.PreBookingResponse ??
        document.preBookingResponse ??
        document,
    );

    return stringValue(
      response.error ??
        response.Error,
    );
  } catch {
    return undefined;
  }
}

export function parseBookingDetailsResponseXml(
  xml: string,
) {
  const document = parseXml(xml);

  const response = record(
    document.GetBookingResponse ??
      document.getBookingResponse ??
      document,
  );

  const booking = record(
    response.Booking,
  );

  const hotelInfo = record(
    booking.HotelInfo,
  );

  const rateInfo = record(
    booking.RateInfo,
  );

  const roomInfo = record(
    booking.RoomInfo,
  );

  const cancellationPolicy = record(
    hotelInfo.CancellationPolicy,
  );

  return {
    booking: {
      BookingId:
        stringValue(booking.BookingId),

      CheckIn:
        stringValue(booking.CheckIn),

      CheckOut:
        stringValue(booking.CheckOut),

      Bookingdate:
        stringValue(booking.Bookingdate),

      BookingStatus:
        stringValue(booking.BookingStatus),

      BookingConfirmationNo:
        stringValue(
          booking.BookingConfirmationNo,
        ),

      HotelInfo: {
        HotelId:
          stringValue(hotelInfo.HotelId),

        HotelName:
          stringValue(hotelInfo.HotelName),

        HotelAddress:
          stringValue(hotelInfo.HotelAddress),

        HotelCity:
          stringValue(hotelInfo.HotelCity),

        HotelCountryCode:
          stringValue(
            hotelInfo.HotelCountryCode,
          ),

        Hoteldescription:
          stringValue(
            hotelInfo.Hoteldescription,
          ),

        Nationality:
          stringValue(
            hotelInfo.Nationality,
          ),

        LeaderFirstName:
          stringValue(
            hotelInfo.LeaderFirstName,
          ),

        LeaderLastName:
          stringValue(
            hotelInfo.LeaderLastName,
          ),

        CancellationPolicy:
          cancellationPolicy,
      },

      RateInfo:
        Object.keys(rateInfo).length > 0
          ? {
              CurrencyCode:
                stringValue(
                  rateInfo.CurrencyCode,
                ),

              TotalRate:
                numberOrText(
                  rateInfo.TotalRate,
                ),
            }
          : undefined,

      RoomInfo:
        Object.keys(roomInfo).length > 0
          ? {
              RoomType:
                stringValue(
                  roomInfo.RoomType,
                ),

              NoOfAdult:
                numberOrText(
                  roomInfo.NoOfAdult,
                ),

              NoOfChild:
                numberOrText(
                  roomInfo.NoOfChild,
                ),
            }
          : undefined,
    },

    raw: document,
  };
}

export function parseCancellationResponseXml(
  xml: string,
) {
  const document = parseXml(xml);

  const response = record(
    document.CancellationResponse ??
      document.cancellationResponse ??
      document.Response ??
      document.response ??
      document,
  );

  const errors = values(
    response.Error ??
      response.error,
  )
    .map((value) => stringValue(value))
    .filter(
      (value): value is string =>
        Boolean(value),
    );

  return {
    BookingId:
      stringValue(response.BookingId) ?? '',

    BookingCode:
      stringValue(response.BookingCode) ?? '',

    Status:
      stringValue(response.Status) ?? '',

    CancellationCharges:
      response.CancellationCharges === undefined
        ? undefined
        : numberOrText(
            response.CancellationCharges,
          ),

    Currency:
      stringValue(response.Currency),

    Error:
      errors.length > 0
        ? errors.join(',')
        : undefined,

    raw:
      document,
  };
}
export function parseRizliveCancellationPolicyAfterBookingResponseXml(
  xml: string,
) {
  const document = parseXml(xml);

  const response = record(
    document.GetCancellationPolicyAfterBookingResponse ??
      document.getCancellationPolicyAfterBookingResponse ??
      document,
  );

  const cancellationInformationsNode = record(
    response.CancellationInformations ??
      response.cancellationInformations,
  );

  const cancellationInformations = values(
    cancellationInformationsNode.CancellationInformation ??
      cancellationInformationsNode.cancellationInformation,
  ).map((item) => {
    const information = record(item);

    return {
      StartDate: stringValue(
        information.StartDate,
      ),

      EndDate: stringValue(
        information.EndDate,
      ),

      ChargeType: stringValue(
        information.ChargeType,
      ),

      ChargeAmount:
        information.ChargeAmount === undefined
          ? 0
          : Number(
              stringValue(
                information.ChargeAmount,
              ) ?? 0,
            ),

      Currency: stringValue(
        information.Currency,
      ),
    };
  });

  return {
    error: stringValue(
      response.error ??
        response.Error,
    ),

    cancellationInformations,
  };
}

export function parseRizliveHotelDetailsResponseXml(
  xml: string,
) {
  const document = parseXml(xml);

  const response = record(
    document.HotelDetailsResponse ??
      document.hotelDetailsResponse ??
      document,
  );

  const hotel = record(
    response.Hotels,
  );

  return {
    hotel: {
      HotelId: stringValue(hotel.HotelId),
      HotelName: stringValue(hotel.HotelName),
      Rating: stringValue(hotel.Rating),
      CityCode: stringValue(hotel.CityCode),
      City: stringValue(hotel.City),
      Country: stringValue(hotel.Country),
      CountryCode: stringValue(hotel.CountryCode),
      Location: stringValue(hotel.Location),
      Phone: stringValue(hotel.Phone),
      Telephone: stringValue(hotel.Telephone),
      Fax: stringValue(hotel.Fax),
      Email: stringValue(hotel.Email),
      Website: stringValue(hotel.Website),
      MainImage: stringValue(hotel.MainImage),
      Description: stringValue(hotel.Description),
      HotelAddress: stringValue(hotel.HotelAddress),
      Latitude: stringValue(hotel.Latitude),
      Longitude: stringValue(hotel.Longitude),
      HotelPostalCode:
        stringValue(
          hotel.HotelPostalCode,
        ),
      HotelAmenities:
        stringValue(
          hotel.HotelAmenities,
        ),
      RoomAmenities:
        stringValue(
          hotel.RoomAmenities,
        ),
    },

    raw: document,
  };
}

export function parseRizliveConfirmationDetailsResponseXml(
  xml: string,
) {
  const document = parseXml(xml);

  const response = record(
    document.HotelConfirmationResponse ??
      document.hotelConfirmationResponse ??
      document,
  );

  const confirmationDetails =
    record(
      response.ConfirmationDetails,
    );

  return {
    confirmationDetails: {
      ConfirmationStatus:
        stringValue(
          confirmationDetails.ConfirmationStatus,
        ),

      HotelConfirmationNo:
        stringValue(
          confirmationDetails.HotelConfirmationNo,
        ),

      ConfirmationNote:
        stringValue(
          confirmationDetails.ConfirmationNote,
        ),

      HotelTelephoneNo:
        stringValue(
          confirmationDetails.HotelTelephoneNo,
        ),

      HotelStaffName:
        stringValue(
          confirmationDetails.HotelStaffName,
        ),
    },

    raw: document,
  };
}
