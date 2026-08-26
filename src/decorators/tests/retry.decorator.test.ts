import { describe, expect, it, vi } from "vitest";

import type { HotelOffer } from "../../ranking/ranking-strategy.js";
import type { RankingService } from "../../shared/contracts/ranking-service.js";
import { RetryRankingDecorator } from "../retry.decorator.js";

const offers: HotelOffer[] = [
  {
    hotelId: "1",
    hotelName: "Hotel A",
    price: 100,
    currency: "USD",
    rating: 8,
  },
];

describe("RetryRankingDecorator", () => {
  it("should retry when the wrapped service fails", () => {
    const service: RankingService = {
      rank: vi
        .fn()
        .mockImplementationOnce(() => {
          throw new Error("Temporary failure");
        })
        .mockReturnValueOnce(offers),
    };

    const decoratedService =
      new RetryRankingDecorator(service, {
        maxAttempts: 2,
      });

    const result = decoratedService.rank(offers);

    expect(result).toEqual(offers);
    expect(service.rank).toHaveBeenCalledTimes(2);
  });

  it("should throw after all attempts fail", () => {
    const service: RankingService = {
      rank: vi.fn(() => {
        throw new Error("Permanent failure");
      }),
    };

    const decoratedService =
      new RetryRankingDecorator(service, {
        maxAttempts: 3,
      });

    expect(() =>
      decoratedService.rank(offers),
    ).toThrow("Permanent failure");

    expect(service.rank).toHaveBeenCalledTimes(3);
  });
});