import {
  describe,
  expect,
  it,
} from "vitest";

import {
  AuthorizationHotelSearchProxy,
} from "../hotel-search.proxy.js";

import type {
  HotelSearchService,
} from "../../shared/contracts/hotel-search.js";

const request = {
  destination: "Dubai",
  checkIn: "2026-09-01",
  checkOut: "2026-09-05",
  adults: 2,
};

describe("AuthorizationHotelSearchProxy", () => {
  it("should allow authorized users", async () => {
    const service: HotelSearchService = {
      async search() {
        return [
          {
            hotelId: "1",
            hotelName: "Hotel A",
            price: 100,
            currency: "USD",
            rating: 8,
          },
        ];
      },
    };

    const proxy =
      new AuthorizationHotelSearchProxy(
        service,
        {
          userId: "U1",
          role: "admin",
        },
      );

    const result =
      await proxy.search(request);

    expect(result).toHaveLength(1);
  });

  it("should reject unauthorized users", async () => {
    const service: HotelSearchService = {
      async search() {
        throw new Error(
          "This should never be called",
        );
      },
    };

    const proxy =
      new AuthorizationHotelSearchProxy(
        service,
        {
          userId: "U2",
          role: "user",
        },
      );

    await expect(
      proxy.search(request),
    ).rejects.toThrow("Forbidden");
  });
});