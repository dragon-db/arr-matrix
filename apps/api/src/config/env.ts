/**
 * Environment configuration
 * All environment variables are loaded and validated here
 */

import { z } from 'zod';

// Debug: Log raw env vars (only in development)
const DEBUG_ENV = process.env.DEBUG_ENV === 'true';

if (DEBUG_ENV) {
  console.log('\n🔍 Debug: Raw environment variables:');
  console.log('   PROWLARR_URL:', process.env.PROWLARR_URL || '(not set)');
  console.log('   PROWLARR_API_KEY:', process.env.PROWLARR_API_KEY ? '****' : '(not set)');
  console.log('   JACKETT_URL:', process.env.JACKETT_URL || '(not set)');
  console.log('   RADARR_URL:', process.env.RADARR_URL || '(not set)');
  console.log('   SONARR_URL:', process.env.SONARR_URL || '(not set)');
}

// More lenient URL validation - just check it starts with http:// or https://
const urlSchema = z.string().refine(
  (val) => val.startsWith('http://') || val.startsWith('https://'),
  { message: 'Must be a valid URL starting with http:// or https://' }
);

const envSchema = z.object({
  // Server config
  PORT: z.string().default('3000').transform(Number),
  HOST: z.string().default('0.0.0.0'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  // Authentication
  AUTH_USERNAME: z.string().default('admin'),
  AUTH_PASSWORD: z.string().default('changeme'),

  // Prowlarr - use transform to handle empty strings
  PROWLARR_URL: z.string().optional().transform(val => val && val.trim() !== '' ? val.trim() : undefined),
  PROWLARR_API_KEY: z.string().optional().transform(val => val && val.trim() !== '' ? val.trim() : undefined),

  // Jackett
  JACKETT_URL: z.string().optional().transform(val => val && val.trim() !== '' ? val.trim() : undefined),
  JACKETT_API_KEY: z.string().optional().transform(val => val && val.trim() !== '' ? val.trim() : undefined),

  // Radarr
  RADARR_URL: z.string().optional().transform(val => val && val.trim() !== '' ? val.trim() : undefined),
  RADARR_API_KEY: z.string().optional().transform(val => val && val.trim() !== '' ? val.trim() : undefined),

  // Sonarr
  SONARR_URL: z.string().optional().transform(val => val && val.trim() !== '' ? val.trim() : undefined),
  SONARR_API_KEY: z.string().optional().transform(val => val && val.trim() !== '' ? val.trim() : undefined),
});

type EnvConfig = z.infer<typeof envSchema>;

function loadEnv(): EnvConfig {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error('❌ Invalid environment variables:');
    console.error(result.error.flatten().fieldErrors);
    process.exit(1);
  }

  return result.data;
}

const env = loadEnv();

/** Application configuration */
export const config = {
  port: env.PORT,
  host: env.HOST,
  nodeEnv: env.NODE_ENV,
  isDev: env.NODE_ENV === 'development',
  isProd: env.NODE_ENV === 'production',

  auth: {
    username: env.AUTH_USERNAME,
    password: env.AUTH_PASSWORD,
  },

  prowlarr: {
    url: env.PROWLARR_URL,
    apiKey: env.PROWLARR_API_KEY,
    isConfigured: Boolean(env.PROWLARR_URL && env.PROWLARR_API_KEY),
  },

  jackett: {
    url: env.JACKETT_URL,
    apiKey: env.JACKETT_API_KEY,
    isConfigured: Boolean(env.JACKETT_URL && env.JACKETT_API_KEY),
  },

  radarr: {
    url: env.RADARR_URL,
    apiKey: env.RADARR_API_KEY,
    isConfigured: Boolean(env.RADARR_URL && env.RADARR_API_KEY),
  },

  sonarr: {
    url: env.SONARR_URL,
    apiKey: env.SONARR_API_KEY,
    isConfigured: Boolean(env.SONARR_URL && env.SONARR_API_KEY),
  },
} as const;

export type Config = typeof config;
