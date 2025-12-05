/**
 * Prowlarr-specific routes
 * Provides dedicated endpoints for Prowlarr API
 */

import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { withAuth } from '../middleware/auth.js';
import { config } from '../config/env.js';
import { ProwlarrService } from '../services/prowlarr.service.js';

/** Search query parameters from URL */
interface SearchQuery {
  query?: string;
  indexerIds?: string;
  categories?: string;
  type?: string;
  limit?: string;
  offset?: string;
}

/** Internal search params */
interface ProwlarrSearchParams {
  query?: string;
  indexerIds?: number[];
  categories?: number[];
  type?: 'search' | 'tvsearch' | 'movie' | 'music' | 'book';
  limit?: number;
  offset?: number;
}

/** Download request body */
interface DownloadBody {
  guid: string;
  indexerId: number;
}

export async function prowlarrRoutes(server: FastifyInstance): Promise<void> {
  const auth = withAuth(server);

  // Check if Prowlarr is configured
  server.addHook('onRequest', async (_request, reply) => {
    if (!config.prowlarr.isConfigured) {
      return reply.status(503).send({
        success: false,
        error: 'Service Unavailable',
        message: 'Prowlarr is not configured. Set PROWLARR_URL and PROWLARR_API_KEY environment variables.',
      });
    }
  });

  /** Get all indexers */
  server.get('/indexers', { ...auth }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const prowlarr = new ProwlarrService();
    const indexers = await prowlarr.getIndexers();
    return reply.send({ success: true, data: indexers });
  });

  /** Get Prowlarr status/health */
  server.get('/status', { ...auth }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const prowlarr = new ProwlarrService();
    const health = await prowlarr.checkHealth();
    return reply.send({ success: true, data: health });
  });

  /**
   * Search for releases via Prowlarr
   * GET /api/prowlarr/search?query=...&indexerIds=...&categories=...&type=...&limit=...&offset=...
   */
  server.get<{ Querystring: SearchQuery }>(
    '/search',
    { ...auth },
    async (request: FastifyRequest<{ Querystring: SearchQuery }>, reply: FastifyReply) => {
      const { query, indexerIds, categories, type, limit, offset } = request.query;

      if (!query) {
        return reply.status(400).send({
          success: false,
          error: 'Bad Request',
          message: 'Query parameter is required',
        });
      }

      // Parse query parameters into ProwlarrSearchParams
      const searchParams: ProwlarrSearchParams = {
        query,
        type: (type as ProwlarrSearchParams['type']) || 'search',
        limit: limit ? Number(limit) : 500,
        offset: offset ? Number(offset) : 0,
      };

      // Parse indexerIds (comma-separated or -1 for all)
      if (indexerIds) {
        const ids = indexerIds.split(',').map((id) => Number(id.trim())).filter((n) => !isNaN(n));
        if (ids.length > 0) {
          searchParams.indexerIds = ids;
        }
      }

      // Parse categories (comma-separated)
      if (categories) {
        const cats = categories.split(',').map((cat) => Number(cat.trim())).filter((n) => !isNaN(n));
        if (cats.length > 0) {
          searchParams.categories = cats;
        }
      }

      const prowlarr = new ProwlarrService();
      
      // Return raw Prowlarr results (not normalized)
      const results = await prowlarr.searchRaw(searchParams);
      
      return reply.send({
        success: true,
        data: results,
        total: results.length,
      });
    }
  );

  /**
   * Download a release via Prowlarr
   * POST /api/prowlarr/download
   */
  server.post<{ Body: DownloadBody }>(
    '/download',
    { ...auth },
    async (request: FastifyRequest<{ Body: DownloadBody }>, reply: FastifyReply) => {
      const { guid, indexerId } = request.body;

      if (!guid || indexerId === undefined) {
        return reply.status(400).send({
          success: false,
          error: 'Bad Request',
          message: 'guid and indexerId are required',
        });
      }

      const prowlarr = new ProwlarrService();
      const result = await prowlarr.download({ guid, indexerId });
      
      return reply.send({
        success: true,
        data: result,
        message: 'Release sent to download client',
      });
    }
  );
}

