import type { HotelOffer } from "../ranking/ranking-strategy.js";
import type { RankingService } from "../shared/contracts/ranking-service.js";

export class LoggingRankingDecorator
  implements RankingService
{
  constructor(
    private readonly service: RankingService,
  ) {}

  rank(offers: HotelOffer[]): HotelOffer[] {
    console.log(
      `[Ranking] received ${offers.length} offers`,
    );

    const result = this.service.rank(offers);

    console.log(
      `[Ranking] returned ${result.length} offers`,
    );

    return result;
  }
}