import type {
  HotelOffer,
  RankingStrategy,
} from "./ranking-strategy.js";

import type {
  RankingService,
} from "../shared/contracts/ranking-service.js";

export class HotelRankingService implements RankingService {
  constructor(
    private readonly strategy: RankingStrategy,
  ) {}

  rank(offers: HotelOffer[]): HotelOffer[] {
    return this.strategy.rank(offers);
  }
}