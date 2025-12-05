/**
 * Radarr routes
 * Queue management and interactive search
 */

import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { withAuth } from '../middleware/auth.js';
import { config } from '../config/env.js';
import { RadarrService } from '../services/radarr.service.js';

interface QueueParams {
  id: string;
}

interface QueueQuery {
  page?: string;
  pageSize?: string;
  sortKey?: string;
  sortDirection?: string;
}

interface SearchParams {
  id: string;
}

interface DownloadBody {
  guid: string;
  indexerId: number;
}

export async function radarrRoutes(server: FastifyInstance): Promise<void> {
  const auth = withAuth(server);

  // Check if Radarr is configured
  server.addHook('onRequest', async (_request, reply) => {
    if (!config.radarr.isConfigured) {
      return reply.status(503).send({
        success: false,
        error: 'Service Unavailable',
        message: 'Radarr is not configured',
      });
    }
  });

  /** Get download queue */
  server.get<{ Querystring: QueueQuery }>(
    '/queue',
    { ...auth },
    async (request: FastifyRequest<{ Querystring: QueueQuery }>, reply: FastifyReply) => {
      const { page, pageSize, sortKey, sortDirection } = request.query;
      const radarr = new RadarrService();
      const queue = await radarr.getQueue({
        page: page ? Number(page) : undefined,
        pageSize: pageSize ? Number(pageSize) : undefined,
        sortKey,
        sortDirection: sortDirection as 'ascending' | 'descending' | undefined,
      });
      return reply.send({ success: true, data: queue });
    }
  );

  /** Remove item from queue */
  server.delete<{ Params: QueueParams }>(
    '/queue/:id',
    { ...auth },
    async (request: FastifyRequest<{ Params: QueueParams }>, reply: FastifyReply) => {
      const { id } = request.params;
      const radarr = new RadarrService();
      await radarr.removeFromQueue(Number(id));
      return reply.send({ success: true, message: 'Item removed from queue' });
    }
  );

  /** Retry queue item */
  server.post<{ Params: QueueParams }>(
    '/queue/:id/retry',
    { ...auth },
    async (request: FastifyRequest<{ Params: QueueParams }>, reply: FastifyReply) => {
      // Radarr doesn't have a direct retry - we need to remove and re-search
      // For now, just remove the failed item
      const { id } = request.params;
      const radarr = new RadarrService();
      await radarr.removeFromQueue(Number(id), { blocklist: false });
      return reply.send({ success: true, message: 'Item removed, please search again' });
    }
  );

  /** Get all movies */
  server.get('/movies', { ...auth }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const radarr = new RadarrService();
    const movies = await radarr.getMovies();
    return reply.send({ success: true, data: movies });
  });

  /** Get single movie */
  server.get<{ Params: { id: string } }>(
    '/movies/:id',
    { ...auth },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params;
      const radarr = new RadarrService();
      const movie = await radarr.getMovie(Number(id));
      return reply.send({ success: true, data: movie });
    }
  );

  /** Interactive search for a movie */
  server.get<{ Params: SearchParams }>(
    '/movies/:id/search',
    { ...auth },
    async (request: FastifyRequest<{ Params: SearchParams }>, reply: FastifyReply) => {
      const { id } = request.params;
      const radarr = new RadarrService();
      const releases = await radarr.interactiveSearch(Number(id));
      return reply.send({ success: true, data: releases });
    }
  );

  /** Download a release for a movie */
  server.post<{ Params: SearchParams; Body: DownloadBody }>(
    '/movies/:id/download',
    { ...auth },
    async (
      request: FastifyRequest<{ Params: SearchParams; Body: DownloadBody }>,
      reply: FastifyReply
    ) => {
      const { id } = request.params;
      const { guid, indexerId } = request.body;
      const radarr = new RadarrService();
      await radarr.downloadRelease({
        guid,
        indexerId,
        movieId: Number(id),
      });
      return reply.send({ success: true, message: 'Release sent to download client' });
    }
  );

  /** Get Radarr status */
  server.get('/status', { ...auth }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const radarr = new RadarrService();
    const health = await radarr.checkHealth();
    return reply.send({ success: true, data: health });
  });
}

