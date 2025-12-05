/**
 * Health check routes
 */

import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { config } from '../config/env.js';
import { ProwlarrService } from '../services/prowlarr.service.js';
import { JackettService } from '../services/jackett.service.js';
import { RadarrService } from '../services/radarr.service.js';
import { SonarrService } from '../services/sonarr.service.js';

/** Service health info */
interface ServiceHealth {
  name: string;
  url: string;
  healthy: boolean;
  version?: string;
  error?: string;
}

/** Health response */
interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  services: ServiceHealth[];
  timestamp: string;
}

export async function healthRoutes(server: FastifyInstance): Promise<void> {
  /** Basic health check */
  server.get('/health', async (_request: FastifyRequest, reply: FastifyReply) => {
    const services: ServiceHealth[] = [];

    // Check Prowlarr
    if (config.prowlarr.isConfigured) {
      const prowlarr = new ProwlarrService();
      const health = await prowlarr.checkHealth();
      services.push(health);
    } else {
      services.push({
        name: 'Prowlarr',
        url: config.prowlarr.url || 'Not configured',
        healthy: false,
        error: 'Not configured - set PROWLARR_URL and PROWLARR_API_KEY',
      });
    }

    // Check Jackett
    if (config.jackett.isConfigured) {
      const jackett = new JackettService();
      const health = await jackett.checkHealth();
      services.push(health);
    } else {
      services.push({
        name: 'Jackett',
        url: config.jackett.url || 'Not configured',
        healthy: false,
        error: 'Not configured - set JACKETT_URL and JACKETT_API_KEY',
      });
    }

    // Check Radarr
    if (config.radarr.isConfigured) {
      const radarr = new RadarrService();
      const health = await radarr.checkHealth();
      services.push(health);
    } else {
      services.push({
        name: 'Radarr',
        url: config.radarr.url || 'Not configured',
        healthy: false,
        error: 'Not configured - set RADARR_URL and RADARR_API_KEY',
      });
    }

    // Check Sonarr
    if (config.sonarr.isConfigured) {
      const sonarr = new SonarrService();
      const health = await sonarr.checkHealth();
      services.push(health);
    } else {
      services.push({
        name: 'Sonarr',
        url: config.sonarr.url || 'Not configured',
        healthy: false,
        error: 'Not configured - set SONARR_URL and SONARR_API_KEY',
      });
    }

    // Calculate status - only count configured services
    const configuredServices = services.filter((s) => !s.error?.includes('Not configured'));
    const allHealthy = configuredServices.length > 0 && configuredServices.every((s) => s.healthy);
    const anyHealthy = configuredServices.some((s) => s.healthy);

    const response: HealthResponse = {
      status: configuredServices.length === 0 
        ? 'unhealthy' 
        : allHealthy 
          ? 'healthy' 
          : anyHealthy 
            ? 'degraded' 
            : 'unhealthy',
      services,
      timestamp: new Date().toISOString(),
    };

    return reply.send(response);
  });

  /** Simple ping endpoint */
  server.get('/ping', async (_request: FastifyRequest, reply: FastifyReply) => {
    return reply.send({ pong: true, timestamp: Date.now() });
  });
}

