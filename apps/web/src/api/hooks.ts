/**
 * TanStack Query hooks for API calls
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type {
  SearchResponse,
  HealthResponse,
  IndexersResponse,
  ProwlarrIndexer,
  JackettIndexer,
} from '@arr-matrix/shared';

// Query keys
export const queryKeys = {
  health: ['health'] as const,
  config: ['config'] as const,
  indexers: ['indexers'] as const,
  search: (query: string, source?: string, indexerIds?: number[], jackettIndexers?: string[]) => 
    ['search', query, source, indexerIds?.join(',') ?? '', jackettIndexers?.join(',') ?? ''] as const,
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
export function useSearch(
  query: string,
  source?: string,
  enabled = true,
  indexerIds?: number[],
  jackettIndexers?: string[]
) {
  return useQuery({
    // Include indexerIds and jackettIndexers in query key so changing them triggers a new search
    queryKey: queryKeys.search(query, source, indexerIds, jackettIndexers),
    queryFn: () => {
      const params: Record<string, string | number | undefined> = { query, source };
      if (indexerIds && indexerIds.length > 0) {
        params.indexerIds = indexerIds.join(',');
      }
      if (jackettIndexers && jackettIndexers.length > 0) {
        params.jackettIndexers = jackettIndexers.join(',');
      }
      return apiClient.get<SearchResponse>('/api/search', { params });
    },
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

// Jackett blackhole download mutation
export function useJackettBlackholeDownload() {
  return useMutation({
    mutationFn: (blackholeUrl: string) =>
      apiClient.post<{ success: boolean; message: string }>('/api/jackett/blackhole', {
        blackholeUrl,
      }),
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
      const [prowlarrRes] = await Promise.allSettled([
        apiClient.get<ApiResponse<unknown[]>>('/api/prowlarr/indexers'),
      ]);

      return {
        prowlarr: prowlarrRes.status === 'fulfilled' ? prowlarrRes.value.data : [],
        jackett: [],
      } as IndexersResponse;
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Prowlarr Indexers (for search filtering)
export function useProwlarrIndexers(enabled = true) {
  return useQuery({
    queryKey: ['prowlarr', 'indexers'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<ProwlarrIndexer[]>>(
        '/api/prowlarr/indexers'
      );
      return response;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled,
    retry: 1, // Only retry once on failure
  });
}

// Jackett Indexers (for search filtering)
export function useJackettIndexers(enabled = true) {
  return useQuery({
    queryKey: ['jackett', 'indexers'],
    queryFn: async () => {
      const response = await apiClient.get<ApiResponse<JackettIndexer[]>>(
        '/api/jackett/indexers'
      );
      return response;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled,
    retry: 1, // Only retry once on failure
  });
}

