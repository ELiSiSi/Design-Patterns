import type { HotelOffer } from "../ranking/ranking-strategy.js";
import type { RankingService } from "../shared/contracts/ranking-service.js";

export interface RetryOptions {
  readonly maxAttempts: number;
}

export class RetryRankingDecorator
  implements RankingService
{
  constructor(
    private readonly service: RankingService,
    private readonly options: RetryOptions,
  ) {}

  rank(offers: HotelOffer[]): HotelOffer[] {
    let lastError: unknown;

    for (
      let attempt = 1;
      attempt <= this.options.maxAttempts;
      attempt++
    ) {
      try {
        return this.service.rank(offers);
      } catch (error) {
        lastError = error;

        console.log(
          `[Ranking Retry] attempt=${attempt}`,
        );
      }
    }

    throw lastError;
  }
}