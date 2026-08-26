import type { HotelOffer } from "../contracts/hotel-supplier.js";

export type { HotelOffer } from "../contracts/hotel-supplier.js";

export interface RankingStrategy {
  rank(offers: HotelOffer[]): HotelOffer[];
}