/**
 * Prowlarr API Service
 * Handles all Prowlarr API interactions
 * API Reference: /api/v1/search, /api/v1/indexer, /api/v1/system/status
 */

import { BaseHttpService } from './base-http.service.js';
import { config } from '../config/env.js';

/** Prowlarr system status response */
interface ProwlarrStatus {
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

/** Prowlarr indexer */
interface ProwlarrIndexer {
  id: number;
  name: string;
  protocol: 'torrent' | 'usenet';
  privacy: 'public' | 'private' | 'semi-private';
  priority: number;
  enable: boolean;
  appProfileId: number;
}

/** Prowlarr category */
interface ProwlarrCategory {
  id?: number;
  name?: string;
  subCategories?: ProwlarrCategory[];
}

/** Prowlarr search result */
interface ProwlarrSearchResult {
  id?: number;
  guid: string;
  indexerId: number;
  indexer: string;
  title: string;
  sortTitle: string;
  fileName?: string;
  size: number;
  files?: number;
  age: number;
  ageHours: number;
  ageMinutes: number;
  publishDate: string;
  imdbId?: number;
  tmdbId?: number;
  tvdbId?: number;
  tvMazeId?: number;
  downloadUrl?: string;
  magnetUrl?: string;
  infoUrl?: string;
  commentUrl?: string;
  posterUrl?: string;
  seeders?: number;
  leechers?: number;
  infoHash?: string;
  grabs?: number;
  protocol: 'torrent' | 'usenet';
  categories?: ProwlarrCategory[];
  indexerFlags?: string[];
  subGroup?: string;
  releaseHash?: string;
  downloadClientId?: number;
}

/** Prowlarr search parameters */
interface ProwlarrSearchParams {
  query?: string;
  indexerIds?: number[];
  categories?: number[];
  type?: 'search' | 'tvsearch' | 'movie' | 'music' | 'book';
  limit?: number;
  offset?: number;
}

/** Prowlarr download request */
interface ProwlarrDownloadRequest {
  guid: string;
  indexerId: number;
}

/** Normalized search result */
interface NormalizedSearchResult {
  id: string;
  source: 'prowlarr' | 'jackett';
  indexerId: string | number;
  indexerName: string;
  title: string;
  sortTitle?: string;
  fileName?: string;
  size: number;
  files?: number;
  age: number;
  ageHours: number;
  ageMinutes?: number;
  publishDate: string;
  imdbId?: number;
  tmdbId?: number;
  tvdbId?: number;
  tvMazeId?: number;
  downloadUrl?: string;
  magnetUrl?: string;
  infoUrl?: string;
  commentUrl?: string;
  posterUrl?: string;
  seeders?: number;
  leechers?: number;
  infoHash?: string;
  grabs?: number;
  protocol: 'torrent' | 'usenet';
  category?: string;
  categories?: Array<{ id: number; name?: string }>;
  indexerFlags?: string[];
}

export class ProwlarrService extends BaseHttpService {
  constructor() {
    super(
      {
        baseUrl: config.prowlarr.url || '',
        apiKey: config.prowlarr.apiKey || '',
      },
      'Prowlarr'
    );
  }

