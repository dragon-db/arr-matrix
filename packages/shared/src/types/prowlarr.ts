/**
 * Prowlarr API types
 * Based on Prowlarr API v1
 * Reference: /api/v1/search endpoint
 */

/** Prowlarr indexer */
export interface ProwlarrIndexer {
  id: number;
  name: string;
  protocol: 'torrent' | 'usenet';
  privacy: 'public' | 'private' | 'semi-private';
  priority: number;
  enable: boolean;
  appProfileId: number;
}

/** Prowlarr category (from IndexerCategory schema) */
export interface ProwlarrCategory {
  id: number;
  name?: string;
  subCategories?: ProwlarrCategory[];
}

/** Prowlarr search result (from ReleaseResource schema) */
export interface ProwlarrSearchResult {
  // Core identification
  id?: number;
  guid: string;
  
  // Indexer info
  indexerId: number;
  indexer: string;
  
  // Release info
  title: string;
  sortTitle: string;
  fileName?: string;
  size: number;
  files?: number;
  
  // Timing
  age: number;
  ageHours: number;
  ageMinutes: number;
  publishDate: string;
  
  // External IDs
  imdbId?: number;
  tmdbId?: number;
  tvdbId?: number;
  tvMazeId?: number;
  
  // URLs
  downloadUrl?: string;
  magnetUrl?: string;
  infoUrl?: string;
  commentUrl?: string;
  posterUrl?: string;
  
  // Torrent-specific
  seeders?: number;
  leechers?: number;
  infoHash?: string;
  
  // Statistics
  grabs?: number;
  
  // Protocol & categories
  protocol: 'torrent' | 'usenet';
  categories?: ProwlarrCategory[];
  indexerFlags?: string[];
  
  // Additional metadata
  subGroup?: string;
  releaseHash?: string;
  downloadClientId?: number;
}

/** Prowlarr search parameters */
export interface ProwlarrSearchParams {
  query?: string;
  indexerIds?: number[];
  categories?: number[];
  type?: 'search' | 'tvsearch' | 'movie' | 'music' | 'book';
  limit?: number;
  offset?: number;
}

/** Prowlarr download request (for POST /api/v1/search) */
export interface ProwlarrDownloadRequest {
  guid: string;
  indexerId: number;
}

