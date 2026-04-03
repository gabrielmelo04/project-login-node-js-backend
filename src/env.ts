import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .string()
    .transform((v) => v.trim().toLowerCase())
    .refine((v) => ['dev', 'test', 'production'].includes(v), {
      message: 'NODE_ENV deve ser "dev", "test" ou "production"',
    })
    .default('dev'),
  PORT: z.coerce.number().default(3333),
  HOST: z.string().default('0.0.0.0'),

  CRYPTO_KEY: z.string(),

  DATABASE_URL: z
    .string()
    .url()
    .refine(
      (val) => {
        const protocol = new URL(val).protocol;
        return protocol === 'postgres:' || protocol === 'postgresql:';
      },
      {
        message: 'DATABASE_URL deve começar com postgres:// ou postgresql://',
      },
    ),
  DATABASE_URL_TEST: z.string().url().optional(),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET deve ter pelo menos 32 caracteres (base32)'),
  JWT_EXPIRES_IN: z.string().default('30s'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('2m'),

  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_SECURE: z
    .union([z.boolean(), z.string()])
    .transform((v) => (typeof v === 'boolean' ? v : v.toLowerCase() === 'true'))
    .default(false),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),

  SALT_ROUNDS: z.coerce.number().default(8),

  R2_ACCESS_KEY_ID: z.string(),
  R2_SECRET_ACCESS_KEY: z.string(),
  R2_BUCKET: z.string(),
  R2_ENDPOINT: z.string(),
  R2_PUBLIC_URL: z.string(),

  GOOGLE_CLIENT_ID: z.string(),
  GOOGLE_CLIENT_SECRET: z.string(),
  GOOGLE_REDIRECT_URI: z.string().url(),

  URL_FRONTEND: z.string().url().default('http://localhost:5173'),
});

const parsed = envSchema.parse(process.env);

// if ((parsed.NODE_ENV === "dev" || parsed.NODE_ENV === "production") && !parsed.DATABASE_URL) {
// 	throw new Error("DATABASE_URL é obrigatória em ambiente de produção ou desenvolvimento");
// }

export const env = parsed;
