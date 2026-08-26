import { describe, expect, it } from "vitest";

import { CheapestStrategy } from "../cheapest.strategy.js";
import { RecommendedStrategy } from "../recommended.strategy.js";
import { HotelRankingService } from "../ranking.service.js";

import type { HotelOffer } from "../ranking-strategy.js";

const offers: HotelOffer[] = [
  {
    hotelId: "1",
    hotelName: "Hotel A",
    price: 200,
    currency: "USD",
    rating: 8,
  },
  {
    hotelId: "2",
    hotelName: "Hotel B",
    price: 100,
    currency: "USD",
    rating: 7,
  },
];

describe("Hotel Ranking Strategy", () => {
  it("should rank by cheapest price", () => {
    const service = new HotelRankingService(
      new CheapestStrategy(),
    );

    const result = service.rank(offers);

    expect(result[0]?.hotelId).toBe("2");
  });

  it("should support another ranking strategy", () => {
    const service = new HotelRankingService(
      new RecommendedStrategy(),
    );

    const result = service.rank(offers);

    expect(result).toHaveLength(2);
  });
});