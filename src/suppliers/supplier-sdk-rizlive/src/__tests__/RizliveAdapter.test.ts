import { describe, expect, it } from 'vitest';
import type { CanonicalHotelSearchRequest } from '@rehletna/contracts';
import { RizliveAdapter, type SupplierHotelContentResolver } from '../RizliveAdapter.js';
import { loadRizliveConfig } from '../config.js';
import type { SupplierDestinationResolver } from '../destination-resolver.js';

describe('RizliveAdapter - Real Live Search', () => {
  it.skipIf(process.env.RIZLIVE_LIVE_TEST !== 'true')(
    'sends a targeted hotel request to the real Rizlive server',
    async () => {
      const config = loadRizliveConfig({
        RIZLIVE_AGENT_CODE: 'CD34161',
        RIZLIVE_USERNAME: 'beautydreams_test',
        RIZLIVE_X_API_KEY: process.env.RIZLIVE_X_API_KEY,
        RIZLIVE_BASE_URL: 'http://test.xmlhub.com/testpanel.php',
      })!;

      const destinationResolver: SupplierDestinationResolver = {
        resolve: async () => ({ supplierDestinationId: '968', countryCode: 'AE' }),
      };
      const contentResolver: SupplierHotelContentResolver = {
        resolveBatch: async ({ supplierHotelIds }) =>
          Object.fromEntries(
            supplierHotelIds.map((id) => [
              id,
              { name: `Hotel ${id}`, cityName: 'Dubai', countryCode: 'AE', starRating: 2 },
            ]),
          ),
      };
      const adapter = new RizliveAdapter({ config, destinationResolver, contentResolver });
      const searchInput: CanonicalHotelSearchRequest = {
        destinationId: '968',
        city: 'Dubai',
        checkIn: '2026-10-11',
        checkOut: '2026-10-12',
        nationality: 'AE',
        currency: 'SAR',
        rooms: [{ adults: 2, children: [2] }],
      };

      const results = await adapter.searchByHotelIds(searchInput, ['134096']);

      expect(results).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ supplierCode: 'RIZLIVE', supplierHotelId: '134096' }),
        ]),
      );
    },
    30_000,
  );
});