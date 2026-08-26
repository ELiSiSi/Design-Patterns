import {
  createHotelSearchApplication,
} from "./hotel-middleware/hotel-search.application.js";

const application =
  createHotelSearchApplication();

const result = await application.search({
  destination: "Dubai",
  checkIn: "2026-09-01",
  checkOut: "2026-09-05",
  adults: 2,
});

console.log("\nFinal hotel results:");
console.log(result);