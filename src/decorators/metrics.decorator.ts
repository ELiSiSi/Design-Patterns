import type { HotelOffer } from "../ranking/ranking-strategy.js";
import type { RankingService } from "../shared/contracts/ranking-service.js";

export class MetricsRankingDecorator
  implements RankingService
{
  constructor(
    private readonly service: RankingService,
  ) {}

  rank(offers: HotelOffer[]): HotelOffer[] {
    const start = performance.now();

    try {
      return this.service.rank(offers);
    } finally {
      const duration = performance.now() - start;

      console.log(
        `[Ranking Metrics] duration=${duration.toFixed(2)}ms`,
      );
    }
  }
}