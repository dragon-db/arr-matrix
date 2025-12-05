/**
 * Sonarr API Service
 * Handles all Sonarr API interactions
 */

import { BaseHttpService } from './base-http.service.js';
import { config } from '../config/env.js';

/** Sonarr system status response */
interface SonarrStatus {
  version: string;
  appName: string;
}

/** Service health info */
interface ServiceHealth {
  name: string;
  url: string;
  healthy: boolean;
  version?: string;
  error?: string;
}

/** Sonarr series - using unknown for flexibility */
type SonarrSeries = Record<string, unknown>;

/** Sonarr episode */
type SonarrEpisode = Record<string, unknown>;

/** Sonarr queue response */
interface SonarrQueueResponse {
  page: number;
  pageSize: number;
  sortKey: string;
  sortDirection: string;
  totalRecords: number;
  records: unknown[];
}

/** Sonarr release */
type SonarrRelease = Record<string, unknown>;

/** Sonarr download request */
interface SonarrDownloadRequest {
  guid: string;
  indexerId: number;
  seriesId: number;
  episodeIds?: number[];
  seasonNumber?: number;
}

/** Queue query parameters */
interface QueueParams {
  page?: number;
  pageSize?: number;
  sortKey?: string;
  sortDirection?: 'ascending' | 'descending';
  includeSeries?: boolean;
  includeEpisode?: boolean;
}

/** Remove from queue options */
interface RemoveQueueOptions {
  blocklist?: boolean;
  removeFromClient?: boolean;
}

export class SonarrService extends BaseHttpService {
  constructor() {
    super(
      {
        baseUrl: config.sonarr.url || '',
        apiKey: config.sonarr.apiKey || '',
      },
      'Sonarr'
    );
  }

  /** Check Sonarr health/connectivity */
  async checkHealth(): Promise<ServiceHealth> {
    try {
      const status = await this.get<SonarrStatus>('/api/v3/system/status');
      return {
        name: 'Sonarr',
        url: config.sonarr.url || '',
        healthy: true,
        version: status.version,
      };
    } catch (error) {
      return {
        name: 'Sonarr',
        url: config.sonarr.url || '',
        healthy: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /** Get all series */
  async getSeries(): Promise<SonarrSeries[]> {
    return this.get<SonarrSeries[]>('/api/v3/series');
  }

  /** Get a single series by ID */
  async getSeriesById(seriesId: number): Promise<SonarrSeries> {
    return this.get<SonarrSeries>(`/api/v3/series/${seriesId}`);
  }

  /** Get episodes for a series */
  async getEpisodes(seriesId: number): Promise<SonarrEpisode[]> {
    return this.get<SonarrEpisode[]>(`/api/v3/episode?seriesId=${seriesId}`);
  }

  /** Get download queue */
  async getQueue(params: QueueParams = {}): Promise<SonarrQueueResponse> {
    const queryParams = new URLSearchParams();

    if (params.page) queryParams.set('page', String(params.page));
    if (params.pageSize) queryParams.set('pageSize', String(params.pageSize));
    if (params.sortKey) queryParams.set('sortKey', params.sortKey);
    if (params.sortDirection) queryParams.set('sortDirection', params.sortDirection);
    queryParams.set('includeSeries', String(params.includeSeries ?? true));
    queryParams.set('includeEpisode', String(params.includeEpisode ?? true));

    return this.get<SonarrQueueResponse>(`/api/v3/queue?${queryParams.toString()}`);
  }

  /** Remove item from queue */
  async removeFromQueue(
    queueId: number,
    options: RemoveQueueOptions = {}
  ): Promise<void> {
    const queryParams = new URLSearchParams();
    queryParams.set('removeFromClient', String(options.removeFromClient ?? true));
    queryParams.set('blocklist', String(options.blocklist ?? false));

    await this.delete(`/api/v3/queue/${queueId}?${queryParams.toString()}`);
  }

  /** Interactive search for entire series */
  async interactiveSearchSeries(seriesId: number): Promise<SonarrRelease[]> {
    return this.get<SonarrRelease[]>(`/api/v3/release?seriesId=${seriesId}`);
  }

  /** Interactive search for a season */
  async interactiveSearchSeason(
    seriesId: number,
    seasonNumber: number
  ): Promise<SonarrRelease[]> {
    return this.get<SonarrRelease[]>(
      `/api/v3/release?seriesId=${seriesId}&seasonNumber=${seasonNumber}`
    );
  }

  /** Interactive search for a specific episode */
  async interactiveSearchEpisode(episodeId: number): Promise<SonarrRelease[]> {
    return this.get<SonarrRelease[]>(`/api/v3/release?episodeId=${episodeId}`);
  }

  /** Download a specific release */
  async downloadRelease(params: SonarrDownloadRequest): Promise<void> {
    await this.post('/api/v3/release', {
      guid: params.guid,
      indexerId: params.indexerId,
      seriesId: params.seriesId,
      episodeIds: params.episodeIds,
      seasonNumber: params.seasonNumber,
    });
  }

  /** Trigger automatic search for a series */
  async automaticSearchSeries(seriesId: number): Promise<void> {
    await this.post('/api/v3/command', {
      name: 'SeriesSearch',
      seriesId,
    });
  }

  /** Trigger automatic search for a season */
  async automaticSearchSeason(seriesId: number, seasonNumber: number): Promise<void> {
    await this.post('/api/v3/command', {
      name: 'SeasonSearch',
      seriesId,
      seasonNumber,
    });
  }

  /** Refresh series metadata */
  async refreshSeries(seriesId: number): Promise<void> {
    await this.post('/api/v3/command', {
      name: 'RefreshSeries',
      seriesId,
    });
  }
}

