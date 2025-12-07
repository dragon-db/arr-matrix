/**
 * API Routes Registration
 * Registers all API route handlers
 */

import { FastifyInstance } from 'fastify';
import { healthRoutes } from './health.js';
import { authRoutes } from './auth.js';
import { configRoutes } from './config.js';
import { searchRoutes } from './search.js';
import { prowlarrRoutes } from './prowlarr.js';
import { jackettRoutes } from './jackett.js';
import { radarrRoutes } from './radarr.js';
import { sonarrRoutes } from './sonarr.js';

/** Register all routes under /api prefix */
export async function registerRoutes(server: FastifyInstance): Promise<void> {
  // Public routes (no auth required)
  await server.register(healthRoutes, { prefix: '/api' });
  await server.register(authRoutes, { prefix: '/api/auth' });

  // Protected routes (auth required)
  await server.register(configRoutes, { prefix: '/api' });
  await server.register(searchRoutes, { prefix: '/api' });
  await server.register(prowlarrRoutes, { prefix: '/api/prowlarr' });
  await server.register(jackettRoutes, { prefix: '/api/jackett' });
  await server.register(radarrRoutes, { prefix: '/api/radarr' });
  await server.register(sonarrRoutes, { prefix: '/api/sonarr' });
}

