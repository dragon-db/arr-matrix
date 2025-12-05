/**
 * Radarr API Service
 * Handles all Radarr API interactions
 */

import { BaseHttpService } from './base-http.service.js';
import { config } from '../config/env.js';

/** Radarr system status response */
interface RadarrStatus {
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

/** Radarr movie - using unknown for flexibility */
type RadarrMovie = Record<string, unknown>;

/** Radarr queue response */
interface RadarrQueueResponse {
  page: number;
  pageSize: number;
  sortKey: string;
  sortDirection: string;
  totalRecords: number;
  records: unknown[];
}

/** Radarr release */
type RadarrRelease = Record<string, unknown>;

/** Radarr download request */
interface RadarrDownloadRequest {
  guid: string;
  indexerId: number;
  movieId: number;
}

/** Queue query parameters */
interface QueueParams {
  page?: number;
  pageSize?: number;
  sortKey?: string;
  sortDirection?: 'ascending' | 'descending';
  includeMovie?: boolean;
}

/** Remove from queue options */
interface RemoveQueueOptions {
  blocklist?: boolean;
  removeFromClient?: boolean;
}

export class RadarrService extends BaseHttpService {
  constructor() {
    super(
      {
        baseUrl: config.radarr.url || '',
        apiKey: config.radarr.apiKey || '',
      },
      'Radarr'
    );
  }

  /** Check Radarr health/connectivity */
  async checkHealth(): Promise<ServiceHealth> {
    try {
      const status = await this.get<RadarrStatus>('/api/v3/system/status');
      return {
        name: 'Radarr',
        url: config.radarr.url || '',
        healthy: true,
        version: status.version,
      };
    } catch (error) {
      return {
        name: 'Radarr',
        url: config.radarr.url || '',
        healthy: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /** Get all movies */
  async getMovies(): Promise<RadarrMovie[]> {
    return this.get<RadarrMovie[]>('/api/v3/movie');
  }

  /** Get a single movie by ID */
  async getMovie(movieId: number): Promise<RadarrMovie> {
    return this.get<RadarrMovie>(`/api/v3/movie/${movieId}`);
  }

  /** Get download queue */
  async getQueue(params: QueueParams = {}): Promise<RadarrQueueResponse> {
    const queryParams = new URLSearchParams();

    if (params.page) queryParams.set('page', String(params.page));
    if (params.pageSize) queryParams.set('pageSize', String(params.pageSize));
    if (params.sortKey) queryParams.set('sortKey', params.sortKey);
    if (params.sortDirection) queryParams.set('sortDirection', params.sortDirection);
    queryParams.set('includeMovie', String(params.includeMovie ?? true));

    return this.get<RadarrQueueResponse>(`/api/v3/queue?${queryParams.toString()}`);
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

  /** Interactive search for a movie */
  async interactiveSearch(movieId: number): Promise<RadarrRelease[]> {
    return this.get<RadarrRelease[]>(`/api/v3/release?movieId=${movieId}`);
  }

  /** Download a specific release */
  async downloadRelease(params: RadarrDownloadRequest): Promise<void> {
    await this.post('/api/v3/release', {
      guid: params.guid,
      indexerId: params.indexerId,
      movieId: params.movieId,
    });
  }

  /** Trigger automatic search for a movie */
  async automaticSearch(movieId: number): Promise<void> {
    await this.post('/api/v3/command', {
      name: 'MoviesSearch',
      movieIds: [movieId],
    });
  }

  /** Refresh movie metadata */
  async refreshMovie(movieId: number): Promise<void> {
    await this.post('/api/v3/command', {
      name: 'RefreshMovie',
      movieIds: [movieId],
    });
  }
}

