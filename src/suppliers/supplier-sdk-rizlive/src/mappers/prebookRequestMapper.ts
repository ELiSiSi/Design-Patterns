import type { PreBookRequest } from '@rehletna/contracts';

import type { EtgPrebookRequest, PreBookRoomDetail } from '../types.js';

export function mapPreBookRequestToRizLive(input: PreBookRequest): EtgPrebookRequest {
  const agentCode = getRequiredString(input.supplierData?.agentCode, 'agentCode');

  const userName = getRequiredString(input.supplierData?.userName, 'userName');

  const searchSessionId = getRequiredString(input.supplierData?.searchSessionId, 'searchSessionId');

  const bookingKey = getRequiredString(input.supplierData?.bookingKey, 'bookingKey');

  if (!input.rooms || input.rooms.length === 0) {
    throw new Error('At least one room is required for RizLive pre-booking');
  }

  const rates = input.price.amount.split('|').map((value) => value.trim());

  const roomDetails: PreBookRoomDetail[] = input.rooms.map((room, index) => ({
    Type: String(room.roomType ?? input.supplierData?.roomType ?? ''),

    BookingKey: bookingKey,

    Adults: room.adults,

    Children: room.children,

    ChildrenAges: room.childrenAges.length > 0 ? room.childrenAges.join(',') : undefined,

    TotalRooms: 1,

    TotalRate: rates[index] ?? rates[0] ?? input.price.amount,
  }));

  return {
    Authentication: {
      AgentCode: agentCode,
      UserName: userName,
    },

    PreBooking: {
      SearchSessionId: searchSessionId,

      ArrivalDate: formatRizLiveDate(input.checkIn),

      DepartureDate: formatRizLiveDate(input.checkOut),

      GuestNationality: input.customer?.nationality ?? '',

      CountryCode: String(input.supplierData?.destinationCountryCode ?? ''),

      City: String(
  input.supplierData?.cityId ??
  input.supplierData?.city ??
  '',
),

      HotelId: input.supplierHotelId,

      Name: String(input.supplierData?.hotelName ?? ''),

      Address: String(input.supplierData?.hotelAddress ?? ''),

      Currency: input.price.currency,

      RoomDetails: {
        RoomDetail: roomDetails,
      },
    },
  };
}

function formatRizLiveDate(date?: string): string {

  if (!date) {
    throw new Error(
      'Rizlive date is missing'
    );
  }


  if (date.includes('/')) {
    return date;
  }


  const [year, month, day] = date.split('-');


  if (!year || !month || !day) {
    throw new Error(
      `Invalid Rizlive date: ${date}`
    );
  }


  return `${day}/${month}/${year}`;
}

function getRequiredString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`RizLive ${fieldName} is required`);
  }

  return value;
}
