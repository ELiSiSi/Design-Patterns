import { SupplierFactory } from "../patterns/factory/supplier.factory.js";

import { CheapestStrategy } from "../ranking/cheapest.strategy.js";
import { HotelRankingService } from "../ranking/ranking.service.js";

import { LoggingRankingDecorator } from "../decorators/logging.decorator.js";
import { MetricsRankingDecorator } from "../decorators/metrics.decorator.js";
import { RetryRankingDecorator } from "../decorators/retry.decorator.js";

import { HotelSearchFacade } from "../facade/hotel-search.facade.js";

import { AuthorizationHotelSearchProxy } from "../proxy/hotel-search.proxy.js";

import { MemoryCache } from "../shared/memory-cache.js";

import type {
  HotelSearchService,
} from "../shared/contracts/hotel-search.js";

export function createHotelSearchApplication(): HotelSearchService {
  // 1. نختار المورد من خلال Factory
  const supplier =
    SupplierFactory.create("rezlive");

  // 2. نختار طريقة ترتيب النتائج
  const rankingStrategy =
    new CheapestStrategy();

  // 3. ننشئ خدمة الترتيب
  const rankingService =
    new HotelRankingService(
      rankingStrategy,
    );

  // 4. نضيف السلوكيات الإضافية باستخدام Decorator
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

  // 5. ننشئ الـCache
  const cache = new MemoryCache();

  // 6. ننشئ الـFacade
  const facade =
    new HotelSearchFacade(
      supplier,
      decoratedRankingService,
      cache,
    );

  // 7. نضع Proxy للتحكم في الوصول
  const proxy =
    new AuthorizationHotelSearchProxy(
      facade,
      {
        userId: "DEMO-USER",
        role: "admin",
      },
    );

  return proxy;
}