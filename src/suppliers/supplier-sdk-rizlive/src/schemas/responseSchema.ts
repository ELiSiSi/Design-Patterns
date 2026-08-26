import { z } from 'zod';

const RoomDetailSchema = z.object({
  Type: z.string(),
  BookingKey: z.string(),
  Adults: z.union([z.number(), z.string()]),
  Children: z.union([z.number(), z.string()]).optional(),
  ChildrenAges: z.string().optional(),
  TotalRooms: z.union([z.number(), z.string()]),
  TotalRate: z.union([z.number(), z.string()]),
  BoardBasis: z.string(),
  RoomDescription: z.string(),
  TermsAndConditions: z.string().optional(),

  CancellationPolicy: z
    .object({
      Refundable: z.string(),
      TillDate: z.string().optional(),
    })
    .optional(),

  PayAtHotelFees: z
    .object({
      Fee: z.array(
        z.object({
          type: z.string(),
          description: z.string(),
          amounttype: z.string(),
          currency: z.string(),
          amount: z.union([z.number(), z.string()]),
        }),
      ),
    })
    .optional(),
});

const HotelSchema = z.object({
  Id: z.union([z.number(), z.string()]),
  Name: z.string(),
  Rating: z.union([z.number(), z.string()]),
  City: z.union([z.number(), z.string()]).optional(),
  CountryCode: z.string().optional(),
  Price: z.union([z.number(), z.string()]),

  RoomDetails: z.object({
    RoomDetail: z.array(RoomDetailSchema),
  }),
});

export const RizliveResponseSchema = z.object({
  SearchSessionId: z.string().optional(),
  ArrivalDate: z.string().optional(),
  DepartureDate: z.string().optional(),
  Currency: z.string().optional(),
  GuestNationality: z.string().optional(),

  Hotels: z
    .object({
      Hotel: z.array(HotelSchema),
    })
    .optional(),

  error: z.string().optional(),
});
