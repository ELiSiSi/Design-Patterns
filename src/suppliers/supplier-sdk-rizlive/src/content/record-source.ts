import { createReadStream, promises as fs } from 'node:fs';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';

const ZSTD_MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]);

export interface RawContentRecord {
  ordinal: number;
  raw: string;
}

export interface RecordSourceOptions {
  maxRecordBytes?: number;
  zstdCommand?: string;
}

async function* jsonLines(
  stream: Readable,
  maxRecordBytes: number,
): AsyncGenerator<RawContentRecord> {
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  let ordinal = 0;
  for await (const line of lines) {
    if (line.trim() === '') continue;
    ordinal += 1;
    if (Buffer.byteLength(line, 'utf8') > maxRecordBytes) {
      yield { ordinal, raw: '' };
      continue;
    }
    yield { ordinal, raw: line };
  }
}

async function* jsonArray(
  stream: Readable,
  maxRecordBytes: number,
): AsyncGenerator<RawContentRecord> {
  stream.setEncoding('utf8');
  let sawOpening = false;
  let sawClosing = false;
  let capturing = false;
  let inString = false;
  let escaped = false;
  let objectDepth = 0;
  let raw = '';
  let ordinal = 0;

  for await (const chunkValue of stream) {
    const chunk = String(chunkValue);
    for (const character of chunk) {
      if (sawClosing) {
        if (!/\s/.test(character)) throw new Error('Unexpected data after JSON array.');
        continue;
      }
      if (!sawOpening) {
        if (/\s/.test(character)) continue;
        if (character !== '[') throw new Error('Expected a JSON array or JSONL input.');
        sawOpening = true;
        continue;
      }
      if (!capturing) {
        if (/\s/.test(character) || character === ',') continue;
        if (character === ']') {
          sawClosing = true;
          continue;
        }
        if (character !== '{') throw new Error('JSON array items must be objects.');
        capturing = true;
        objectDepth = 1;
        raw = '{';
        continue;
      }

      raw += character;
      if (raw.length > maxRecordBytes) throw new Error('JSON record exceeds maxRecordBytes.');
      if (inString) {
        if (escaped) escaped = false;
        else if (character === '\\') escaped = true;
        else if (character === '"') inString = false;
        continue;
      }
      if (character === '"') inString = true;
      else if (character === '{') objectDepth += 1;
      else if (character === '}') {
        objectDepth -= 1;
        if (objectDepth === 0) {
          ordinal += 1;
          yield { ordinal, raw };
          raw = '';
          capturing = false;
        }
      }
    }
  }

  if (!sawOpening || !sawClosing || capturing) throw new Error('Incomplete JSON array input.');
}

async function firstBytes(filePath: string, length: number): Promise<Buffer> {
  const handle = await fs.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buffer, 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

export async function* streamContentRecords(
  filePath: string,
  options: RecordSourceOptions = {},
): AsyncGenerator<RawContentRecord> {
  const maxRecordBytes = options.maxRecordBytes ?? 5 * 1024 * 1024;
  const stat = await fs.stat(filePath);
  if (!stat.isFile()) throw new Error('Content input path is not a file.');
  const prefix = await firstBytes(filePath, 64);
  const isZstd = prefix.subarray(0, 4).equals(ZSTD_MAGIC);

  if (isZstd) {
    const child = spawn(options.zstdCommand ?? 'zstd', ['-dc', '--', filePath], {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    const closePromise = new Promise<number | null>((resolve, reject) => {
      child.once('error', reject);
      child.once('close', resolve);
    });
    let stderr = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => {
      if (stderr.length < 4096) stderr += chunk;
    });
    let fullyConsumed = false;
    try {
      for await (const record of jsonLines(child.stdout, maxRecordBytes)) yield record;
      fullyConsumed = true;
    } finally {
      if (!fullyConsumed && child.exitCode === null) child.kill();
    }
    const exitCode = await closePromise;
    if (fullyConsumed && exitCode !== 0) {
      throw new Error(`zstd decompression failed (${exitCode}): ${stderr.trim().slice(0, 500)}`);
    }
    return;
  }

  const firstNonWhitespace = prefix.toString('utf8').match(/\S/)?.[0];
  const stream = createReadStream(filePath);
  if (firstNonWhitespace === '[') yield* jsonArray(stream, maxRecordBytes);
  else yield* jsonLines(stream, maxRecordBytes);
}
