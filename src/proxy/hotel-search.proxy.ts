import type {
  HotelOffer,
  HotelSearchRequest,
} from "../contracts/hotel-supplier.js";

import type {
  HotelSearchService,
} from "../shared/contracts/hotel-search.js";

export interface UserContext {
  readonly userId: string;
  readonly role: "user" | "admin";
}

export class AuthorizationHotelSearchProxy
  implements HotelSearchService
{
  constructor(
    private readonly service: HotelSearchService,
    private readonly user: UserContext,
  ) {}

  async search(
    request: HotelSearchRequest,
  ): Promise<HotelOffer[]> {
    if (this.user.role !== "admin") {
      throw new Error(
        "Forbidden: hotel search requires admin access",
      );
    }

    return this.service.search(request);
  }
}