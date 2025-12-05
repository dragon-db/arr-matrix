/**
 * Configuration routes
 * Returns safe configuration info (no secrets exposed)
 */

import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { config } from '../config/env.js';
import { withAuth } from '../middleware/auth.js';

/** Mask API key to show only first 4 characters */
function maskApiKey(key: string | undefined): string {
  if (!key) return 'Not configured';
  if (key.length <= 4) return '****';
  return key.substring(0, 4) + '****' + key.substring(key.length - 2);
}

export interface ServiceConfig {
  name: string;
  url: string | null;
  apiKey: string;
  isConfigured: boolean;
}

export interface ConfigResponse {
  services: ServiceConfig[];
  environment: string;
}

export async function configRoutes(server: FastifyInstance): Promise<void> {
  const auth = withAuth(server);

  /** Get current configuration (with masked secrets) */
  server.get('/config', { ...auth }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const services: ServiceConfig[] = [
      {
        name: 'Prowlarr',
        url: config.prowlarr.url || null,
        apiKey: maskApiKey(config.prowlarr.apiKey),
        isConfigured: config.prowlarr.isConfigured,
      },
      {
        name: 'Jackett',
        url: config.jackett.url || null,
        apiKey: maskApiKey(config.jackett.apiKey),
        isConfigured: config.jackett.isConfigured,
      },
      {
        name: 'Radarr',
        url: config.radarr.url || null,
        apiKey: maskApiKey(config.radarr.apiKey),
        isConfigured: config.radarr.isConfigured,
      },
      {
        name: 'Sonarr',
        url: config.sonarr.url || null,
        apiKey: maskApiKey(config.sonarr.apiKey),
        isConfigured: config.sonarr.isConfigured,
      },
    ];

    const response: ConfigResponse = {
      services,
      environment: config.nodeEnv,
    };

    return reply.send({ success: true, data: response });
  });
}

