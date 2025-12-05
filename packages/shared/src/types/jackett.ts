/**
 * Jackett API types
 * Based on Jackett Torznab API
 */

/** Jackett indexer */
export interface JackettIndexer {
  id: string;
  name: string;
  type: 'public' | 'private' | 'semi-private';
  configured: boolean;
  site_link: string;
}

/** Jackett search result */
export interface JackettSearchResult {
  guid: string;
  title: string;
  tracker: string;
  trackerId: string;
  categoryDesc: string;
  publishDate: string;
  size: number;
  grabs?: number;
  seeders?: number;
  peers?: number;
  downloadUrl?: string;
  magnetUrl?: string;
  infoUrl?: string;
  minimumRatio?: number;
  minimumSeedTime?: number;
  blackhole?: boolean;
}

/** Jackett search parameters */
export interface JackettSearchParams {
  query?: string;
  indexers?: string[];
  categories?: number[];
}

/** Jackett configured indexers response */
export interface JackettIndexersResponse {
  indexers: JackettIndexer[];
}

