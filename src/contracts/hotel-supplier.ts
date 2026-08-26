export interface HotelSearchRequest {
  destination: string;
  checkIn: string;
  checkOut: string;
  adults: number;
}

export interface HotelOffer {
  hotelId: string;
  hotelName: string;
  price: number;
  currency: string;
  rating: number;
}

export interface HotelSupplier {
  search(
    request: HotelSearchRequest,
  ): Promise<HotelOffer[]>;
}