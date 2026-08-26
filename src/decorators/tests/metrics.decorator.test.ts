import { describe, expect, it, vi } from "vitest";

import { CheapestStrategy } from "../../ranking/cheapest.strategy.js";
import { HotelRankingService } from "../../ranking/ranking.service.js";
import { MetricsRankingDecorator } from "../metrics.decorator.js";

describe("MetricsRankingDecorator", () => {
  it("should preserve the ranking behavior", () => {
    const service = new HotelRankingService(
      new CheapestStrategy(),
    );

    const decoratedService =
      new MetricsRankingDecorator(service);

    const offers = [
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

    const result = decoratedService.rank(offers);

    expect(result[0]?.hotelId).toBe("2");
  });

  it("should log execution metrics", () => {
    const logSpy = vi
      .spyOn(console, "log")
      .mockImplementation(() => {});

    const service = new HotelRankingService(
      new CheapestStrategy(),
    );

    const decoratedService =
      new MetricsRankingDecorator(service);

    decoratedService.rank([
      {
        hotelId: "1",
        hotelName: "Hotel A",
        price: 100,
        currency: "USD",
        rating: 8,
      },
    ]);

    expect(logSpy).toHaveBeenCalledWith(
      expect.stringMatching(
        /^\[Ranking Metrics\] duration=\d+\.\d{2}ms$/,
      ),
    );

    logSpy.mockRestore();
  });
});