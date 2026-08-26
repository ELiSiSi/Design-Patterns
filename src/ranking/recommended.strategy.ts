import type {
  HotelOffer,
  RankingStrategy,
} from "./ranking-strategy.js";

export class RecommendedStrategy
  implements RankingStrategy
{
  rank(offers: HotelOffer[]): HotelOffer[] {
    return [...offers].sort((a, b) => {
      const scoreA = a.rating * 10 - a.price * 0.1;
      const scoreB = b.rating * 10 - b.price * 0.1;

      return scoreB - scoreA;
    });
  }
}