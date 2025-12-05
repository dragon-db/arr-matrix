/**
 * Common types used across the application
 */

/** Standard API response wrapper */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/** Pagination parameters */
export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

/** Paginated response */
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Sort direction */
export type SortDirection = 'asc' | 'desc';

/** Generic sort parameters */
export interface SortParams {
  sortBy?: string;
  sortDirection?: SortDirection;
}

/** Quality profile info */
export interface QualityProfile {
  id: number;
  name: string;
}

/** Download status */
export type DownloadStatus =
  | 'queued'
  | 'downloading'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'warning';

/** Service health status */
export interface ServiceHealth {
  name: string;
  url: string;
  healthy: boolean;
  version?: string;
  error?: string;
}

