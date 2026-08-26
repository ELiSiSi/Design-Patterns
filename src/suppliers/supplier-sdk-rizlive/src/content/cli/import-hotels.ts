import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';

import {
  SupplierHotelContentRepository,
  prisma,
  type SupplierHotelContentWrite,
} from '@rehletna/db';

import {
  optionalPositiveInteger,
  optionalString,
  parseArguments,
  rejectUnknown,
  requireString,
} from './arguments.js';

const BATCH_SIZE = 1000;

interface RizliveHotelRow {
  hotelCode: string;
  name: string;
  city: string;
  cityId: string;
  countryId: string;
  countryName: string;
  rating: string;
  hotelAddress: string;
  hotelPostalCode: string;
  latitude: string;
  longitude: string;
  desc: string;
}

function clean(value: string | undefined): string {
  return (value ?? '').trim();
}

function nullableString(value: string): string | null {
  const cleaned = clean(value);
  return cleaned === '' ? null : cleaned;
}

function parseNumber(value: string): number | null {
  const cleaned = clean(value);

  if (!cleaned) {
    return null;
  }

  const number = Number(cleaned);

  return Number.isFinite(number) ? number : null;
}

function parseLatitude(value: string): number | null {
  const number = parseNumber(value);

  if (number === null || number < -90 || number > 90) {
    return null;
  }

  return number;
}

function parseLongitude(value: string): number | null {
  const number = parseNumber(value);

  if (number === null || number < -180 || number > 180) {
    return null;
  }

  return number;
}

function normalizeCountryCode(value: string): string | null {
  const cleaned = clean(value).toUpperCase();

  return /^[A-Z]{2}$/.test(cleaned) ? cleaned : null;
}


function splitRecord(record: string): string[] {
  const columns: string[] = [];
  let start = 0;

  for (let i = 0; i < 11; i += 1) {
    const separator = record.indexOf('|', start);

    if (separator === -1) {
      columns.push(record.slice(start));
      return columns;
    }

    columns.push(record.slice(start, separator));
    start = separator + 1;
  }

  columns.push(record.slice(start));

  return columns;
}

function createSourceHash(row: RizliveHotelRow): string {
  const source = [
    row.hotelCode,
    row.name,
    row.city,
    row.cityId,
    row.countryId,
    row.countryName,
    row.rating,
    row.hotelAddress,
    row.hotelPostalCode,
    row.latitude,
    row.longitude,
    row.desc,
  ].join('|');

  return createHash('sha256').update(source, 'utf8').digest('hex');
}

function parseHeader(line: string): void {
  const columns = line
    .split('|')
    .map((column) => clean(column).toLowerCase());

  const expectedColumns = [
    'hotelcode',
    'name',
    'city',
    'cityid',
    'countryid',
    'countrycode',
    'rating',
    'hoteladdress',
    'hotelpostalcode',
    'latitude',
    'longitude',
    'desc',
  ];

  for (let i = 0; i < expectedColumns.length; i += 1) {
    if (columns[i] !== expectedColumns[i]) {
      throw new Error(
        `Unexpected hotels.csv header at column ${i + 1}. Expected "${expectedColumns[i]}", got "${columns[i] ?? ''}".`,
      );
    }
  }
}

function parseHotelRecord(record: string): RizliveHotelRow | null {
  const columns = splitRecord(record);

  if (columns.length < 12) {
    return null;
  }

  return {
    hotelCode: clean(columns[0]),
    name: clean(columns[1]),
    city: clean(columns[2]),
    cityId: clean(columns[3]),

    countryId: clean(columns[4]),


    countryName: clean(columns[5]),

    rating: clean(columns[6]),
    hotelAddress: clean(columns[7]),
    hotelPostalCode: clean(columns[8]),
    latitude: clean(columns[9]),
    longitude: clean(columns[10]),
    desc: clean(columns.slice(11).join('|')),
  };
}

