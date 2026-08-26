import {
  describe,
  expect,
  it,
} from "vitest";

import { HotelSearchFacade } from "../hotel-search.facade.js";
import { MemoryCache } from "../../shared/memory-cache.js";

import type {
  HotelSupplier,
} from "../../contracts/hotel-supplier.js";

import type {
  RankingService,
} from "../../shared/contracts/ranking-service.js";

describe("HotelSearchFacade", () => {
  it("should search, rank, cache, and return results", async () => {
    let searchCalls = 0;

    const supplier: HotelSupplier = {
      async search() {
        searchCalls++;

        return [
          {
            hotelId: "2",
            hotelName: "Hotel B",
            price: 100,
            currency: "USD",
            rating: 7,
          },
          {
            hotelId: "1",
            hotelName: "Hotel A",
            price: 200,
            currency: "USD",
            rating: 8,
          },
        ];
      },
    };

    const rankingService: RankingService = {
      rank(offers) {
        return [...offers].sort(
          (a, b) => a.price - b.price,
        );
      },
    };

    const facade =
      new HotelSearchFacade(
        supplier,
        rankingService,
        new MemoryCache(),
      );

    const request = {
      destination: "Dubai",
      checkIn: "2026-09-01",
      checkOut: "2026-09-05",
      adults: 2,
    };

    const firstResult =
      await facade.search(request);

    const secondResult =
      await facade.search(request);

    expect(firstResult[0]?.hotelId).toBe("2");
    expect(secondResult[0]?.hotelId).toBe("2");

    expect(searchCalls).toBe(1);
  });
});