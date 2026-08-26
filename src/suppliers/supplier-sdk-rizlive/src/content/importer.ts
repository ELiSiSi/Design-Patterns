import type { SupplierHotelContentWrite } from '@rehletna/db';
import { mapRizliveContentRecord } from './record-mapper.js';
import { streamContentRecords, type RecordSourceOptions } from './record-source.js';

export interface ContentBatchRepository {
  upsertBatch(records: readonly SupplierHotelContentWrite[]): Promise<{
    inserted: number;
    updated: number;
    unchanged: number;
  }>;
}

export interface ImportOptions extends RecordSourceOptions {
  filePath: string;
  contentLanguage: string;
  maxRecords?: number;
  batchSize?: number;
  dryRun?: boolean;
  maxErrors?: number;
}

export interface ImportSummary {
  processed: number;
  accepted: number;
  inserted: number;
  updated: number;
  unchanged: number;
  closed: number;
  deleted: number;
  duplicateRecords: number;
  invalid: number;
  missingHid: number;
  invalidCoordinates: number;
  invalidCountryCodes: number;
  invalidStarRatings: number;
  invalidOptionalFields: number;
  batches: number;
  peakBatchRecords: number;
  dryRun: boolean;
  elapsedMs: number;
  recordsPerSecond: number;
}

export async function importRizliveContent(
  options: ImportOptions,
  repository?: ContentBatchRepository,
): Promise<ImportSummary> {
  const batchSize = options.batchSize ?? 50;
  const maxErrors = options.maxErrors ?? 100;
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 1000) {
    throw new Error('batchSize must be an integer from 1 to 1000.');
  }
  if (!/^[a-z]{2}(?:-[A-Z]{2})?$/.test(options.contentLanguage)) {
    throw new Error('contentLanguage must be a locale such as en or en-US.');
  }
  if (!options.dryRun && !repository)
    throw new Error('A repository is required unless dryRun is true.');

  const started = Date.now();
  const summary: ImportSummary = {
    processed: 0,
    accepted: 0,
    inserted: 0,
    updated: 0,
    unchanged: 0,
    closed: 0,
    deleted: 0,
    duplicateRecords: 0,
    invalid: 0,
    missingHid: 0,
    invalidCoordinates: 0,
    invalidCountryCodes: 0,
    invalidStarRatings: 0,
    invalidOptionalFields: 0,
    batches: 0,
    peakBatchRecords: 0,
    dryRun: options.dryRun ?? false,
    elapsedMs: 0,
    recordsPerSecond: 0,
  };
  const batch = new Map<string, SupplierHotelContentWrite>();

  const flush = async (): Promise<void> => {
    if (batch.size === 0) return;
    summary.peakBatchRecords = Math.max(summary.peakBatchRecords, batch.size);
    if (!options.dryRun) {
      const result = await repository!.upsertBatch([...batch.values()]);
      summary.inserted += result.inserted;
      summary.updated += result.updated;
      summary.unchanged += result.unchanged;
      summary.batches += 1;
    }
    batch.clear();
  };

  for await (const sourceRecord of streamContentRecords(options.filePath, options)) {
    if (options.maxRecords !== undefined && summary.processed >= options.maxRecords) break;
    summary.processed += 1;
    let parsed: unknown;
    try {
      parsed = JSON.parse(sourceRecord.raw);
    } catch {
      summary.invalid += 1;
      if (summary.invalid > maxErrors)
        throw new Error(`Import error threshold exceeded (${maxErrors}).`);
      continue;
    }

    const mapped = mapRizliveContentRecord(parsed, options.contentLanguage);
    if (!mapped.ok) {
      summary.invalid += 1;
      if (mapped.code === 'MISSING_HID') summary.missingHid += 1;
      if (summary.invalid > maxErrors)
        throw new Error(`Import error threshold exceeded (${maxErrors}).`);
      continue;
    }

    summary.accepted += 1;
    if (mapped.value.isClosed) summary.closed += 1;
    if (mapped.value.isDeleted) summary.deleted += 1;
    if (mapped.warnings.invalidCoordinates) summary.invalidCoordinates += 1;
    if (mapped.warnings.invalidCountryCode) summary.invalidCountryCodes += 1;
    if (mapped.warnings.invalidStarRating) summary.invalidStarRatings += 1;
    summary.invalidOptionalFields += mapped.warnings.invalidOptionalFields;
    const key = `${mapped.value.supplierCode}\u0000${mapped.value.supplierHotelId}\u0000${mapped.value.contentLanguage}`;
    if (batch.has(key)) summary.duplicateRecords += 1;
    batch.set(key, mapped.value);
    if (batch.size >= batchSize) await flush();
  }
  await flush();

  summary.elapsedMs = Date.now() - started;
  summary.recordsPerSecond =
    summary.elapsedMs === 0
      ? summary.processed
      : Number((summary.processed / (summary.elapsedMs / 1000)).toFixed(2));
  return summary;
}
