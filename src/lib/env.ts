import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PRICE_FREE: z.string().optional(),
  STRIPE_PRICE_MONTHLY: z.string().optional(),
  STRIPE_PRICE_YEARLY: z.string().optional(),
  APP_URL: z.string().default("http://localhost:3000"),
  SESSION_SECRET: z.string().default("dev-session-secret-change-me"),
  EMAIL_FROM: z.string().default("hello@example.com"),
  EMAIL_PROVIDER_API_KEY: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.warn("Environment parsing failed; using safe development fallbacks.");
}

export const env = parsed.success
  ? parsed.data
  : {
      NODE_ENV: "development" as const,
      APP_URL: "http://localhost:3000",
      SESSION_SECRET: "dev-session-secret-change-me",
      EMAIL_FROM: "hello@example.com",
    };

export const isDatabaseConfigured = Boolean(env.DATABASE_URL);
export const isRedisConfigured = Boolean(env.REDIS_URL);
export const isStripeConfigured = Boolean(env.STRIPE_SECRET_KEY);
