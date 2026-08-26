import type {
  HotelOffer,
  HotelSearchRequest,
} from "../../contracts/hotel-supplier.js";

export interface HotelSearchService {
  search(
    request: HotelSearchRequest,
  ): Promise<HotelOffer[]>;
}