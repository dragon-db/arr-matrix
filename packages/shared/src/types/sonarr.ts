/**
 * Sonarr API types
 * Based on Sonarr API v3
 */

/** Sonarr series */
export interface SonarrSeries {
  id: number;
  title: string;
  sortTitle: string;
  status: 'continuing' | 'ended' | 'upcoming' | 'deleted';
  overview?: string;
  network?: string;
  airTime?: string;
  images: SonarrImage[];
  seasons: SonarrSeason[];
  year: number;
  path: string;
  qualityProfileId: number;
  seasonFolder: boolean;
  monitored: boolean;
  seriesType: 'standard' | 'daily' | 'anime';
  tvdbId: number;
  tvRageId?: number;
  tvMazeId?: number;
  imdbId?: string;
  runtime: number;
  certification?: string;
  genres: string[];
  added: string;
  ratings?: {
    votes: number;
    value: number;
  };
  statistics?: SonarrStatistics;
}

/** Sonarr image */
export interface SonarrImage {
  coverType: 'poster' | 'fanart' | 'banner';
  url: string;
  remoteUrl?: string;
}

/** Sonarr season */
export interface SonarrSeason {
  seasonNumber: number;
  monitored: boolean;
  statistics?: SonarrStatistics;
}

/** Sonarr statistics */
export interface SonarrStatistics {
  seasonCount?: number;
  episodeFileCount: number;
  episodeCount: number;
  totalEpisodeCount: number;
  sizeOnDisk: number;
  percentOfEpisodes: number;
}

/** Sonarr episode */
export interface SonarrEpisode {
  id: number;
  seriesId: number;
  tvdbId: number;
  episodeFileId: number;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  airDate?: string;
  airDateUtc?: string;
  overview?: string;
  hasFile: boolean;
  monitored: boolean;
  absoluteEpisodeNumber?: number;
  sceneSeasonNumber?: number;
  sceneEpisodeNumber?: number;
  sceneAbsoluteEpisodeNumber?: number;
  unverifiedSceneNumbering: boolean;
  series?: SonarrSeries;
}

/** Sonarr queue record */
export interface SonarrQueueRecord {
  id: number;
  seriesId: number;
  episodeId: number;
  series?: SonarrSeries;
  episode?: SonarrEpisode;
  title: string;
  size: number;
  sizeleft: number;
  status: string;
  trackedDownloadStatus?: string;
  trackedDownloadState?: string;
  statusMessages?: SonarrStatusMessage[];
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

/** Sonarr status message */
export interface SonarrStatusMessage {
  title: string;
  messages: string[];
}

/** Sonarr queue response */
export interface SonarrQueueResponse {
  page: number;
  pageSize: number;
  sortKey: string;
  sortDirection: string;
  totalRecords: number;
  records: SonarrQueueRecord[];
}

/** Sonarr release (from interactive search) */
export interface SonarrRelease {
  guid: string;
  quality: SonarrQuality;
  customFormats: SonarrCustomFormat[];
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
  fullSeason: boolean;
  sceneSource: boolean;
  seasonNumber: number;
  episodeNumbers: number[];
  absoluteEpisodeNumbers?: number[];
  mappedSeasonNumber?: number;
  mappedEpisodeNumbers?: number[];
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
  languages: { id: number; name: string }[];
}

/** Sonarr quality */
export interface SonarrQuality {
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

/** Sonarr custom format */
export interface SonarrCustomFormat {
  id: number;
  name: string;
}

/** Sonarr download request */
export interface SonarrDownloadRequest {
  guid: string;
  indexerId: number;
  seriesId: number;
  episodeIds?: number[];
  seasonNumber?: number;
}

