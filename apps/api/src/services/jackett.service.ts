/**
 * Jackett API Service
 * Handles all Jackett API interactions via Torznab
 */

import { BaseHttpService } from './base-http.service.js';
import { config } from '../config/env.js';
import axios from 'axios';

/** Service health info */
interface ServiceHealth {
  name: string;
  url: string;
  healthy: boolean;
  version?: string;
  error?: string;
}

/** Jackett indexer */
interface JackettIndexer {
  id: string;
  name: string;
  type: 'public' | 'private' | 'semi-private';
  configured: boolean;
  site_link: string;
}

/** Jackett search parameters */
interface JackettSearchParams {
  query?: string;
  indexers?: string[];
  categories?: number[];
}

/** Normalized search result */
interface NormalizedSearchResult {
  id: string;
  source: 'prowlarr' | 'jackett';
  indexerId: string | number;
  indexerName: string;
  title: string;
  size: number;
  publishDate: string;
  seeders?: number;
  leechers?: number;
  grabs?: number;
  protocol: 'torrent' | 'usenet';
  downloadUrl?: string;
  magnetUrl?: string;
  infoUrl?: string;
  category?: string;
  age: number;
  ageHours: number;
}

/** Jackett server config response */
interface JackettServerConfig {
  app_version: string;
}

/** Jackett indexer from API */
interface JackettIndexerResponse {
  id: string;
  name: string;
  type: string;
  configured: boolean;
  site_link: string;
}

/** Torznab XML result item */
interface TorznabItem {
  title: string;
  guid: string;
  link?: string;
  comments?: string;
  pubDate: string;
  size: number;
  description?: string;
  'torznab:attr'?: Array<{ '@_name': string; '@_value': string }>;
}

export class JackettService extends BaseHttpService {
  constructor() {
    super(
      {
        baseUrl: config.jackett.url || '',
        apiKey: config.jackett.apiKey || '',
      },
      'Jackett'
    );
  }

  /** Check Jackett health/connectivity */
  async checkHealth(): Promise<ServiceHealth> {
    try {
      const response = await axios.get<JackettServerConfig>(
        `${config.jackett.url}/api/v2.0/server/config`,
        {
          headers: { 'Content-Type': 'application/json' },
          params: { apikey: config.jackett.apiKey },
          timeout: 10000,
        }
      );
      return {
        name: 'Jackett',
        url: config.jackett.url || '',
        healthy: true,
        version: response.data.app_version,
      };
    } catch (error) {
      return {
        name: 'Jackett',
        url: config.jackett.url || '',
        healthy: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /** Get all configured indexers */
  async getIndexers(): Promise<JackettIndexer[]> {
    const response = await axios.get<JackettIndexerResponse[]>(
      `${config.jackett.url}/api/v2.0/indexers`,
      {
        params: { apikey: config.jackett.apiKey, configured: true },
        timeout: 10000,
      }
    );

    return response.data.map((indexer) => ({
      id: indexer.id,
      name: indexer.name,
      type: indexer.type as 'public' | 'private' | 'semi-private',
      configured: indexer.configured,
      site_link: indexer.site_link,
    }));
  }

  /** Search for releases via Torznab API */
  async search(params: JackettSearchParams): Promise<NormalizedSearchResult[]> {
    // Use "all" indexer to search across all configured indexers
    const indexer = params.indexers?.length === 1 ? params.indexers[0] : 'all';

    const queryParams = new URLSearchParams({
      apikey: config.jackett.apiKey || '',
      t: 'search',
    });

    if (params.query) {
      queryParams.set('q', params.query);
    }
    if (params.categories?.length) {
      queryParams.set('cat', params.categories.join(','));
    }

    try {
      // Jackett returns XML by default, request JSON
      const response = await axios.get(
        `${config.jackett.url}/api/v2.0/indexers/${indexer}/results`,
        {
          params: Object.fromEntries(queryParams),
          timeout: 60000, // Jackett searches can be slow
        }
      );

      // Handle both JSON and XML responses
      const results = response.data?.Results || [];
      return results.map((item: Record<string, unknown>) => this.normalizeResult(item));
    } catch (error) {
      console.error('Jackett search error:', error);
      return [];
    }
  }

  /** Normalize Jackett result to common format */
  private normalizeResult(item: Record<string, unknown>): NormalizedSearchResult {
    const publishDate = item.PublishDate as string || new Date().toISOString();
    const publishTime = new Date(publishDate).getTime();
    const now = Date.now();
    const ageMs = now - publishTime;
    const ageHours = Math.floor(ageMs / (1000 * 60 * 60));
    const age = Math.floor(ageHours / 24);

    return {
      id: (item.Guid as string) || (item.Link as string) || '',
      source: 'jackett',
      indexerId: (item.TrackerId as string) || (item.Tracker as string) || '',
      indexerName: (item.Tracker as string) || 'Unknown',
      title: (item.Title as string) || '',
      size: (item.Size as number) || 0,
      publishDate,
      seeders: item.Seeders as number | undefined,
      leechers: item.Peers as number | undefined,
      grabs: item.Grabs as number | undefined,
      protocol: 'torrent',
      downloadUrl: item.Link as string | undefined,
      magnetUrl: item.MagnetUri as string | undefined,
      infoUrl: item.Details as string | undefined,
      category: item.CategoryDesc as string | undefined,
      age,
      ageHours,
    };
  }
}

