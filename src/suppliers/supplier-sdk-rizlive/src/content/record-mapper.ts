import type { SupplierHotelContentWrite } from '@rehletna/db';
import { createHash } from 'node:crypto';
import { z } from 'zod';

const ObjectSchema = z.object({}).passthrough();
const HidSchema = z.union([z.number().int().positive().safe(), z.string().regex(/^[1-9]\d*$/)]);

const RICH_CONTENT_KEYS = [
  'images',
  'images_ext',
  'amenity_groups',
  'room_groups',
  'serp_filters',
  'description_struct',
  'facts',
  'payment_methods',
  'hotel_chain',
  'check_in_time',
  'check_out_time',
  'front_desk_time_start',
  'front_desk_time_end',
  'keys_pickup',
  'metapolicy_extra_info',
  'metapolicy_struct',
] as const;

const FORBIDDEN_PAYLOAD_KEYS = /(^|_)(email|phone|fax|contact|passport|card|cvc)($|_)/i;

export interface RecordMappingWarnings {
  invalidCoordinates: boolean;
  invalidCountryCode: boolean;
  invalidStarRating: boolean;
  invalidOptionalFields: number;
}

export type RecordMappingResult =
  | {
      ok: true;
      value: SupplierHotelContentWrite;
      warnings: RecordMappingWarnings;
    }
  | {
      ok: false;
      code: 'INVALID_RECORD' | 'MISSING_HID';
      message: string;
    };

function stringOrNull(value: unknown, warnings: RecordMappingWarnings): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') {
    warnings.invalidOptionalFields += 1;
    return null;
  }
  const normalized = value.trim();
  return normalized === '' ? null : normalized;
}

function finiteNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value.trim())) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function booleanOrDefault(value: unknown, warnings: RecordMappingWarnings): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'boolean') return value;
  if (value === 0 || value === '0' || value === 'false') return false;
  if (value === 1 || value === '1' || value === 'true') return true;
  warnings.invalidOptionalFields += 1;
  return false;
}

function sanitizeJson(value: unknown, depth = 0): unknown {
  if (depth > 24) return null;
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (Array.isArray(value)) return value.map((item) => sanitizeJson(item, depth + 1));
  if (typeof value !== 'object') return null;

  const output: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_PAYLOAD_KEYS.test(key)) continue;
    output[key] = sanitizeJson(child, depth + 1);
  }
  return output;
}

function stableJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`)
    .join(',')}}`;
}

export function mapRizliveContentRecord(
  input: unknown,
  contentLanguage: string,
): RecordMappingResult {
  const rootResult = ObjectSchema.safeParse(input);
  if (!rootResult.success || Array.isArray(input)) {
    return { ok: false, code: 'INVALID_RECORD', message: 'Record must be a JSON object.' };
  }
  const record = rootResult.data;
  const hidResult = HidSchema.safeParse(record.hid ?? record.hotel_id ?? record.hotelId);
  if (!hidResult.success) {
    return { ok: false, code: 'MISSING_HID', message: 'A positive Rizlive hid is required.' };
  }

  const warnings: RecordMappingWarnings = {
    invalidCoordinates: false,
    invalidCountryCode: false,
    invalidStarRating: false,
    invalidOptionalFields: 0,
  };

  const rawLatitude = finiteNumber(record.latitude ?? record.lat);
  const rawLongitude = finiteNumber(record.longitude ?? record.lng ?? record.lon);
  const hasCoordinateInput =
    (record.latitude !== undefined && record.latitude !== null) ||
    (record.longitude !== undefined && record.longitude !== null) ||
    (record.lat !== undefined && record.lat !== null) ||
    (record.lng !== undefined && record.lng !== null) ||
    (record.lon !== undefined && record.lon !== null);
  const coordinatesValid =
    rawLatitude !== null &&
    rawLongitude !== null &&
    rawLatitude >= -90 &&
    rawLatitude <= 90 &&
    rawLongitude >= -180 &&
    rawLongitude <= 180;
  if (hasCoordinateInput && !coordinatesValid) warnings.invalidCoordinates = true;

  const countryCandidate =
    stringOrNull(
      record.country_code ?? record.countryCode ?? record.country,
      warnings,
    )?.toUpperCase() ?? null;
  const countryCode =
    countryCandidate && /^[A-Z]{2}$/.test(countryCandidate) ? countryCandidate : null;
  if (countryCandidate && !countryCode) warnings.invalidCountryCode = true;

  const starCandidate = finiteNumber(record.star_rating ?? record.starRating);
  const starRating =
    starCandidate !== null && starCandidate >= 0 && starCandidate <= 5 ? starCandidate : null;
  if (record.star_rating !== null && record.star_rating !== undefined && starRating === null) {
    warnings.invalidStarRating = true;
  }

  const rawPayload: Record<string, unknown> = {};
  for (const key of RICH_CONTENT_KEYS) {
    if (record[key] !== undefined) rawPayload[key] = sanitizeJson(record[key]);
  }

  const normalized = {
    supplierCode: 'RIZLIVE',
    supplierHotelId: String(hidResult.data),
    legacyHotelId: stringOrNull(record.id ?? record.legacy_id ?? record.legacyHotelId, warnings),
    contentLanguage,
    name: stringOrNull(record.name ?? record.hotel_name, warnings),
    address: stringOrNull(record.address ?? record.location, warnings),
    countryCode,
    supplierRegionId: stringOrNull(
      record.city_code ?? record.region_id ?? record.supplierRegionId,
      warnings,
    ),
    cityName: stringOrNull(record.city_name ?? record.city, warnings),
    regionName: stringOrNull(record.region_name ?? record.region, warnings),
    propertyType: stringOrNull(record.property_type ?? record.kind, warnings),
    starRating,
    latitude: coordinatesValid ? rawLatitude : null,
    longitude: coordinatesValid ? rawLongitude : null,
    isClosed: booleanOrDefault(record.is_closed ?? record.closed, warnings),
    isDeleted: booleanOrDefault(record.deleted, warnings),
    rawPayload,
  };
  const sourceHash = createHash('sha256').update(stableJson(normalized)).digest('hex');

  return {
    ok: true,
    value: { ...normalized, sourceHash } as SupplierHotelContentWrite,
    warnings,
  };
}
