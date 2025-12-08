/**
 * Jackett API Service
 * Handles all Jackett API interactions via direct API calls
 * 
 * API Reference:
 * - Search (JSON): GET /api/v2.0/indexers/all/results?apikey=KEY&Query=term
 * - Get Indexers (XML): GET /api/v2.0/indexers/all/results/torznab/api?apikey=KEY&t=indexers&configured=true
 */

import axios from 'axios';
import { config } from '../config/env.js';
import type { JackettIndexer, JackettSearchParams, NormalizedSearchResult } from '@arr-matrix/shared';

/** Service health info */
interface ServiceHealth {
  name: string;
  url: string;
  healthy: boolean;
  version?: string;
  error?: string;
}

/** Jackett search result from JSON API */
interface JackettSearchResultResponse {
  Guid?: string;
  Title?: string;
  Tracker?: string;
  TrackerId?: string;
  CategoryDesc?: string;
  PublishDate?: string;
  Size?: number;
  Grabs?: number;
  Seeders?: number;
  Peers?: number;
  Link?: string;
  MagnetUri?: string;
  Details?: string; // External indexer page URL
  BlackholeLink?: string; // Blackhole download URL (null if blackhole not configured)
  InfoHash?: string;
  Category?: number[];
  Files?: number;
}

/** Jackett indexer status from JSON API */
interface JackettIndexerStatus {
  ID: string;
  Name: string;
  Status: number;
  Results: number;
  Error: string | null;
}

/** Jackett JSON API response */
interface JackettJsonResponse {
  Results: JackettSearchResultResponse[];
  Indexers: JackettIndexerStatus[];
}

export class JackettService {
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    if (!config.jackett.url || !config.jackett.apiKey) {
      throw new Error('Jackett URL and API key must be configured');
    }

