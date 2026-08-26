import type {
  HotelDetailsResponse,
} from '@rehletna/contracts';

export interface RizliveHotelDetailsRequestPayload {
  Authentication: {
    AgentCode: string;
    UserName: string;
  };

  Hotels: {
    HotelId: string;
  };
}

export function mapHotelDetailsRequestToRizlive(
  input: {
    hotelId: string;
  },
  supplierData: {
    agentCode: string;
    userName: string;
  },
): RizliveHotelDetailsRequestPayload {
  if (!input.hotelId) {
    throw new Error(
      'RizLive hotelId is required.',
    );
  }

  return {
    Authentication: {
      AgentCode: supplierData.agentCode,
      UserName: supplierData.userName,
    },

    Hotels: {
      HotelId: input.hotelId,
    },
  };
}

export function mapHotelDetailsResponseFromRizlive(
  input: any,
  partnerOrderId: string,
): HotelDetailsResponse {
  const hotel = input.hotel ?? {};

  return {
    supplierCode: 'RIZLIVE',

    partnerOrderId,

    supplierHotelId:
      typeof hotel.HotelId === 'string'
        ? hotel.HotelId
        : undefined,

    hotel: {
      hotelId:
        typeof hotel.HotelId === 'string'
          ? hotel.HotelId
          : undefined,

      name:
        typeof hotel.HotelName === 'string'
          ? hotel.HotelName
          : undefined,

      rating:
        hotel.Rating !== undefined
          ? Number(hotel.Rating)
          : undefined,

      cityCode:
        typeof hotel.CityCode === 'string'
          ? hotel.CityCode
          : undefined,

      city:
        typeof hotel.City === 'string'
          ? hotel.City
          : undefined,

      country:
        typeof hotel.Country === 'string'
          ? hotel.Country
          : undefined,

      countryCode:
        typeof hotel.CountryCode === 'string'
          ? hotel.CountryCode
          : undefined,

      location:
        typeof hotel.Location === 'string'
          ? hotel.Location
          : undefined,

      phone:
        typeof hotel.Phone === 'string'
          ? hotel.Phone
          : undefined,

      telephone:
        typeof hotel.Telephone === 'string'
          ? hotel.Telephone
          : undefined,

      fax:
        typeof hotel.Fax === 'string'
          ? hotel.Fax
          : undefined,

      email:
        typeof hotel.Email === 'string'
          ? hotel.Email
          : undefined,

      website:
        typeof hotel.Website === 'string'
          ? hotel.Website
          : undefined,

      mainImage:
        typeof hotel.MainImage === 'string'
          ? hotel.MainImage
          : undefined,

      description:
        typeof hotel.Description === 'string'
          ? hotel.Description
          : undefined,

      address:
        typeof hotel.HotelAddress === 'string'
          ? hotel.HotelAddress
          : undefined,

      latitude:
        hotel.Latitude !== undefined
          ? Number(hotel.Latitude)
          : undefined,

      longitude:
        hotel.Longitude !== undefined
          ? Number(hotel.Longitude)
          : undefined,

      postalCode:
        typeof hotel.HotelPostalCode ===
        'string'
          ? hotel.HotelPostalCode
          : undefined,

      hotelAmenities:
        typeof hotel.HotelAmenities === 'string'
          ? hotel.HotelAmenities
          : undefined,

      roomAmenities:
        typeof hotel.RoomAmenities === 'string'
          ? hotel.RoomAmenities
          : undefined,
    },

    supplierData: {
      raw: input.raw,
    },
  };
}