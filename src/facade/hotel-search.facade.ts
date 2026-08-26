import type {
  HotelSearchRequest,
  HotelOffer,
  HotelSupplier,
} from "../contracts/hotel-supplier.js";

import type { RankingService } from "../shared/contracts/ranking-service.js";
import type { Cache } from "../shared/contracts/cache.js";
import type { HotelSearchService } from "../shared/contracts/hotel-search.js";

export class HotelSearchFacade
  implements HotelSearchService
{
  constructor(
    private readonly supplier: HotelSupplier,
    private readonly rankingService: RankingService,
    private readonly cache: Cache,
  ) {}

  async search(
    request: HotelSearchRequest,
  ): Promise<HotelOffer[]> {
    const cacheKey = this.buildCacheKey(request);

    const cached =
      await this.cache.get<HotelOffer[]>(cacheKey);

    if (cached) {
      return cached;
    }

    const offers =
      await this.supplier.search(request);

    const ranked =
      this.rankingService.rank(offers);

    await this.cache.set(
      cacheKey,
      ranked,
      60,
    );

    return ranked;
  }

  private buildCacheKey(
    request: HotelSearchRequest,
  ): string {
    return [
      request.destination,
      request.checkIn,
      request.checkOut,
      request.adults,
    ].join(":");
  }
}