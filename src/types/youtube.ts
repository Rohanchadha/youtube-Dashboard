// Raw YouTube Data API v3 response types
export interface YTChannel {
  id: string;
  snippet: {
    title: string;
    description: string;
    customUrl?: string;
    publishedAt: string;
    thumbnails: {
      default?: { url: string };
      medium?: { url: string };
      high?: { url: string };
    };
    country?: string;
  };
  statistics: {
    viewCount: string;
    subscriberCount: string;
    videoCount: string;
    hiddenSubscriberCount: boolean;
  };
  contentDetails: {
    relatedPlaylists: {
      uploads: string;
    };
  };
  brandingSettings?: {
    channel?: {
      title: string;
      description: string;
    };
    image?: {
      bannerExternalUrl?: string;
    };
  };
}

export interface YTVideo {
  id: string;
  snippet: {
    publishedAt: string;
    channelId: string;
    title: string;
    description: string;
    thumbnails: {
      default?: { url: string; width: number; height: number };
      medium?: { url: string; width: number; height: number };
      high?: { url: string; width: number; height: number };
      maxres?: { url: string; width: number; height: number };
    };
    tags?: string[];
    categoryId?: string;
  };
  statistics: {
    viewCount: string;
    likeCount?: string;
    commentCount?: string;
    favoriteCount?: string;
  };
  contentDetails: {
    duration: string; // ISO 8601 (e.g. PT4M13S)
    dimension: string;
    definition: string;
  };
  status: {
    uploadStatus: string;
    privacyStatus: string;
    madeForKids?: boolean;
  };
}

export interface YTPlaylistItem {
  id: string;
  snippet: {
    publishedAt: string;
    channelId: string;
    title: string;
    position: number;
    resourceId: {
      kind: string;
      videoId: string;
    };
  };
  contentDetails: {
    videoId: string;
    videoPublishedAt?: string;
  };
}

// YouTube Analytics API response types
export interface AnalyticsReport {
  kind: string;
  columnHeaders: Array<{
    name: string;
    columnType: string;
    dataType: string;
  }>;
  rows?: Array<Array<string | number>>;
}

export interface ChannelDailyMetrics {
  date: string;
  views: number;
  watchTimeMinutes: number;
  avgViewDurationSeconds: number;
  avgViewPercentage: number;
  impressions: number;
  ctr: number;
  subscribersGained: number;
  subscribersLost: number;
}

export interface VideoDailyMetrics {
  date: string;
  videoId: string;
  views: number;
  watchTimeMinutes: number;
  avgViewDurationSeconds: number;
  avgViewPercentage: number;
}

export interface TrafficSource {
  type: string;
  views: number;
  watchTimeMinutes: number;
}
