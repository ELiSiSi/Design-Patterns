import type {
  HotelOffer,
  RankingStrategy,
} from "./ranking-strategy.js";

export class CheapestStrategy
  implements RankingStrategy
{
  rank(offers: HotelOffer[]): HotelOffer[] {
    return [...offers].sort(
      (a, b) => a.price - b.price,
    );
  }
}