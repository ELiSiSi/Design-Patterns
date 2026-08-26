export type CliArguments = Record<string, string | boolean>;

export function parseArguments(argv: readonly string[]): CliArguments {
  const output: CliArguments = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token?.startsWith('--')) throw new Error(`Unexpected argument: ${token ?? ''}`);
    const equalsIndex = token.indexOf('=');
    if (equalsIndex > 2) {
      output[token.slice(2, equalsIndex)] = token.slice(equalsIndex + 1);
      continue;
    }
    const key = token.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith('--')) output[key] = true;
    else {
      output[key] = next;
      index += 1;
    }
  }
  return output;
}

export function requireString(args: CliArguments, key: string): string {
  const value = args[key];
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`--${key} is required.`);
  return value;
}

export function optionalString(args: CliArguments, key: string): string | undefined {
  const value = args[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim() === '')
    throw new Error(`--${key} requires a value.`);
  return value;
}

export function optionalPositiveInteger(args: CliArguments, key: string): number | undefined {
  const value = optionalString(args, key);
  if (value === undefined) return undefined;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1)
    throw new Error(`--${key} must be a positive integer.`);
  return parsed;
}

export function booleanFlag(args: CliArguments, key: string): boolean {
  const value = args[key];
  if (value === undefined) return false;
  if (value !== true) throw new Error(`--${key} does not accept a value.`);
  return true;
}

export function rejectUnknown(args: CliArguments, allowed: readonly string[]): void {
  const allowedSet = new Set(allowed);
  const unknown = Object.keys(args).filter((key) => !allowedSet.has(key));
  if (unknown.length > 0)
    throw new Error(`Unknown option(s): ${unknown.map((key) => `--${key}`).join(', ')}`);
}
