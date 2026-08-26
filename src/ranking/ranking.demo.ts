import { CheapestStrategy } from "./cheapest.strategy.js";
import { HotelRankingService } from "./ranking.service.js";
import { LoggingRankingDecorator } from "../decorators/logging.decorator.js";
import { MetricsRankingDecorator } from "../decorators/metrics.decorator.js";
import { RetryRankingDecorator } from "../decorators/retry.decorator.js";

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

const rankingService = new HotelRankingService(
  new CheapestStrategy(),
);

const decoratedRankingService =
  new RetryRankingDecorator(
    new MetricsRankingDecorator(
      new LoggingRankingDecorator(
        rankingService,
      ),
    ),
    {
      maxAttempts: 3,
    },
  );

const result = decoratedRankingService.rank(offers);

console.log("Final ranking:", result);