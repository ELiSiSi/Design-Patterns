import { resolve } from 'node:path';
import { prisma, SupplierHotelContentRepository } from '@rehletna/db';
import { importRizliveContent } from '../importer.js';
import {
  booleanFlag,
  optionalPositiveInteger,
  optionalString,
  parseArguments,
  rejectUnknown,
  requireString,
} from './arguments.js';

async function main(): Promise<void> {
  const args = parseArguments(process.argv.slice(2));
  rejectUnknown(args, [
    'file',
    'max-records',
    'batch-size',
    'dry-run',
    'language',
    'max-errors',
    'zstd-command',
  ]);
  const dryRun = booleanFlag(args, 'dry-run');
  const repository = dryRun ? undefined : new SupplierHotelContentRepository(prisma);
  const summary = await importRizliveContent(
    {
      filePath: resolve(requireString(args, 'file')),
      contentLanguage: optionalString(args, 'language') ?? process.env.RIZLIVE_LANGUAGE ?? 'en',
      maxRecords: optionalPositiveInteger(args, 'max-records'),
      batchSize: optionalPositiveInteger(args, 'batch-size'),
      maxErrors: optionalPositiveInteger(args, 'max-errors'),
      zstdCommand: optionalString(args, 'zstd-command'),
      dryRun,
    },
    repository,
  );
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown import failure.';
    process.stderr.write(`${JSON.stringify({ status: 'error', message })}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
