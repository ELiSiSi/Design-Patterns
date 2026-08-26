import {
  describe,
  expect,
  it,
} from "vitest";

import { SupplierFactory } from "./supplier.factory.js";

describe("SupplierFactory", () => {
  it("should create the RezLive supplier", () => {
    const supplier =
      SupplierFactory.create("rezlive");

    expect(supplier).toBeDefined();
    expect(supplier.search).toBeTypeOf("function");
  });

  it("should create a supplier that can search", async () => {
    const supplier =
      SupplierFactory.create("rezlive");

    const result = await supplier.search({
      destination: "Dubai",
      checkIn: "2026-09-01",
      checkOut: "2026-09-05",
      adults: 2,
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.hotelId).toBe("RZ-001");
  });
});