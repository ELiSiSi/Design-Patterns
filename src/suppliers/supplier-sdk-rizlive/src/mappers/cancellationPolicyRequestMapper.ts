import type {
  CancellationPolicyRequest,
} from '@rehletna/contracts';


export interface RizliveCancellationPolicyRoom {
  bookingKey: string;
  adults: number;
  children: number;
  childrenAges: number[];
  type: string;
}


export interface RizliveCancellationPolicyData {
  agentCode: string;
  userName: string;

  searchSessionId: string;
  arrivalDate: string;
  departureDate: string;

  hotelId: string;
  countryCode: string;
  city: string;
  guestNationality: string;
  currency: string;

  rooms: RizliveCancellationPolicyRoom[];
}


export interface RizliveCancellationPolicyRequestPayload {
  Authentication: {
    AgentCode: string;
    UserName: string;
  };

  SearchSessionId: string;
  ArrivalDate: string;
  DepartureDate: string;

  HotelId: string;
  CountryCode: string;
  City: string;
  GuestNationality: string;
  Currency: string;

  RoomDetails: {
    RoomDetail: Array<{
      BookingKey: string;
      Adults: number;
      Children: number;
      ChildrenAges?: string;
      Type: string;
    }>;
  };
}


export function mapCancellationPolicyRequestToRizLive(
  _input: CancellationPolicyRequest,
  supplierData: RizliveCancellationPolicyData,
): RizliveCancellationPolicyRequestPayload {

  if (!supplierData.searchSessionId) {
    throw new Error(
      'RizLive cancellation policy searchSessionId is required',
    );
  }


  if (!supplierData.arrivalDate) {
    throw new Error(
      'RizLive cancellation policy arrivalDate is required',
    );
  }


  if (!supplierData.departureDate) {
    throw new Error(
      'RizLive cancellation policy departureDate is required',
    );
  }


  if (!supplierData.hotelId) {
    throw new Error(
      'RizLive cancellation policy hotelId is required',
    );
  }


  if (!supplierData.rooms.length) {
    throw new Error(
      'At least one room is required for RizLive cancellation policy',
    );
  }


  return {

    Authentication: {
      AgentCode: supplierData.agentCode,
      UserName: supplierData.userName,
    },


    SearchSessionId:
      supplierData.searchSessionId,


    ArrivalDate:
      formatRizLiveDate(
        supplierData.arrivalDate,
      ),


    DepartureDate:
      formatRizLiveDate(
        supplierData.departureDate,
      ),


    HotelId:
      supplierData.hotelId,


    CountryCode:
      supplierData.countryCode,


    City:
      supplierData.city,


    GuestNationality:
      supplierData.guestNationality,


    Currency:
      supplierData.currency,


    RoomDetails: {

      RoomDetail:
        supplierData.rooms.map((room) => ({

          BookingKey:
            room.bookingKey,


          Adults:
            room.adults,


          Children:
            room.children,


          ChildrenAges:
            room.childrenAges.length > 0
              ? room.childrenAges.join(',')
              : undefined,


          Type:
            room.type,

        })),

    },

  };
}



function formatRizLiveDate(
  date: string,
): string {

  if (date.includes('/')) {
    return date;
  }


  const [year, month, day] =
    date.split('-');


  if (!year || !month || !day) {
    throw new Error(
      `Invalid RizLive date: ${date}`,
    );
  }


  return `${day}/${month}/${year}`;
}