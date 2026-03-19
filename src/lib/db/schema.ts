import { sqliteTable, text, integer, real, uniqueIndex } from "drizzle-orm/sqlite-core";

export const channels = sqliteTable("channels", {
  id: text("id").primaryKey(), // YouTube channel ID (UCxxx)
  name: text("name").notNull(),
  handle: text("handle"),
  thumbnailUrl: text("thumbnail_url"),
  uploadsPlaylistId: text("uploads_playlist_id"),
  subscriberCount: integer("subscriber_count"),
  totalViews: integer("total_views"),
  videoCount: integer("video_count"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const videos = sqliteTable("videos", {
  id: text("id").primaryKey(), // YouTube video ID
  channelId: text("channel_id")
    .notNull()
    .references(() => channels.id),
  title: text("title").notNull(),
  publishedAt: integer("published_at", { mode: "timestamp" }).notNull(),
  durationSeconds: integer("duration_seconds"),
  tags: text("tags"), // JSON array as string
  thumbnailUrl: text("thumbnail_url"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

// Daily snapshot of lifetime stats per video (from Data API v3)
export const videoSnapshots = sqliteTable(
  "video_snapshots",
  {
    id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id),
    snapshotDate: text("snapshot_date").notNull(), // YYYY-MM-DD
    views: integer("views"),
    likes: integer("likes"),
    comments: integer("comments"),
  },
  (t) => [uniqueIndex("video_snapshot_unique").on(t.videoId, t.snapshotDate)]
);

// Per-video per-day analytics from YouTube Analytics API
export const videoDailyAnalytics = sqliteTable(
  "video_daily_analytics",
  {
    id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
    videoId: text("video_id")
      .notNull()
      .references(() => videos.id),
    channelId: text("channel_id").notNull(),
    date: text("date").notNull(), // YYYY-MM-DD
    views: integer("views").default(0),
    watchTimeMinutes: real("watch_time_minutes").default(0),
    avgViewDurationSeconds: real("avg_view_duration_seconds"),
    avgViewPercentage: real("avg_view_percentage"),
  },
  (t) => [uniqueIndex("video_daily_unique").on(t.videoId, t.date)]
);

// Per-channel per-day analytics from YouTube Analytics API
export const channelDailyAnalytics = sqliteTable(
  "channel_daily_analytics",
  {
    id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
    channelId: text("channel_id")
      .notNull()
      .references(() => channels.id),
    date: text("date").notNull(), // YYYY-MM-DD
    views: integer("views").default(0),
    watchTimeMinutes: real("watch_time_minutes").default(0),
    avgViewDurationSeconds: real("avg_view_duration_seconds"),
    avgViewPercentage: real("avg_view_percentage"),
    impressions: integer("impressions"),
    impressionsCtr: real("impressions_ctr"),
    subscribersGained: integer("subscribers_gained").default(0),
    subscribersLost: integer("subscribers_lost").default(0),
  },
  (t) => [uniqueIndex("channel_daily_unique").on(t.channelId, t.date)]
);

// OAuth tokens for Analytics API access
export const oauthTokens = sqliteTable("oauth_tokens", {
  id: integer("id", { mode: "number" }).primaryKey({ autoIncrement: true }),
  googleAccountId: text("google_account_id").notNull().unique(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  expiresAt: integer("expires_at"), // Unix timestamp (seconds)
  scopes: text("scopes"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export type Channel = typeof channels.$inferSelect;
export type NewChannel = typeof channels.$inferInsert;
export type Video = typeof videos.$inferSelect;
export type NewVideo = typeof videos.$inferInsert;
export type VideoSnapshot = typeof videoSnapshots.$inferSelect;
export type VideoDailyAnalytics = typeof videoDailyAnalytics.$inferSelect;
export type ChannelDailyAnalytics = typeof channelDailyAnalytics.$inferSelect;
export type OAuthToken = typeof oauthTokens.$inferSelect;