  /** Check Prowlarr health/connectivity */
  async checkHealth(): Promise<ServiceHealth> {
    try {
      const status = await this.get<ProwlarrStatus>('/api/v1/system/status');
      return {
        name: 'Prowlarr',
        url: config.prowlarr.url || '',
        healthy: true,
        version: status.version,
      };
    } catch (error) {
      return {
        name: 'Prowlarr',
        url: config.prowlarr.url || '',
        healthy: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /** Get all configured indexers */
  async getIndexers(): Promise<ProwlarrIndexer[]> {
    return this.get<ProwlarrIndexer[]>('/api/v1/indexer');
  }

  /**
   * Search for releases (returns raw Prowlarr results)
   * Use this for the dedicated Prowlarr search endpoint
   */
  async searchRaw(params: ProwlarrSearchParams): Promise<ProwlarrSearchResult[]> {
    const queryParams = new URLSearchParams();

    if (params.query) {
      queryParams.set('query', params.query);
    }
    
    // indexerIds: use -1 to search all indexers
    if (params.indexerIds?.length) {
      params.indexerIds.forEach((id: number) => queryParams.append('indexerIds', String(id)));
    } else {
      // Default to all indexers
      queryParams.set('indexerIds', '-1');
    }
    
    if (params.categories?.length) {
      params.categories.forEach((cat: number) => queryParams.append('categories', String(cat)));
    }
    
    if (params.type) {
      queryParams.set('type', params.type);
    } else {
      // Default search type
      queryParams.set('type', 'search');
    }
    
    // Set limit (default to 500 for better results)
    const limit = params.limit ?? 500;
    queryParams.set('limit', String(limit));
    
    if (params.offset !== undefined) {
      queryParams.set('offset', String(params.offset));
    }

    const results = await this.get<ProwlarrSearchResult[]>(`/api/v1/search?${queryParams.toString()}`);
    
    // Ensure we always return an array (API might return null/undefined)
    if (!results || !Array.isArray(results)) {
      console.warn('Prowlarr search returned non-array:', typeof results);
      return [];
    }
    
    return results;
  }

  /**
   * Search for releases (returns normalized results)
   * Use this for the unified search endpoint
   */
  async search(params: ProwlarrSearchParams): Promise<NormalizedSearchResult[]> {
    const results = await this.searchRaw(params);
    
    // Filter out any null/undefined results and safely normalize
    return results
      .filter((result): result is ProwlarrSearchResult => result != null && typeof result === 'object')
      .map((result) => {
        try {
          return this.normalizeResult(result);
        } catch (err) {
          console.error('Failed to normalize Prowlarr result:', err, result);
          return null;
        }
      })
      .filter((result): result is NormalizedSearchResult => result !== null);
  }

  /** Download a release (send to download client via Prowlarr) */
  async download(params: ProwlarrDownloadRequest): Promise<ProwlarrSearchResult> {
    return this.post<ProwlarrSearchResult>('/api/v1/search', {
      guid: params.guid,
      indexerId: params.indexerId,
    });
  }

  /** Normalize Prowlarr result to common format */
  private normalizeResult(result: ProwlarrSearchResult): NormalizedSearchResult {
    // Category type for safe iteration
    type Category = { id?: number; name?: string };
    
    // Get primary category name (safely)
    const primaryCategory = Array.isArray(result.categories)
      ? result.categories.find((cat: Category) => cat?.name)?.name
      : undefined;
    
    // Safely normalize protocol (ensure it's a valid value)
    const protocol = result.protocol === 'usenet' ? 'usenet' : 'torrent';
    
    return {
      // Core identification (guid is required, use fallback if missing)
      id: result.guid || `prowlarr-${result.indexerId}-${Date.now()}`,
      source: 'prowlarr',
      indexerId: result.indexerId ?? 0,
      indexerName: result.indexer || 'Unknown',
      
      // Release info
      title: result.title || 'Unknown Title',
      sortTitle: result.sortTitle,
      fileName: result.fileName,
      size: result.size ?? 0,
      files: result.files,
      
      // Timing (provide defaults for required fields)
      age: result.age ?? 0,
      ageHours: result.ageHours ?? 0,
      ageMinutes: result.ageMinutes,
      publishDate: result.publishDate || new Date().toISOString(),
      
      // External IDs
      imdbId: result.imdbId,
      tmdbId: result.tmdbId,
      tvdbId: result.tvdbId,
      tvMazeId: result.tvMazeId,
      
      // URLs
      downloadUrl: result.downloadUrl,
      magnetUrl: result.magnetUrl,
      infoUrl: result.infoUrl,
      commentUrl: result.commentUrl,
      posterUrl: result.posterUrl,
      
      // Torrent-specific
      seeders: result.seeders,
      leechers: result.leechers,
      infoHash: result.infoHash,
      
      // Statistics
      grabs: result.grabs,
      
      // Protocol & categories
      protocol,
      category: primaryCategory,
      categories: Array.isArray(result.categories)
        ? result.categories.map((cat: Category) => ({ id: cat?.id ?? 0, name: cat?.name }))
        : undefined,
      indexerFlags: result.indexerFlags,
    };
  }
}