function mapToContent(
  row: RizliveHotelRow,
  supplierCode: string,
  language: string,
): SupplierHotelContentWrite | null {
  if (!row.hotelCode) {
    return null;
  }

  const countryCode = normalizeCountryCode(row.countryId);

  return {
    supplierCode,
    supplierHotelId: row.hotelCode,
    legacyHotelId: null,
    contentLanguage: language,

    name: nullableString(row.name),
    address: nullableString(row.hotelAddress),
    countryCode,

    supplierRegionId: nullableString(row.cityId),
    cityName: nullableString(row.city),

    regionName: null,
    propertyType: null,

    starRating: parseNumber(row.rating),
latitude: parseLatitude(row.latitude),
longitude: parseLongitude(row.longitude),

    isClosed: false,
    isDeleted: false,

    rawPayload: {
      hotelCode: row.hotelCode,
      name: row.name,
      city: row.city,
      cityId: row.cityId,
      countryCode,
      countryName: row.countryName,
      rating: row.rating,
      hotelAddress: row.hotelAddress,
      hotelPostalCode: row.hotelPostalCode,
      latitude: row.latitude,
      longitude: row.longitude,
      description: row.desc,
    },

    sourceHash: createSourceHash(row),
  };
}

async function main(): Promise<void> {
  const args = parseArguments(process.argv.slice(2));

  rejectUnknown(args, [
    'file',
    'supplier-code',
    'language',
    'max-records',
  ]);

  const filePath = resolve(requireString(args, 'file'));
  const supplierCode = optionalString(args, 'supplier-code') ?? 'RIZLIVE';
  const language = optionalString(args, 'language') ?? 'en';
  const maxRecords = optionalPositiveInteger(args, 'max-records');

  const repository = new SupplierHotelContentRepository(prisma);

  const input = createReadStream(filePath, {
    encoding: 'utf8',
  });

  const reader = createInterface({
    input,
    crlfDelay: Infinity,
  });

  let headerRead = false;
  let currentRecord = '';

  let processed = 0;
  let imported = 0;
  let skipped = 0;
  let inserted = 0;
  let updated = 0;
  let unchanged = 0;

  let batch: SupplierHotelContentWrite[] = [];

  const flushRecord = async (record: string): Promise<boolean> => {
    if (!record.trim()) {
      return false;
    }

    if (maxRecords !== undefined && processed >= maxRecords) {
      return true;
    }

    processed += 1;

    const row = parseHotelRecord(record);

    if (!row || !row.hotelCode) {
      skipped += 1;
      return false;
    }

    const content = mapToContent(row, supplierCode, language);

    if (!content) {
      skipped += 1;
      return false;
    }

    batch.push(content);
    imported += 1;

    if (batch.length >= BATCH_SIZE) {
      const result = await repository.upsertBatch(batch);

      inserted += result.inserted;
      updated += result.updated;
      unchanged += result.unchanged;

      console.log(
        JSON.stringify({
          progress: processed,
          imported,
          skipped,
          inserted,
          updated,
          unchanged,
        }),
      );

      batch = [];
    }

    return false;
  };

  for await (const rawLine of reader) {
    const line = String(rawLine);

    if (!headerRead) {
      parseHeader(line);
      headerRead = true;
      continue;
    }

    if (!line.trim()) {
      continue;
    }


    const startsNewRecord = /^\d+\|/.test(line);

    if (startsNewRecord) {
      if (currentRecord) {
        const reachedLimit = await flushRecord(currentRecord);

        if (reachedLimit) {
          break;
        }
      }

      currentRecord = line;
    } else {
      currentRecord += `\n${line}`;
    }
  }

  if (
    currentRecord &&
    (maxRecords === undefined || processed < maxRecords)
  ) {
    await flushRecord(currentRecord);
  }

  if (batch.length > 0) {
    const result = await repository.upsertBatch(batch);

    inserted += result.inserted;
    updated += result.updated;
    unchanged += result.unchanged;
  }

  console.log(
    JSON.stringify(
      {
        status: 'success',
        source: filePath,
        supplierCode,
        language,
        processed,
        imported,
        skipped,
        inserted,
        updated,
        unchanged,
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
        : 'Unknown hotel content import failure.';

    console.error(
      JSON.stringify({
        status: 'error',
        message,
      }),
    );

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });