// packages/supplier-sdk-rizlive/src/config.ts

import { z } from 'zod';

export const RizliveEnvSchema = z.object({
  RIZLIVE_AGENT_CODE: z.string().min(1),

  RIZLIVE_USERNAME: z.string().min(1),

  RIZLIVE_X_API_KEY: z.string().min(1),

  RIZLIVE_BASE_URL: z
    .string()
    .url()
    .transform((v) => v.replace(/\/$/, '')),

  RIZLIVE_LANGUAGE: z
    .string()
    .min(2)
    .max(5)
    .default('en'),

  RIZLIVE_HTTP_TIMEOUT_MS: z
    .coerce
    .number()
    .int()
    .min(100)
    .max(60_000)
    .default(10_000),
});

export type RizliveConfig = z.infer<typeof RizliveEnvSchema>;

export interface RizliveConfigOptions {
  readonly required?: boolean;
}

export function loadRizliveConfig(
  env: Record<string, string | undefined> = process.env,
  options: RizliveConfigOptions = {},
): RizliveConfig | null {
  const required = options.required ?? false;

  const hasRequiredCredentials =
    Boolean(env.RIZLIVE_AGENT_CODE) &&
    Boolean(env.RIZLIVE_USERNAME) &&
    Boolean(env.RIZLIVE_X_API_KEY) &&
    Boolean(env.RIZLIVE_BASE_URL);

  if (!required && !hasRequiredCredentials) {
    return null;
  }

  const parsed = RizliveEnvSchema.safeParse(env);

  if (!parsed.success) {
    throw new Error(
      `Invalid Rizlive configuration: ${parsed.error.message}`,
    );
  }

  return parsed.data;
}