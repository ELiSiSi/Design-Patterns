import { prisma } from '@rehletna/db';
import { promises as fs } from 'node:fs';
import { resolve } from 'node:path';
import {
  optionalPositiveInteger,
  optionalString,
  parseArguments,
  rejectUnknown,
  requireString,
} from './arguments.js';

interface RizliveCityRow {
  id: string;
  name: string;
  cityCode: string;
  countryCode: string;
}

function normalizeName(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
}



function canonicalKeyForCity(city: RizliveCityRow): string {
  /*
   * Reviewed canonical mappings override this generated key.
   * Example:
   * RIZLIVE Dubai (968) -> CITY:DXB
   */
  if (city.cityCode === '968' && city.countryCode === 'AE') {
    return 'CITY:DXB';
  }

  /*
   * Provisional key for cities that do not yet have a reviewed
   * cross-supplier canonical identity.
   */
  return `CITY:${city.countryCode}:${city.cityCode}`;
}

async function main(): Promise<void> {
  const args = parseArguments(process.argv.slice(2));

  rejectUnknown(args, [
    'file',
    'supplier-code',
    'city-code',
    'max-records',
  ]);

  const filePath = resolve(requireString(args, 'file'));
  const supplierCode =
    optionalString(args, 'supplier-code') ?? 'RIZLIVE';
  const cityCodeFilter = optionalString(args, 'city-code');
  const maxRecords = optionalPositiveInteger(args, 'max-records');

  const content = await fs.readFile(filePath, 'utf8');

  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error('CSV file must contain a header and at least one row.');
  }

  const header = lines[0]!.split('|').map((column) => column.trim().toLowerCase());

  const idIndex = header.indexOf('id');
  const nameIndex = header.indexOf('name');
  const cityCodeIndex = header.indexOf('city_code');
  const countryCodeIndex = header.indexOf('country_code');

  if (
    idIndex === -1 ||
    nameIndex === -1 ||
    cityCodeIndex === -1 ||
    countryCodeIndex === -1
  ) {
    throw new Error(
      'CSV header must include id|name|city_code|country_code.',
    );
  }

  let imported = 0;
  let skipped = 0;

  for (let i = 1; i < lines.length; i += 1) {
    if (maxRecords !== undefined && imported >= maxRecords) {
      break;
    }

    const columns = lines[i]!.split('|').map((column) => column.trim());

    const city: RizliveCityRow = {
      id: columns[idIndex] ?? '',
      name: columns[nameIndex] ?? '',
      cityCode: columns[cityCodeIndex] ?? '',
      countryCode: (columns[countryCodeIndex] ?? '').toUpperCase(),
    };

    if (
      !city.id ||
      !city.name ||
      !city.cityCode ||
      !/^[A-Z]{2}$/.test(city.countryCode)
    ) {
      skipped += 1;
      continue;
    }

    if (cityCodeFilter && city.cityCode !== cityCodeFilter) {
      continue;
    }

    const canonicalDestinationKey = canonicalKeyForCity(city);

    await prisma.supplierDestinationMapping.upsert({
      where: {
        supplierCode_canonicalDestinationKey: {
          supplierCode,
          canonicalDestinationKey,
        },
      },

      update: {
        canonicalName: city.name,
        aliases: [
          normalizeName(city.name),
          city.cityCode,
          city.countryCode,
        ],
        supplierDestinationId: city.cityCode,
        destinationType: 'City',
        countryCode: city.countryCode,
        verificationSource: 'rizlive_cities.csv',
        confidenceScore:
          canonicalDestinationKey === 'CITY:DXB' ? 1 : 0.8,
        active: true,
      },

      create: {
        supplierCode,
        canonicalDestinationKey,
        canonicalName: city.name,
        aliases: [
          normalizeName(city.name),
          city.cityCode,
          city.countryCode,
        ],
        supplierDestinationId: city.cityCode,
        destinationType: 'City',
        countryCode: city.countryCode,
        verificationSource: 'rizlive_cities.csv',
        confidenceScore:
          canonicalDestinationKey === 'CITY:DXB' ? 1 : 0.8,
        active: true,
      },
    });

    imported += 1;
  }

  console.log(
    JSON.stringify(
      {
        imported,
        skipped,
        supplierCode,
        cityCodeFilter: cityCodeFilter ?? null,
        source: filePath,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error: unknown) => {
    const message =
      error instanceof Error
        ? error.message
        : 'Unknown destination import failure.';

    console.error(JSON.stringify({ status: 'error', message }));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });