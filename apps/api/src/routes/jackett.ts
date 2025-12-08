/**
 * Jackett-specific routes
 * Provides dedicated endpoints for Jackett API
 */

import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { withAuth } from '../middleware/auth.js';
import { config } from '../config/env.js';
import { JackettService } from '../services/jackett.service.js';

/** Search query parameters from URL */
interface SearchQuery {
  query?: string;
  indexers?: string;
  categories?: string;
  limit?: string;
}

/** Blackhole download request body */
interface BlackholeDownloadBody {
  blackholeUrl: string;
}

/** Internal search params */
interface JackettSearchParams {
  query?: string;
  indexers?: string[];
  categories?: number[];
  limit?: number;
}

export async function jackettRoutes(server: FastifyInstance): Promise<void> {
  const auth = withAuth(server);

  // Check if Jackett is configured
  server.addHook('onRequest', async (_request, reply) => {
    if (!config.jackett.isConfigured) {
      return reply.status(503).send({
        success: false,
        error: 'Service Unavailable',
        message: 'Jackett is not configured. Set JACKETT_URL and JACKETT_API_KEY environment variables.',
      });
    }
  });

  /** Get all configured indexers */
  server.get('/indexers', { ...auth }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const jackett = new JackettService();
    const indexers = await jackett.getIndexers();
    return reply.send({ success: true, data: indexers });
  });

  /** Get Jackett status/health */
  server.get('/status', { ...auth }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const jackett = new JackettService();
    const health = await jackett.checkHealth();
    return reply.send({ success: true, data: health });
  });

  /**
   * Search for releases via Jackett
   * GET /api/jackett/search?query=...&indexers=...&categories=...&limit=...
   */
  server.get<{ Querystring: SearchQuery }>(
    '/search',
    { ...auth },
    async (request: FastifyRequest<{ Querystring: SearchQuery }>, reply: FastifyReply) => {
      const { query, indexers, categories, limit } = request.query;

      if (!query) {
        return reply.status(400).send({
          success: false,
          error: 'Bad Request',
          message: 'Query parameter is required',
        });
      }

      // Parse query parameters into JackettSearchParams
      const searchParams: JackettSearchParams = {
        query,
        limit: limit ? Number(limit) : undefined,
      };

      // Parse indexers (comma-separated)
      if (indexers) {
        const ids = indexers.split(',').map((id) => id.trim()).filter((id) => id.length > 0);
        if (ids.length > 0) {
          searchParams.indexers = ids;
        }
      }

      // Parse categories (comma-separated)
      if (categories) {
        const cats = categories.split(',').map((cat) => Number(cat.trim())).filter((n) => !isNaN(n));
        if (cats.length > 0) {
          searchParams.categories = cats;
        }
      }

      const jackett = new JackettService();
      const results = await jackett.search(searchParams);
      
      return reply.send({
        success: true,
        data: results,
        total: results.length,
      });
    }
  );

  /**
   * Download torrent to blackhole directory
   * POST /api/jackett/blackhole
   * Calls Jackett's BlackholeLink URL to save torrent to blackhole directory
   */
  server.post<{ Body: BlackholeDownloadBody }>(
    '/blackhole',
    { ...auth },
    async (request: FastifyRequest<{ Body: BlackholeDownloadBody }>, reply: FastifyReply) => {
      const { blackholeUrl } = request.body;

      if (!blackholeUrl) {
        return reply.status(400).send({
          success: false,
          error: 'Bad Request',
          message: 'blackholeUrl is required',
        });
      }

      const jackett = new JackettService();
      const result = await jackett.downloadToBlackhole(blackholeUrl);

      if (result.success) {
        return reply.send({
          success: true,
          message: result.message,
        });
      } else {
        return reply.status(500).send({
          success: false,
          error: 'Download Failed',
          message: result.message,
        });
      }
    }
  );
}
