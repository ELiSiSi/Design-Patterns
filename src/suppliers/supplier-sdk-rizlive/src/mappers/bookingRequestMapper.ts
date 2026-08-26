import type { BookingRequest } from '@rehletna/contracts';

import type {
  BookHotelRequest,
  RizLiveBookingGuest,
  RizLiveBookingRoomDetail,
} from '../types.js';

export function mapBookingRequestToRizLive(
  input: BookingRequest,
): BookHotelRequest {
  const agentCode = getRequiredString(
    input.supplierData?.agentCode,
    'agentCode',
  );

  const userName = getRequiredString(
    input.supplierData?.userName,
    'userName',
  );

  const searchSessionId = getRequiredString(
    input.supplierData?.searchSessionId,
    'searchSessionId',
  );

  const bookingKey = getRequiredString(
    input.supplierData?.bookingKey,
    'bookingKey',
  );

  const cityId =
    input.supplierData?.cityId ??
    input.supplierData?.city;

  const countryCode =
    input.supplierData?.countryCode ??
    input.supplierData?.destinationCountryCode ??
    input.customer.countryCode;

  const hotelName =
    input.supplierData?.hotelName ??
    input.supplierData?.name ??
    '';

  const hotelAddress =
    input.supplierData?.hotelAddress ??
    input.supplierData?.address ??
    '';

  return {
    Authentication: {
      AgentCode: agentCode,
      UserName: userName,
    },

    Booking: {
      SearchSessionId: searchSessionId,

      AgentRefNo: input.partnerOrderId,

      ArrivalDate: formatRizLiveDate(input.checkIn),

      DepartureDate: formatRizLiveDate(input.checkOut),

      GuestNationality:
        input.customer.countryCode ?? '',

      CountryCode: String(countryCode ?? ''),

      City: String(cityId ?? ''),

      HotelId: input.supplierHotelId,

      Name: String(hotelName),

      Address: String(hotelAddress),

      Currency: input.payment.price.currency,

      RoomDetails: {
        RoomDetail: input.rooms.map(
          (room): RizLiveBookingRoomDetail => {
            const childGuests = room.guests.filter(
              (guest) => guest.isChild,
            );

            const childrenAges = childGuests.map(
              (guest) => {
                if (guest.age == null) {
                  throw new Error(
                    'Child age is required for RizLive booking',
                  );
                }

                return guest.age;
              },
            );

            const guests: RizLiveBookingGuest[] =
              room.guests.map((guest) => ({
                Salutation: guest.title ?? 'Mr',

                FirstName: guest.firstName,

                LastName: guest.lastName,

                IsChild: guest.isChild ? 1 : 0,

                ...(guest.isChild && guest.age != null
                  ? { Age: guest.age }
                  : {}),
              }));

            return {
              Type: String(
                (room as any).roomType ??
                  (room as any).roomCode ??
                  input.supplierData?.roomType ??
                  '',
              ),

              BookingKey: bookingKey,

              Adults: room.guests.filter(
                (guest) => !guest.isChild,
              ).length,

              Children: childGuests.length,

              ChildrenAges:
                childrenAges.length > 0
                  ? childrenAges.join(',')
                  : undefined,

              TotalRooms: 1,

              TotalRate: String(
                input.payment.price.amount,
              ),

              Guests: {
                Guest: guests,
              },
            };
          },
        ),
      },
    },
  };
}

function formatRizLiveDate(date:string):string {

  if (!date) {
    throw new Error('Rizlive booking date is missing');
  }

  if (date.includes('/')) {
    return date;
  }

  const [year, month, day] = date.split('-');

  if (!year || !month || !day) {
    throw new Error(
      `Invalid date format: ${date}`
    );
  }

  return `${day}/${month}/${year}`;
}

function getRequiredString(
  value: unknown,
  fieldName: string,
): string {
  if (
    typeof value !== 'string' ||
    value.trim() === ''
  ) {
    throw new Error(
      `RizLive ${fieldName} is required`,
    );
  }

  return value;
}