import type { HotelOffer } from "../../ranking/ranking-strategy.js";

export interface RankingService {
  rank(offers: HotelOffer[]): HotelOffer[];
}