import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createHotelSearchApplication,
} from "../hotel-search.application.js";

describe("Hotel Search Application", () => {
  it("should execute the complete hotel search flow", async () => {
    const application =
      createHotelSearchApplication();

    const result = await application.search({
      destination: "Dubai",
      checkIn: "2026-09-01",
      checkOut: "2026-09-05",
      adults: 2,
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.hotelId).toBe("RZ-001");
  });
});