/**
 * Sonarr routes
 * Queue management and interactive search
 */

import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { withAuth } from '../middleware/auth.js';
import { config } from '../config/env.js';
import { SonarrService } from '../services/sonarr.service.js';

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

interface EpisodeSearchQuery {
  episodeId?: string;
  seasonNumber?: string;
}

interface DownloadBody {
  guid: string;
  indexerId: number;
  episodeIds?: number[];
  seasonNumber?: number;
}

export async function sonarrRoutes(server: FastifyInstance): Promise<void> {
  const auth = withAuth(server);

  // Check if Sonarr is configured
  server.addHook('onRequest', async (_request, reply) => {
    if (!config.sonarr.isConfigured) {
      return reply.status(503).send({
        success: false,
        error: 'Service Unavailable',
        message: 'Sonarr is not configured',
      });
    }
  });

  /** Get download queue */
  server.get<{ Querystring: QueueQuery }>(
    '/queue',
    { ...auth },
    async (request: FastifyRequest<{ Querystring: QueueQuery }>, reply: FastifyReply) => {
      const { page, pageSize, sortKey, sortDirection } = request.query;
      const sonarr = new SonarrService();
      const queue = await sonarr.getQueue({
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
      const sonarr = new SonarrService();
      await sonarr.removeFromQueue(Number(id));
      return reply.send({ success: true, message: 'Item removed from queue' });
    }
  );

  /** Retry queue item */
  server.post<{ Params: QueueParams }>(
    '/queue/:id/retry',
    { ...auth },
    async (request: FastifyRequest<{ Params: QueueParams }>, reply: FastifyReply) => {
      const { id } = request.params;
      const sonarr = new SonarrService();
      await sonarr.removeFromQueue(Number(id), { blocklist: false });
      return reply.send({ success: true, message: 'Item removed, please search again' });
    }
  );

  /** Get all series */
  server.get('/series', { ...auth }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const sonarr = new SonarrService();
    const series = await sonarr.getSeries();
    return reply.send({ success: true, data: series });
  });

  /** Get single series */
  server.get<{ Params: { id: string } }>(
    '/series/:id',
    { ...auth },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params;
      const sonarr = new SonarrService();
      const series = await sonarr.getSeriesById(Number(id));
      return reply.send({ success: true, data: series });
    }
  );

  /** Get episodes for a series */
  server.get<{ Params: { id: string } }>(
    '/series/:id/episodes',
    { ...auth },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params;
      const sonarr = new SonarrService();
      const episodes = await sonarr.getEpisodes(Number(id));
      return reply.send({ success: true, data: episodes });
    }
  );

  /** Interactive search for a series/episode */
  server.get<{ Params: SearchParams; Querystring: EpisodeSearchQuery }>(
    '/series/:id/search',
    { ...auth },
    async (
      request: FastifyRequest<{ Params: SearchParams; Querystring: EpisodeSearchQuery }>,
      reply: FastifyReply
    ) => {
      const { id } = request.params;
      const { episodeId, seasonNumber } = request.query;
      const sonarr = new SonarrService();

      let releases;
      if (episodeId) {
        releases = await sonarr.interactiveSearchEpisode(Number(episodeId));
      } else if (seasonNumber) {
        releases = await sonarr.interactiveSearchSeason(Number(id), Number(seasonNumber));
      } else {
        releases = await sonarr.interactiveSearchSeries(Number(id));
      }

      return reply.send({ success: true, data: releases });
    }
  );

  /** Download a release */
  server.post<{ Params: SearchParams; Body: DownloadBody }>(
    '/series/:id/download',
    { ...auth },
    async (
      request: FastifyRequest<{ Params: SearchParams; Body: DownloadBody }>,
      reply: FastifyReply
    ) => {
      const { id } = request.params;
      const { guid, indexerId, episodeIds, seasonNumber } = request.body;
      const sonarr = new SonarrService();
      await sonarr.downloadRelease({
        guid,
        indexerId,
        seriesId: Number(id),
        episodeIds,
        seasonNumber,
      });
      return reply.send({ success: true, message: 'Release sent to download client' });
    }
  );

  /** Get Sonarr status */
  server.get('/status', { ...auth }, async (_request: FastifyRequest, reply: FastifyReply) => {
    const sonarr = new SonarrService();
    const health = await sonarr.checkHealth();
    return reply.send({ success: true, data: health });
  });
}

