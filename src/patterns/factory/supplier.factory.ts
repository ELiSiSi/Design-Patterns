import type {
  HotelSearchRequest,
  HotelOffer,
  HotelSupplier,
} from "../../contracts/hotel-supplier.js";

class RezLiveSupplier implements HotelSupplier {
  async search(
    request: HotelSearchRequest,
  ): Promise<HotelOffer[]> {
    console.log(
      `[RezLive] Searching for ${request.destination}`,
    );

    return [
      {
        hotelId: "RZ-001",
        hotelName: "Demo RezLive Hotel",
        price: 120,
        currency: "USD",
        rating: 8.5,
      },
    ];
  }
}

export type SupplierName = "rezlive";

export class SupplierFactory {
  static create(
    name: SupplierName,
  ): HotelSupplier {
    switch (name) {
      case "rezlive":
        return new RezLiveSupplier();

      default:
        throw new Error(
          `Unsupported supplier: ${name}`,
        );
    }
  }
}