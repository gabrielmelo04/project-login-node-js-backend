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

  // CRYPTO_KEY: z.string(),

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

  // JWT_SECRET: z.string(),
  // JWT_EXPIRES_IN: z.string(),
  // JWT_ALGORITHM: z.enum(["HS256", "HS384", "HS512"]).default("HS256"),
  // JWT_REFRESH_TOKEN_EXPIRES: z.coerce.number().default(4),

  // SALT_ROUNDS: z.coerce.number().default(8),
});

const parsed = envSchema.parse(process.env);

// if ((parsed.NODE_ENV === "dev" || parsed.NODE_ENV === "production") && !parsed.DATABASE_URL) {
// 	throw new Error("DATABASE_URL é obrigatória em ambiente de produção ou desenvolvimento");
// }

export const env = parsed;
