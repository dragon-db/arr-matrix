/**
 * arr-matrix API Entry Point
 * Starts the Fastify server
 * 
 * IMPORTANT: This file loads .env BEFORE importing other modules
 * to ensure environment variables are available during module initialization
 */

import { config as dotenvConfig } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Global error handlers to prevent server crashes
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  // Don't exit - try to keep the server running
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit - try to keep the server running
});

// Try multiple locations for .env file
const possiblePaths = [
  resolve(process.cwd(), '.env'),                    // Current working directory
  resolve(process.cwd(), '..', '..', '.env'),        // Project root from apps/api
  resolve(__dirname, '..', '..', '..', '..', '.env'), // Project root from src/
  resolve(__dirname, '..', '.env'),                  // apps/api root
];

let envLoaded = false;
for (const envPath of possiblePaths) {
  const result = dotenvConfig({ path: envPath });
  if (!result.error) {
    console.log('✅ Loaded .env from:', envPath);
    envLoaded = true;
    break;
  }
}

if (!envLoaded) {
  console.warn('⚠️  No .env file found. Searched locations:');
  possiblePaths.forEach(p => console.warn(`   - ${p}`));
  console.warn('   Using environment variables from system or defaults');
}

// NOW import the rest of the application (after dotenv has loaded)
async function bootstrap() {
  // Dynamic import to ensure env vars are loaded first
  const { createServer } = await import('./server.js');
  const { config } = await import('./config/env.js');

  // Log configuration status at startup
  console.log('\n📋 Configuration Status:');
  console.log(`   - Prowlarr: ${config.prowlarr.isConfigured ? '✅ Configured' : '❌ Not configured'}`);
  console.log(`   - Jackett:  ${config.jackett.isConfigured ? '✅ Configured' : '❌ Not configured'}`);
  console.log(`   - Radarr:   ${config.radarr.isConfigured ? '✅ Configured' : '❌ Not configured'}`);
  console.log(`   - Sonarr:   ${config.sonarr.isConfigured ? '✅ Configured' : '❌ Not configured'}`);
  
  // Debug: Show actual values if DEBUG_ENV is set
  if (process.env.DEBUG_ENV === 'true') {
    console.log('\n🔍 Debug - Loaded values:');
    console.log(`   PROWLARR_URL: ${config.prowlarr.url || '(not set)'}`);
    console.log(`   RADARR_URL: ${config.radarr.url || '(not set)'}`);
    console.log(`   SONARR_URL: ${config.sonarr.url || '(not set)'}`);
  }
  
  console.log('');

  const server = await createServer();

  try {
    await server.listen({ port: config.port, host: config.host });
    console.log(`🚀 arr-matrix API running at http://${config.host}:${config.port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
