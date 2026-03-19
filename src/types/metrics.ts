export type VideoClassification =
  | "event"
  | "evergreen"
  | "slow_burn"
  | "underperformer"
  | "too_new"
  | "unknown";

export interface DerivedMetrics {
  eventScore: number | null; // 0-100: % of views in first 3 days
  evergreenScore: number | null; // 0-100: % of views in weeks 4-8 (null if video < 45 days old)
  viewVelocity: number; // last7d views / prior7d views
  ctrEfficiency: number | null; // video CTR / channel avg CTR
  viewsPerDayOfLife: number; // total views / days since publish
  classification: VideoClassification;
}

export interface VideoWithMetrics {
  id: string;
  channelId: string;
  title: string;
  thumbnailUrl: string;
  publishedAt: string;
  durationSeconds: number;
  // Lifetime stats (from Data API)
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  // Analytics (from Analytics API via DB)
  avgViewDurationSeconds: number | null;
  avgViewPercentage: number | null;
  impressions: number | null;
  ctr: number | null;
  viewsLast7Days: number;
  viewsLast28Days: number;
  viewsLast48Hours: number;
  // Derived
  derived: DerivedMetrics;
}

export interface ChannelSummary {
  id: string;
  name: string;
  color: string;
  thumbnailUrl: string;
  subscriberCount: number;
  totalViews: number;
  videoCount: number;
  // From analytics (last 28 days)
  viewsLast28Days: number;
  watchTimeMinutesLast28Days: number;
  avgCtrLast28Days: number | null;
  subscribersGainedLast28Days: number;
  velocityIndex: number; // views last 28d / prior 28d
  sparklineData: Array<{ date: string; views: number }>; // 28 data points
}

export interface TrendingVideo {
  videoId: string;
  channelId: string;
  title: string;
  thumbnailUrl: string;
  viewsLast48h: number;
  viewsLast48hPrior: number; // prior 48h for velocity
  velocity: number;
  avgViewDuration: number | null;
  publishedAt: string;
}
