import { describe, expect, it, vi } from "vitest";

import { CheapestStrategy } from "../../ranking/cheapest.strategy.js";
import { HotelRankingService } from "../../ranking/ranking.service.js";
import { LoggingRankingDecorator } from "../logging.decorator.js";

describe("LoggingRankingDecorator", () => {
  it("should preserve the ranking behavior", () => {
    const service = new HotelRankingService(
      new CheapestStrategy(),
    );

    const decoratedService =
      new LoggingRankingDecorator(service);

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

  it("should log before and after ranking", () => {
    const logSpy = vi
      .spyOn(console, "log")
      .mockImplementation(() => {});

    const service = new HotelRankingService(
      new CheapestStrategy(),
    );

    const decoratedService =
      new LoggingRankingDecorator(service);

    decoratedService.rank([
      {
        hotelId: "1",
        hotelName: "Hotel A",
        price: 200,
        currency: "USD",
        rating: 8,
      },
    ]);

    expect(logSpy).toHaveBeenCalledWith(
      "[Ranking] received 1 offers",
    );

    expect(logSpy).toHaveBeenCalledWith(
      "[Ranking] returned 1 offers",
    );

    logSpy.mockRestore();
  });
});