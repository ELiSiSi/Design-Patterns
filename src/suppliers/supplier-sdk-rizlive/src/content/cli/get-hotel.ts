import { prisma, SupplierHotelContentRepository } from '@rehletna/db';
import { optionalString, parseArguments, rejectUnknown, requireString } from './arguments.js';

async function main(): Promise<void> {
  const args = parseArguments(process.argv.slice(2));
  rejectUnknown(args, ['hid', 'language']);
  const hid = requireString(args, 'hid');
  if (!/^[1-9]\d*$/.test(hid)) throw new Error('--hid must be a positive decimal Rizlive ID.');
  const language = optionalString(args, 'language') ?? process.env.RIZLIVE_LANGUAGE ?? 'en';
  const repository = new SupplierHotelContentRepository(prisma);
  const hotel = await repository.findOne({
    supplierCode: 'RIZLIVE',
    supplierHotelId: hid,
    contentLanguage: language,
  });
  if (!hotel) {
    process.stdout.write(
      `${JSON.stringify({ found: false, supplier: 'RIZLIVE', hid, language })}\n`,
    );
    process.exitCode = 2;
    return;
  }
  process.stdout.write(
    `${JSON.stringify(
      {
        found: true,
        supplier: hotel.supplierCode,
        supplierHotelId: hotel.supplierHotelId,
        hid: hotel.supplierHotelId,
        contentLanguage: hotel.contentLanguage,
        name: hotel.name,
        address: hotel.address,
        countryCode: hotel.countryCode,
        regionId: hotel.supplierRegionId,
        propertyType: hotel.propertyType,
        starRating: hotel.starRating,
        latitude: hotel.latitude,
        longitude: hotel.longitude,
        isClosed: hotel.isClosed,
        isDeleted: hotel.isDeleted,
        importedAt: hotel.importedAt.toISOString(),
        updatedAt: hotel.updatedAt.toISOString(),
      },
      null,
      2,
    )}\n`,
  );
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown lookup failure.';
    process.stderr.write(`${JSON.stringify({ status: 'error', message })}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
