import {
  isCanonicalBoardType,
  SupplierApiError,
  type CanonicalBoardType,
  type CanonicalHotelSearchResult,
} from '@rehletna/contracts';

import type { EtgRate, EtgSearchHotel, RoomDetail } from '../types.js';

const SUPPLIER_CODE = 'RIZLIVE';

function toArray<T>(value: T | T[] | undefined): T[] {
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

function toNumber(value: number | string): number {
  const num =
    typeof value === 'number'
      ? value
      : Number.parseFloat(String(value ?? ''));

  return Number.isFinite(num) ? num : 0;
}

function selectRoom(hotel: EtgSearchHotel): RoomDetail | null {
  const rooms = toArray(hotel.RoomDetails?.RoomDetail).filter((room) => {
    const price = toNumber(room.TotalRate);
    return price > 0;
  });

  if (rooms.length === 0) {
    return null;
  }

  rooms.sort((a, b) => toNumber(a.TotalRate) - toNumber(b.TotalRate));

  return rooms[0] ?? null;
}

function parseBoardType(
  value: string | undefined,
): CanonicalBoardType | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();

  const mapping: Record<string, CanonicalBoardType> = {
    'room only': 'RO',
    'room-only': 'RO',
    ro: 'RO',

    'bed and breakfast': 'BB',
    'bed-&-breakfast': 'BB',
    bb: 'BB',

    'half board': 'HB',
    hb: 'HB',

    'full board': 'FB',
    fb: 'FB',

    'all inclusive': 'AI',
    ai: 'AI',
  };

  if (mapping[normalized]) {
    return mapping[normalized];
  }

  return isCanonicalBoardType(value) ? value : undefined;
}

export interface SupplierHotelContentResolver {
  resolveBatch(params: {
    supplierCode: string;
    supplierHotelIds: string[];
    language: string;
  }): Promise<Record<string, SupplierHotelContent>>;
}

export interface SupplierHotelContent {
  name?: string;
  cityName?: string;
  countryCode?: string;
  starRating?: number;
  latitude?: number;
  longitude?: number;
  isClosed?: boolean;
  isDeleted?: boolean;
}

export interface RizliveSupplierContext {

  cityId?: string | number;


  countryCode?: string;
}

export async function mapResponse(
  rate: EtgRate,
  contentResolver: SupplierHotelContentResolver,
  language: string,
  supplierContext?: RizliveSupplierContext,
): Promise<CanonicalHotelSearchResult[]> {
  const hotels = toArray(rate.Hotels?.Hotel);

  if (!rate.Currency) {
    throw new SupplierApiError(
      SUPPLIER_CODE,
      'MISSING_CURRENCY',
      'Rizlive response missing Currency',
      false,
    );
  }

  const currency = String(rate.Currency).trim();

  const supplierHotelIds = hotels.map((hotel) => String(hotel.Id));

  const contentMap = await contentResolver.resolveBatch({
    supplierCode: SUPPLIER_CODE,
    supplierHotelIds,
    language,
  });

  const results: CanonicalHotelSearchResult[] = [];

  for (const hotel of hotels) {
    const supplierHotelId = String(hotel.Id);

    const content = contentMap[supplierHotelId];

    if (content?.isClosed || content?.isDeleted) {
      continue;
    }

    const hotelName =
      content?.name?.trim() ||
      hotel.Name?.trim() ||
      `Rizlive Hotel ${supplierHotelId}`;

    const city =
      content?.cityName?.trim() ||
      (hotel.City !== undefined
        ? String(hotel.City)
        : undefined);

    const country =
      content?.countryCode?.trim().toUpperCase() ||
      hotel.CountryCode?.trim().toUpperCase();

    const room = selectRoom(hotel);

    if (!room) {
      continue;
    }

    const roomPrice = toNumber(room.TotalRate);
    const hotelPrice = toNumber(hotel.Price);

    const finalPrice = roomPrice > 0 ? roomPrice : hotelPrice;

    if (!(finalPrice > 0)) {
      continue;
    }

    const resolvedCountryCode =
      supplierContext?.countryCode?.trim().toUpperCase() ||
      country;

    results.push({
      supplierCode: SUPPLIER_CODE,

      supplierHotelId,

      name: hotelName,

      available: true,

      vendorData: {
        searchSessionId: rate.SearchSessionId,

        bookingKey: room.BookingKey,

        hotelId: supplierHotelId,

        name: hotelName,

        city,


        cityId: supplierContext?.cityId,

        countryCode: resolvedCountryCode,

        currency,

        roomType: room.Type,

        totalRate: finalPrice,

        adults: room.Adults,

        children: room.Children,

        childrenAges: room.ChildrenAges,

        totalRooms: room.TotalRooms ?? 1,

        arrivalDate: rate.ArrivalDate,

        departureDate: rate.DepartureDate,

        guestNationality: rate.GuestNationality,
      },

      stars:
        content?.starRating ??
        toNumber(hotel.Rating),

      boardType: parseBoardType(room.BoardBasis),

      price: {
        amount: finalPrice,
        currency,
      },

      cancellationPolicy: room.CancellationPolicy
        ? JSON.stringify(room.CancellationPolicy)
        : undefined,

      city,

      country,
    });
  }

  return results;
}