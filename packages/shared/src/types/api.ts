/**
 * API request/response types for arr-matrix backend
 */

import { ProwlarrSearchResult, ProwlarrIndexer } from './prowlarr';
import { JackettSearchResult, JackettIndexer } from './jackett';
import { ServiceHealth } from './common';

/** Normalized search result (unified from Prowlarr/Jackett) */
export interface NormalizedSearchResult {
  // Core identification
  id: string;
  source: 'prowlarr' | 'jackett';
  indexerId: string | number;
  indexerName: string;
  
  // Release info
  title: string;
  sortTitle?: string;
  fileName?: string;
  size: number;
  files?: number;
  
  // Timing
  age: number;
  ageHours: number;
  ageMinutes?: number;
  publishDate: string;
  
  // External IDs (useful for matching)
  imdbId?: number;
  tmdbId?: number;
  tvdbId?: number;
  tvMazeId?: number;
  
  // URLs
  downloadUrl?: string;
  magnetUrl?: string;
  infoUrl?: string;
  blackholeUrl?: string; // Jackett blackhole download URL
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
  category?: string;
  categories?: Array<{ id: number; name?: string }>;
  indexerFlags?: string[];
}

/** Search request parameters */
export interface SearchRequest {
  query: string;
  source?: 'prowlarr' | 'jackett' | 'all';
  indexerIds?: (string | number)[];
  categories?: number[];
  limit?: number;
}

/** Search response */
export interface SearchResponse {
  results: NormalizedSearchResult[];
  total: number;
  prowlarrCount?: number;
  jackettCount?: number;
  /** Errors from individual services (partial success scenario) */
  errors?: {
    prowlarr?: string;
    jackett?: string;
  };
}

/** Download request */
export interface DownloadRequest {
  source: 'prowlarr' | 'jackett';
  guid: string;
  indexerId: string | number;
  title: string;
}

/** Combined indexers response */
export interface IndexersResponse {
  prowlarr: ProwlarrIndexer[];
  jackett: JackettIndexer[];
}

/** Auth credentials */
export interface AuthCredentials {
  username: string;
  password: string;
}

/** Auth response */
export interface AuthResponse {
  authenticated: boolean;
  message?: string;
}

/** Health check response */
export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  services: ServiceHealth[];
  timestamp: string;
}