    this.baseUrl = config.jackett.url.trim();
    // Remove trailing slash if present
    if (this.baseUrl.endsWith('/')) {
      this.baseUrl = this.baseUrl.slice(0, -1);
    }
    this.apiKey = config.jackett.apiKey;
  }

  /**
   * Check Jackett health/connectivity
   * Uses the fast Torznab indexers endpoint - no search/scraping required
   * GET /api/v2.0/indexers/all/results/torznab/api?t=indexers&apikey=KEY
   */
  async checkHealth(): Promise<ServiceHealth> {
    try {
      // Use the Torznab indexers endpoint - fastest health check
      // This only contacts Jackett, no external indexer scraping
      const response = await axios.get(
        `${this.baseUrl}/api/v2.0/indexers/all/results/torznab/api`,
        {
          params: {
            apikey: this.apiKey,
            t: 'indexers',
          },
          timeout: 5000, // Fast timeout since no external calls
          // Response is XML, we just need to check it succeeds
        }
      );

      // 200 OK means Jackett is up and API key is valid
      // Response is XML with indexer capabilities
      return {
        name: 'Jackett',
        url: this.baseUrl,
        healthy: true,
      };
    } catch (error) {
      // 401 = invalid API key, timeout = service unreachable
      let errorMessage = 'Unknown error';
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          errorMessage = 'Invalid API key';
        } else if (error.code === 'ECONNABORTED') {
          errorMessage = 'Connection timeout';
        } else if (error.code === 'ECONNREFUSED') {
          errorMessage = 'Connection refused';
        } else {
          errorMessage = error.message;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      return {
        name: 'Jackett',
        url: this.baseUrl,
        healthy: false,
        error: errorMessage,
      };
    }
  }

  /**
   * Get all configured indexers
   * Uses the JSON search endpoint with a minimal query to get the Indexers array
   * This is the recommended workaround since there's no dedicated JSON endpoint for indexers
   */
  async getIndexers(): Promise<JackettIndexer[]> {
    try {
      // Make a search request - the response includes an "Indexers" array with all configured indexers
      // Using a generic query that most indexers will accept
      const response = await axios.get<JackettJsonResponse>(
        `${this.baseUrl}/api/v2.0/indexers/all/results`,
        {
          params: {
            apikey: this.apiKey,
            Query: 'test', // Minimal query to trigger indexer list
          },
          timeout: 30000, // Longer timeout as this queries all indexers
        }
      );

      const indexers = response.data?.Indexers || [];

      return indexers.map((indexer) => ({
        id: indexer.ID,
        name: indexer.Name,
        // Status 2 typically means OK, but we'll mark all returned indexers as configured
        type: 'public' as const, // Jackett doesn't reliably expose type in JSON response
        configured: true,
        site_link: '', // Not available in JSON response
      }));
    } catch (error) {
      console.error('Failed to fetch Jackett indexers:', error);
      throw error;
    }
  }

  /**
   * Search for releases
   * Uses GET /api/v2.0/indexers/all/results with Query and optional Tracker[] params
   */
  async search(params: JackettSearchParams): Promise<NormalizedSearchResult[]> {
    try {
      // Build URL with proper query parameters
      const url = new URL(`${this.baseUrl}/api/v2.0/indexers/all/results`);
      url.searchParams.set('apikey', this.apiKey);
      url.searchParams.set('Query', params.query || '');

      // Add Tracker[] params for specific indexers
      // Jackett uses Tracker[] (array notation) to filter by indexer IDs
      if (params.indexers && params.indexers.length > 0) {
        params.indexers.forEach((indexerId) => {
          url.searchParams.append('Tracker[]', indexerId);
        });
      }

      // Add Category[] params
      if (params.categories && params.categories.length > 0) {
        params.categories.forEach((category) => {
          url.searchParams.append('Category[]', String(category));
        });
      }

      const response = await axios.get<JackettJsonResponse>(url.toString(), {
        timeout: 60000, // Jackett searches can be slow
      });

      const results = response.data?.Results || [];

      return results.map((item) => this.normalizeResult(item));
    } catch (error) {
      console.error('Jackett search error:', error);
      return [];
    }
  }

  /** Normalize Jackett result to common format */
  private normalizeResult(item: JackettSearchResultResponse): NormalizedSearchResult {
    const publishDate = item.PublishDate || new Date().toISOString();
    const publishTime = new Date(publishDate).getTime();
    const now = Date.now();
    const ageMs = now - publishTime;
    const ageHours = Math.floor(ageMs / (1000 * 60 * 60));
    const age = Math.floor(ageHours / 24);

    // Calculate leechers: Peers is total (seeders + leechers), so leechers = peers - seeders
    let leechers: number | undefined;
    if (item.Peers !== undefined) {
      if (item.Seeders !== undefined) {
        leechers = Math.max(0, item.Peers - item.Seeders);
      } else {
        leechers = item.Peers;
      }
    }

    return {
      id: item.Guid || item.Link || `jackett-${Date.now()}-${Math.random()}`,
      source: 'jackett',
      indexerId: item.TrackerId || item.Tracker || '',
      indexerName: item.Tracker || 'Unknown',
      title: item.Title || '',
      size: item.Size || 0,
      files: item.Files,
      publishDate,
      seeders: item.Seeders,
      leechers,
      grabs: item.Grabs,
      protocol: 'torrent',
      downloadUrl: item.Link,
      magnetUrl: item.MagnetUri,
      infoUrl: item.Details || undefined, // Details field contains external indexer page URL
      blackholeUrl: item.BlackholeLink || undefined, // Blackhole download URL
      infoHash: item.InfoHash,
      category: item.CategoryDesc,
      age,
      ageHours,
    };
  }

  /**
   * Trigger blackhole download by calling Jackett's BlackholeLink URL
   * This is a self-contained URL that saves the .torrent to blackhole directory
   * Response: { "result": "success" } on success
   */
  async downloadToBlackhole(blackholeUrl: string): Promise<{ success: boolean; message: string }> {
    try {
      // Simple GET request - everything is baked into the URL (including API key)
      const response = await axios.get<{ result?: string }>(blackholeUrl, {
        timeout: 30000,
        validateStatus: (status) => status < 500,
      });

      if (response.status === 200 && response.data?.result === 'success') {
        return {
          success: true,
          message: 'Torrent saved to blackhole directory',
        };
      } else if (response.status === 200) {
        // Got 200 but unexpected response format
        return {
          success: true,
          message: 'Blackhole request completed',
        };
      } else if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          message: 'Authentication failed',
        };
      } else {
        return {
          success: false,
          message: `Request failed with status ${response.status}`,
        };
      }
    } catch (error) {
      let errorMessage = 'Failed to save to blackhole';
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNABORTED') {
          errorMessage = 'Request timed out';
        } else if (error.code === 'ECONNREFUSED') {
          errorMessage = 'Could not connect to Jackett';
        } else if (error.response) {
          errorMessage = `Request failed: ${error.response.status}`;
        } else {
          errorMessage = error.message;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      return {
        success: false,
        message: errorMessage,
      };
    }
  }
}
