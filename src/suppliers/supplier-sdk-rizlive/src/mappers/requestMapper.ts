import type { CanonicalHotelSearchRequest } from '@rehletna/contracts';
import type { EtgRegionSearchRequest, RoomItem } from '../types.js';

export interface RequestMapperOptions {
  agentCode: string;
  username: string;
  countryCode: string;
  roomType: string;
}

function toRizliveDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');

  if (!year || !month || !day) {
    throw new Error(
      `Invalid ISO date passed to Rizlive request mapper: "${isoDate}"`,
    );
  }

  return `${day}/${month}/${year}`;
}
export function mapRequest(
  canonical: CanonicalHotelSearchRequest,
  cityId: number,
  options: RequestMapperOptions,
  supplierHotelIds?: readonly string[],
): EtgRegionSearchRequest {
  const hotelIds = supplierHotelIds?.map((hotelId) => {
    const parsedHotelId = Number.parseInt(hotelId, 10);

    if (
      !Number.isSafeInteger(parsedHotelId) ||
      String(parsedHotelId) !== hotelId.trim()
    ) {
      throw new Error(`Invalid Rizlive hotel id: "${hotelId}"`);
    }

    return parsedHotelId;
  });

  const searchByHotelId = Boolean(hotelIds && hotelIds.length > 0);

  const rooms: RoomItem[] = canonical.rooms.map((room) => {
    const children = room.children ?? [];

    const roomItem: RoomItem = {
      Type: options.roomType,
      NoOfAdults: room.adults,
      NoOfChilds: children.length,
    };

    if (children.length > 0) {
      roomItem.ChildrenAges = {
        ChildAge: children,
      };
    }

    return roomItem;
  });

  return {
    Authentication: {
      AgentCode: options.agentCode,
      UserName: options.username,
    },

    Booking: {
      ArrivalDate: toRizliveDate(canonical.checkIn),
      DepartureDate: toRizliveDate(canonical.checkOut),
      CountryCode: options.countryCode.toUpperCase(),
      City: cityId,

      ...(searchByHotelId
        ? {
            HotelIDs: {
              Int: hotelIds!,
            },
          }
        : {
            HotelRatings: {
              HotelRating: [1, 2, 3, 4, 5],
            },
          }),

      GuestNationality: canonical.nationality.toUpperCase(),

      Rooms: {
        Room: rooms,
      },
    },
  };
}