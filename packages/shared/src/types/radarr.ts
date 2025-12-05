/**
 * Radarr API types
 * Based on Radarr API v3
 */

/** Radarr movie */
export interface RadarrMovie {
  id: number;
  title: string;
  originalTitle?: string;
  sortTitle: string;
  year: number;
  tmdbId: number;
  imdbId?: string;
  overview?: string;
  studio?: string;
  path: string;
  qualityProfileId: number;
  monitored: boolean;
  status: 'released' | 'inCinemas' | 'announced' | 'deleted';
  hasFile: boolean;
  isAvailable: boolean;
  sizeOnDisk: number;
  runtime: number;
  added: string;
  ratings?: {
    imdb?: { value: number; votes: number };
    tmdb?: { value: number; votes: number };
  };
  genres: string[];
  images: RadarrImage[];
}

/** Radarr image */
export interface RadarrImage {
  coverType: 'poster' | 'fanart' | 'banner';
  url: string;
  remoteUrl?: string;
}

/** Radarr queue record */
export interface RadarrQueueRecord {
  id: number;
  movieId: number;
  movie?: RadarrMovie;
  title: string;
  size: number;
  sizeleft: number;
  status: string;
  trackedDownloadStatus?: string;
  trackedDownloadState?: string;
  statusMessages?: RadarrStatusMessage[];
  errorMessage?: string;
  downloadId?: string;
  protocol: 'torrent' | 'usenet';
  downloadClient?: string;
  indexer?: string;
  outputPath?: string;
  timeleft?: string;
  estimatedCompletionTime?: string;
  added: string;
}

/** Radarr status message */
export interface RadarrStatusMessage {
  title: string;
  messages: string[];
}

/** Radarr queue response */
export interface RadarrQueueResponse {
  page: number;
  pageSize: number;
  sortKey: string;
  sortDirection: string;
  totalRecords: number;
  records: RadarrQueueRecord[];
}

/** Radarr release (from interactive search) */
export interface RadarrRelease {
  guid: string;
  quality: RadarrQuality;
  customFormats: RadarrCustomFormat[];
  customFormatScore: number;
  qualityWeight: number;
  age: number;
  ageHours: number;
  ageMinutes: number;
  size: number;
  indexerId: number;
  indexer: string;
  releaseGroup?: string;
  releaseHash?: string;
  title: string;
  sceneSource: boolean;
  movieTitles: string[];
  languages: { id: number; name: string }[];
  approved: boolean;
  temporarilyRejected: boolean;
  rejected: boolean;
  rejections?: string[];
  publishDate: string;
  downloadUrl?: string;
  magnetUrl?: string;
  infoUrl?: string;
  seeders?: number;
  leechers?: number;
  protocol: 'torrent' | 'usenet';
  downloadAllowed: boolean;
}

/** Radarr quality */
export interface RadarrQuality {
  quality: {
    id: number;
    name: string;
    source: string;
    resolution: number;
  };
  revision: {
    version: number;
    real: number;
    isRepack: boolean;
  };
}

/** Radarr custom format */
export interface RadarrCustomFormat {
  id: number;
  name: string;
}

/** Radarr download request */
export interface RadarrDownloadRequest {
  guid: string;
  indexerId: number;
  movieId: number;
}

