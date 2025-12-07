/**
 * Unified search routes
 * Search across Prowlarr and Jackett with graceful error handling
 */

import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { withAuth } from '../middleware/auth.js';
import { config } from '../config/env.js';
import { ProwlarrService } from '../services/prowlarr.service.js';
import { JackettService } from '../services/jackett.service.js';

/** Search query parameters from URL */
interface SearchQuery {
  query?: string;
  source?: 'prowlarr' | 'jackett' | 'all';
  indexerIds?: string; // Comma-separated Prowlarr indexer IDs (numbers)
  jackettIndexers?: string; // Comma-separated Jackett indexer IDs (strings)
  categories?: string;
  limit?: string;
}

/** Internal search params */
interface SearchParams {
  query: string;
  source?: 'prowlarr' | 'jackett' | 'all';
  indexerIds?: string[]; // Prowlarr indexer IDs
  jackettIndexers?: string[]; // Jackett indexer IDs
  categories?: number[];
  limit?: number;
}

/** Download request body */
interface DownloadBody {
  source: 'prowlarr' | 'jackett';
  guid: string;
  indexerId: string | number;
  title?: string;
}

/** Search response */
interface SearchResponse {
  results: unknown[];
  total: number;
  prowlarrCount?: number;
  jackettCount?: number;
  errors?: {
    prowlarr?: string;
    jackett?: string;
  };
}

export async function searchRoutes(server: FastifyInstance): Promise<void> {
  const auth = withAuth(server);

  /** Unified search endpoint */
  server.get<{ Querystring: SearchQuery }>(
    '/search',
    { ...auth },
    async (
      request: FastifyRequest<{ Querystring: SearchQuery }>,
      reply: FastifyReply
    ) => {
      const { query, source = 'all', indexerIds, jackettIndexers, categories, limit } = request.query;

      if (!query) {
        return reply.status(400).send({
          success: false,
          error: 'Bad Request',
          message: 'Query parameter is required',
        });
      }

      const searchParams: SearchParams = {
        query,
        source,
        indexerIds: indexerIds ? indexerIds.split(',') : undefined,
        jackettIndexers: jackettIndexers ? jackettIndexers.split(',') : undefined,
        categories: categories ? categories.split(',').map(Number) : undefined,
        limit: limit ? Number(limit) : undefined,
      };

      const results: unknown[] = [];
      let prowlarrCount = 0;
      let jackettCount = 0;
      const errors: { prowlarr?: string; jackett?: string } = {};

      // Check if at least one service is configured for the requested source
      const prowlarrRequested = source === 'all' || source === 'prowlarr';
      const jackettRequested = source === 'all' || source === 'jackett';
      
      // Check if the specifically requested service is configured
      if (source === 'prowlarr' && !config.prowlarr.isConfigured) {
        return reply.status(503).send({
          success: false,
          error: 'Service Unavailable',
          message: 'Prowlarr is not configured. Set PROWLARR_URL and PROWLARR_API_KEY.',
        });
      }
      
      if (source === 'jackett' && !config.jackett.isConfigured) {
        return reply.status(503).send({
          success: false,
          error: 'Service Unavailable',
          message: 'Jackett is not configured. Set JACKETT_URL and JACKETT_API_KEY.',
        });
      }
      
      // For 'all' source, check if at least one is configured
      if (source === 'all' && !config.prowlarr.isConfigured && !config.jackett.isConfigured) {
        return reply.status(503).send({
          success: false,
          error: 'Service Unavailable',
          message: 'No search services are configured. Please configure Prowlarr or Jackett.',
        });
      }

      // Search Prowlarr (with error handling)
      if (prowlarrRequested && config.prowlarr.isConfigured) {
        try {
          const prowlarr = new ProwlarrService();
          const prowlarrResults = await prowlarr.search({
            query: searchParams.query,
            indexerIds: searchParams.indexerIds?.map(Number).filter((n: number) => !isNaN(n)),
            categories: searchParams.categories,
            limit: searchParams.limit,
          });
          results.push(...prowlarrResults);
          prowlarrCount = prowlarrResults.length;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          errors.prowlarr = errorMessage;
          server.log.error(`Prowlarr search failed: ${errorMessage}`);
        }
      } else if (prowlarrRequested && !config.prowlarr.isConfigured) {
        errors.prowlarr = 'Prowlarr is not configured';
      }

      // Search Jackett (with error handling)
      if (jackettRequested && config.jackett.isConfigured) {
        try {
          const jackett = new JackettService();
          const jackettResults = await jackett.search({
            query: searchParams.query,
            indexers: searchParams.jackettIndexers && searchParams.jackettIndexers.length > 0 
              ? searchParams.jackettIndexers 
              : undefined, // If no indexers specified, search all
            categories: searchParams.categories,
          });
          results.push(...jackettResults);
          jackettCount = jackettResults.length;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          errors.jackett = errorMessage;
          server.log.error(`Jackett search failed: ${errorMessage}`);
        }
      } else if (jackettRequested && !config.jackett.isConfigured) {
        errors.jackett = 'Jackett is not configured';
      }

      // If both services failed and were requested, return error
      if (results.length === 0 && Object.keys(errors).length > 0) {
        // Check if all requested services had errors
        const allFailed = 
          (prowlarrRequested && errors.prowlarr) && 
          (jackettRequested && errors.jackett);
        
        if (allFailed) {
          return reply.status(503).send({
            success: false,
            error: 'Service Error',
            message: 'All search services failed',
            errors,
          });
        }
      }

      // Sort by seeders (descending) by default
      type ResultWithSeeders = { seeders?: number };
      results.sort((a, b) => ((b as ResultWithSeeders).seeders || 0) - ((a as ResultWithSeeders).seeders || 0));

      const response: SearchResponse = {
        results: searchParams.limit ? results.slice(0, searchParams.limit) : results,
        total: results.length,
        prowlarrCount,
        jackettCount,
      };

      // Include errors if any (partial success)
      if (Object.keys(errors).length > 0) {
        response.errors = errors;
      }

      return reply.send(response);
    }
  );

  /** Download endpoint - send release to download client */
  server.post<{ Body: DownloadBody }>(
    '/download',
    { ...auth },
    async (
      request: FastifyRequest<{ Body: DownloadBody }>,
      reply: FastifyReply
    ) => {
      const { source, guid, indexerId } = request.body;

      if (!source || !guid || indexerId === undefined) {
        return reply.status(400).send({
          success: false,
          error: 'Bad Request',
          message: 'source, guid, and indexerId are required',
        });
      }

      if (source === 'prowlarr') {
        if (!config.prowlarr.isConfigured) {
          return reply.status(503).send({
            success: false,
            error: 'Service Unavailable',
            message: 'Prowlarr is not configured',
          });
        }
        
        const prowlarr = new ProwlarrService();
        const result = await prowlarr.download({ guid, indexerId: Number(indexerId) });
        return reply.send({ success: true, data: result });
      }

      if (source === 'jackett') {
        if (!config.jackett.isConfigured) {
          return reply.status(503).send({
            success: false,
            error: 'Service Unavailable',
            message: 'Jackett is not configured',
          });
        }
        
        // Jackett doesn't have a native download API - returns download URL
        return reply.send({
          success: true,
          message: 'Use the downloadUrl directly for Jackett releases',
        });
      }

      return reply.status(400).send({
        success: false,
        error: 'Bad Request',
        message: `Source "${source}" is not supported. Use "prowlarr" or "jackett".`,
      });
    }
  );
}

