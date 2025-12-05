/**
 * TanStack Query hooks for API calls
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type {
  SearchResponse,
  HealthResponse,
  IndexersResponse,
  NormalizedSearchResult,
} from '@arr-matrix/shared';

// Query keys
export const queryKeys = {
  health: ['health'] as const,
  config: ['config'] as const,
  indexers: ['indexers'] as const,
  search: (query: string, source?: string) => ['search', query, source] as const,
  radarrQueue: ['radarr', 'queue'] as const,
  radarrMovies: ['radarr', 'movies'] as const,
  radarrMovie: (id: number) => ['radarr', 'movies', id] as const,
  radarrSearch: (movieId: number) => ['radarr', 'movies', movieId, 'search'] as const,
  sonarrQueue: ['sonarr', 'queue'] as const,
  sonarrSeries: ['sonarr', 'series'] as const,
  sonarrSeriesById: (id: number) => ['sonarr', 'series', id] as const,
  sonarrEpisodes: (seriesId: number) => ['sonarr', 'series', seriesId, 'episodes'] as const,
  sonarrSearch: (seriesId: number) => ['sonarr', 'series', seriesId, 'search'] as const,
};

// Config types
export interface ServiceConfig {
  name: string;
  url: string | null;
  apiKey: string;
  isConfigured: boolean;
}

export interface ConfigResponse {
  services: ServiceConfig[];
  environment: string;
}

// Types for API responses
interface ApiResponse<T> {
  success: boolean;
  data: T;
}

interface QueueResponse {
  records: unknown[];
  totalRecords: number;
  page: number;
  pageSize: number;
}

// Health check
export function useHealth() {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: () => apiClient.get<HealthResponse>('/api/health'),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

// Configuration
export function useConfig() {
  return useQuery({
    queryKey: queryKeys.config,
    queryFn: () => apiClient.get<ApiResponse<ConfigResponse>>('/api/config'),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Search
export function useSearch(query: string, source?: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.search(query, source),
    queryFn: () =>
      apiClient.get<SearchResponse>('/api/search', {
        params: { query, source },
      }),
    enabled: enabled && query.length > 0,
    staleTime: 30 * 1000, // 30 seconds
  });
}

// Download mutation
export function useDownload() {
  return useMutation({
    mutationFn: (params: {
      source: 'prowlarr' | 'jackett';
      guid: string;
      indexerId: string | number;
      title: string;
    }) => apiClient.post('/api/download', params),
  });
}

// Radarr Queue
export function useRadarrQueue() {
  return useQuery({
    queryKey: queryKeys.radarrQueue,
    queryFn: () =>
      apiClient.get<ApiResponse<QueueResponse>>('/api/radarr/queue'),
    staleTime: 10 * 1000, // 10 seconds
  });
}

// Radarr Movies
export function useRadarrMovies() {
  return useQuery({
    queryKey: queryKeys.radarrMovies,
    queryFn: () => apiClient.get<ApiResponse<unknown[]>>('/api/radarr/movies'),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Radarr Interactive Search
export function useRadarrInteractiveSearch(movieId: number, enabled = false) {
  return useQuery({
    queryKey: queryKeys.radarrSearch(movieId),
    queryFn: () =>
      apiClient.get<ApiResponse<unknown[]>>(`/api/radarr/movies/${movieId}/search`),
    enabled,
    staleTime: 30 * 1000,
  });
}

// Radarr Download Release
export function useRadarrDownload() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { movieId: number; guid: string; indexerId: number }) =>
      apiClient.post(`/api/radarr/movies/${params.movieId}/download`, {
        guid: params.guid,
        indexerId: params.indexerId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.radarrQueue });
    },
  });
}

// Radarr Queue Remove
export function useRadarrQueueRemove() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`/api/radarr/queue/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.radarrQueue });
    },
  });
}

// Sonarr Queue
export function useSonarrQueue() {
  return useQuery({
    queryKey: queryKeys.sonarrQueue,
    queryFn: () =>
      apiClient.get<ApiResponse<QueueResponse>>('/api/sonarr/queue'),
    staleTime: 10 * 1000,
  });
}

// Sonarr Series
export function useSonarrSeries() {
  return useQuery({
    queryKey: queryKeys.sonarrSeries,
    queryFn: () => apiClient.get<ApiResponse<unknown[]>>('/api/sonarr/series'),
    staleTime: 5 * 60 * 1000,
  });
}

// Sonarr Episodes
export function useSonarrEpisodes(seriesId: number, enabled = false) {
  return useQuery({
    queryKey: queryKeys.sonarrEpisodes(seriesId),
    queryFn: () =>
      apiClient.get<ApiResponse<unknown[]>>(`/api/sonarr/series/${seriesId}/episodes`),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

// Sonarr Interactive Search
export function useSonarrInteractiveSearch(
  seriesId: number,
  episodeId?: number,
  seasonNumber?: number,
  enabled = false
) {
  return useQuery({
    queryKey: queryKeys.sonarrSearch(seriesId),
    queryFn: () =>
      apiClient.get<ApiResponse<unknown[]>>(`/api/sonarr/series/${seriesId}/search`, {
        params: { episodeId, seasonNumber },
      }),
    enabled,
    staleTime: 30 * 1000,
  });
}

// Sonarr Download Release
export function useSonarrDownload() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      seriesId: number;
      guid: string;
      indexerId: number;
      episodeIds?: number[];
      seasonNumber?: number;
    }) =>
      apiClient.post(`/api/sonarr/series/${params.seriesId}/download`, {
        guid: params.guid,
        indexerId: params.indexerId,
        episodeIds: params.episodeIds,
        seasonNumber: params.seasonNumber,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sonarrQueue });
    },
  });
}

// Sonarr Queue Remove
export function useSonarrQueueRemove() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiClient.delete(`/api/sonarr/queue/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sonarrQueue });
    },
  });
}

// Indexers
export function useIndexers() {
  return useQuery({
    queryKey: queryKeys.indexers,
    queryFn: async () => {
      const [prowlarrRes, jackettRes] = await Promise.allSettled([
        apiClient.get<ApiResponse<unknown[]>>('/api/prowlarr/indexers'),
        // Jackett indexers would go here if we had an endpoint
      ]);

      return {
        prowlarr: prowlarrRes.status === 'fulfilled' ? prowlarrRes.value.data : [],
        jackett: [],
      } as IndexersResponse;
    },
    staleTime: 5 * 60 * 1000,
  });
}

