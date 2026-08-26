import { resolve } from 'node:path';
import { streamContentRecords } from '../record-source.js';
import {
  optionalPositiveInteger,
  optionalString,
  parseArguments,
  rejectUnknown,
  requireString,
} from './arguments.js';

interface FieldObservation {
  present: number;
  nulls: number;
  types: Set<string>;
}

function valueType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (Number.isInteger(value)) return 'integer';
  return typeof value;
}

function observe(
  value: unknown,
  path: string,
  fields: Map<string, FieldObservation>,
  depth = 0,
): void {
  if (depth > 8 || value === undefined) return;
  const observation = fields.get(path) ?? { present: 0, nulls: 0, types: new Set<string>() };
  observation.present += 1;
  observation.types.add(valueType(value));
  if (value === null) observation.nulls += 1;
  fields.set(path, observation);
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      observe(child, path ? `${path}.${key}` : key, fields, depth + 1);
    }
  } else if (Array.isArray(value)) {
    for (const child of value.slice(0, 20)) observe(child, `${path}[]`, fields, depth + 1);
  }
}

async function main(): Promise<void> {
  const args = parseArguments(process.argv.slice(2));
  rejectUnknown(args, ['file', 'max-records', 'zstd-command']);
  const maxRecords = optionalPositiveInteger(args, 'max-records') ?? 100;
  const fields = new Map<string, FieldObservation>();
  let records = 0;
  let invalidJson = 0;
  for await (const item of streamContentRecords(resolve(requireString(args, 'file')), {
    zstdCommand: optionalString(args, 'zstd-command'),
  })) {
    if (records + invalidJson >= maxRecords) break;
    try {
      const parsed: unknown = JSON.parse(item.raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        invalidJson += 1;
        continue;
      }
      records += 1;
      for (const [key, value] of Object.entries(parsed)) observe(value, key, fields);
    } catch {
      invalidJson += 1;
    }
  }
  const result = [...fields.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([path, observation]) => ({
      path,
      types: [...observation.types].sort(),
      present: observation.present,
      nulls: observation.nulls,
      requiredInSample: observation.present === records,
    }));
  process.stdout.write(`${JSON.stringify({ records, invalidJson, fields: result }, null, 2)}\n`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown inspection failure.';
  process.stderr.write(`${JSON.stringify({ status: 'error', message })}\n`);
  process.exitCode = 1;
});
