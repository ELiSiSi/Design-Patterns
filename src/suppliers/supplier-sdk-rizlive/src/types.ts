export interface EtgEnvelope<T = unknown> {
  status?: 'ok' | 'error';
  data?: T;
  error?: string;
  debug?: {
    request_id?: string;
  };
}

export interface Authentication {
  AgentCode: string;
  UserName: string;
}

export interface RoomItem {
  Type: string;
  NoOfAdults: number;
  NoOfChilds?: number;

  ChildrenAges?: {
    ChildAge: number[];
  };
}

export interface DetailBooking {
  ArrivalDate: string;
  DepartureDate: string;
  CountryCode: string;
  City: number;

  HotelIDs?: {
    Int: number[];
  };

  HotelRatings?: {
    HotelRating: number[];
  };

  GuestNationality: string;

  Rooms: {
    Room: RoomItem[];
  };
}

export interface EtgRegionSearchRequest {
  Authentication: Authentication;
  Booking: DetailBooking;
}

export interface CancellationPolicy {
  Refundable: 'Yes' | 'No' | string;
  TillDate?: string;
}

export interface Fee {
  type: string;
  description: string;
  amounttype: string;
  currency: string;
  amount: number | string;
}

export interface PayAtHotelFees {
  Fee: Fee | Fee[];
}

export interface RoomDetail {
  Type: string;
  BookingKey: string;

  Adults: number | string;
  Children?: number | string;
  ChildrenAges?: string;

  TotalRooms: number | string;
  TotalRate: number | string;

  BoardBasis: string;
  RoomDescription: string;

  CancellationPolicy?: CancellationPolicy;
  TermsAndConditions?: string;

  PayAtHotelFees?: PayAtHotelFees;
}

export interface EtgSearchHotel {
  Id: number | string;
  Name: string;
  Rating: number | string;

  City?: number | string;
  CountryCode?: string;

  ThumbImages?: string;

  Price: number | string;

  Hotelwiseroomcount?: number | string;

  RoomDetails: {
    RoomDetail: RoomDetail | RoomDetail[];
  };
}

export interface EtgRate {
  SearchSessionId?: string;

  ArrivalDate?: string;
  DepartureDate?: string;

  Currency?: string;
  GuestNationality?: string;

  Hotels?: {
    Hotel: EtgSearchHotel | EtgSearchHotel[];
  };

  error?: string;

  metadata?: Record<string, unknown>;
}

// Prebooking

export interface PreBookCancellationInformation {
  StartDate?: string;
  EndDate?: string;
  ChargeType?: string;
  ChargeAmount?: number | string;
  Currency?: string;
}

export interface PreBookCancellationInformations {
  CancellationInformation: PreBookCancellationInformation | PreBookCancellationInformation[];

  Info?: string;
}

export interface PreBookRoomDetail {
  Type?: string;
  BookingKey: string;

  Adults?: number | string;
  Children?: number | string;
  ChildrenAges?: string | number[];

  TotalRooms?: number | string;
  TotalRate?: number | string;

  TermsAndConditions?: string;

  PayAtHotelFees?: {
    Fee:
      | {
          type?: string;
          description?: string;
          amounttype?: string;
          currency?: string;
          amount?: number | string;
        }
      | Array<{
          type?: string;
          description?: string;
          amounttype?: string;
          currency?: string;
          amount?: number | string;
        }>;
  };
}

export interface PreBookDetailsRequest {
  SearchSessionId?: string;

  ArrivalDate?: string;
  DepartureDate?: string;

  GuestNationality?: string;
  CountryCode?: string;

  City?: number | string;
  HotelId?: number | string;

  Name?: string;
  Address?: string;

  Currency?: string;

  RoomDetails?: {
    RoomDetail: PreBookRoomDetail | PreBookRoomDetail[];
  };

  CancellationInformations?: PreBookCancellationInformations;
}

export interface EtgPrebookRequest {
  Authentication: Authentication;
  PreBooking: PreBookDetailsRequest;
}

export interface PreBookingDetails {
  Status?: string | boolean;

  BookingBeforePrice: number | string;
  BookingAfterPrice: number | string;
  Difference: number | string;

  AgentBalance?: number | string;
  AgentCurrency?: string;
}

export interface EtgPrebookResponse {
  PreBookingResponse?: {
    PreBookingRequest?: {
      Authentication?: Authentication;

      PreBooking?: PreBookDetailsRequest;
    };

    PreBookingDetails?: PreBookingDetails;
  };

  error?: string;
}

// booking

export interface RizLiveBookingAuthentication {
  AgentCode: string;
  UserName: string;
}

export interface RizLiveBookingGuest {
  Salutation: string;
  FirstName: string;
  LastName: string;
  IsChild: 0 | 1;
  Age?: number;
}

export interface RizLiveBookingRoomDetail {
  Type: string;
  BookingKey: string;

  Adults: number;
  Children: number;
  ChildrenAges?: string;

  TotalRooms: number;
  TotalRate: string;

  Guests: {
    Guest: RizLiveBookingGuest[];
  };
}

export interface RizLiveBooking {
  SearchSessionId: string;
  AgentRefNo: string;

  ArrivalDate: string;
  DepartureDate: string;

  GuestNationality: string;
  CountryCode: string;
  City: string;

  HotelId: string;
  Name: string;
  Address?: string;
  Currency: string;

  RoomDetails: {
    RoomDetail: RizLiveBookingRoomDetail[];
  };
}

export interface BookHotelRequest {
  Authentication: RizLiveBookingAuthentication;
  Booking: RizLiveBooking;
}

// booking response

export interface RizLiveBookingResponseRoomDetail extends RizLiveBookingRoomDetail {
  BoardBasis?: string;
  Refundable?: 'Yes' | 'No' | string;
}

export interface RizLiveBookingResponseBooking extends Omit<RizLiveBooking, 'RoomDetails'> {
  RoomDetails: {
    RoomDetail: RizLiveBookingResponseRoomDetail[];
  };
}

export interface RizLiveBookingRequestEcho {
  Authentication: RizLiveBookingAuthentication;
  Booking: RizLiveBookingResponseBooking;
}

export interface RizLiveBookingDetails {
  BookingId: string;
  BookingCode: string;
  BookingStatus: string;
  BookingPrice: string;
  BookingCurrency: string;
}

export interface BookHotelResponse {
  BookingRequest: RizLiveBookingRequestEcho;
  BookingDetails: RizLiveBookingDetails;
}

export interface RizliveCancellationPolicyRequest {
  searchSessionId: string;
  arrivalDate: string;
  departureDate: string;
  hotelId: string;
  countryCode: string;
  city: string;
  guestNationality: string;
  currency: string;

  roomDetails: {
    bookingKey: string;
    adults: number;
    children: number;
    childrenAges: number[];
    type?: string;
  }[];
}


export interface RizliveCancellationPolicyResponse {
  cancellationInformations: {
    startDate: string;
    endDate: string;
    chargeType: string;
    chargeAmount: string;
    currency: string;
  }[];

  info?: string;
}