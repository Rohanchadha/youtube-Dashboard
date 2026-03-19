import { google } from "googleapis";
import { getDb } from "@/lib/db/client";
import { oauthTokens } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  ChannelDailyMetrics,
  VideoDailyMetrics,
  TrafficSource,
  AnalyticsReport,
} from "@/types/youtube";

const GOOGLE_ACCOUNT_ID = "primary";

// Get a fresh OAuth2 client using the stored refresh token
async function getOAuthClient() {
  const db = getDb();
  const [token] = await db
    .select()
    .from(oauthTokens)
    .where(eq(oauthTokens.googleAccountId, GOOGLE_ACCOUNT_ID))
    .limit(1);

  if (!token?.refreshToken) {
    throw new Error("No OAuth token found. Please sign in at /api/auth/signin");
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    refresh_token: token.refreshToken,
    access_token: token.accessToken ?? undefined,
    expiry_date: token.expiresAt ? token.expiresAt * 1000 : undefined,
  });

  // Refresh if expired
  const now = Math.floor(Date.now() / 1000);
  if (!token.expiresAt || token.expiresAt < now + 60) {
    const { credentials } = await oauth2Client.refreshAccessToken();
    oauth2Client.setCredentials(credentials);

    // Persist the new access token
    await db
      .update(oauthTokens)
      .set({
        accessToken: credentials.access_token ?? null,
        expiresAt: credentials.expiry_date
          ? Math.floor(credentials.expiry_date / 1000)
          : null,
        updatedAt: new Date(),
      })
      .where(eq(oauthTokens.googleAccountId, GOOGLE_ACCOUNT_ID));
  }

  return oauth2Client;
}

// Helper to parse Analytics API rows into a typed array using column headers
function parseAnalyticsRows<T extends Record<string, unknown>>(
  report: AnalyticsReport,
  mapper: (row: (string | number)[]) => T
): T[] {
  if (!report.rows) return [];
  return report.rows.map(mapper);
}

// Fetch channel-level daily metrics for a date range
export async function fetchChannelDailyMetrics(
  channelId: string,
  startDate: string,
  endDate: string
): Promise<ChannelDailyMetrics[]> {
  const auth = await getOAuthClient();
  const youtubeAnalytics = google.youtubeAnalytics({ version: "v2", auth });

  const res = await youtubeAnalytics.reports.query({
    ids: `channel==${channelId}`,
    startDate,
    endDate,
    metrics: [
      "views",
      "estimatedMinutesWatched",
      "averageViewDuration",
      "averageViewPercentage",
      "impressions",
      "impressionsClickThroughRate",
      "subscribersGained",
      "subscribersLost",
    ].join(","),
    dimensions: "day",
    sort: "day",
  });

  const data = res.data as unknown as AnalyticsReport;
  return parseAnalyticsRows(data, (row) => ({
    date: row[0] as string,
    views: Number(row[1]),
    watchTimeMinutes: Number(row[2]),
    avgViewDurationSeconds: Number(row[3]),
    avgViewPercentage: Number(row[4]),
    impressions: Number(row[5]),
    ctr: Number(row[6]),
    subscribersGained: Number(row[7]),
    subscribersLost: Number(row[8]),
  }));
}

// Fetch per-video daily views for the view curve (event/evergreen detection)
export async function fetchVideoDailyMetrics(
  channelId: string,
  videoId: string,
  startDate: string,
  endDate: string
): Promise<VideoDailyMetrics[]> {
  const auth = await getOAuthClient();
  const youtubeAnalytics = google.youtubeAnalytics({ version: "v2", auth });

  const res = await youtubeAnalytics.reports.query({
    ids: `channel==${channelId}`,
    startDate,
    endDate,
    metrics: [
      "views",
      "estimatedMinutesWatched",
      "averageViewDuration",
      "averageViewPercentage",
    ].join(","),
    dimensions: "day",
    filters: `video==${videoId}`,
    sort: "day",
  });

  const data = res.data as unknown as AnalyticsReport;
  return parseAnalyticsRows(data, (row) => ({
    date: row[0] as string,
    videoId,
    views: Number(row[1]),
    watchTimeMinutes: Number(row[2]),
    avgViewDurationSeconds: Number(row[3]),
    avgViewPercentage: Number(row[4]),
  }));
}

// Fetch top videos by views for a channel in a date range (for trending)
export async function fetchTopVideosByViews(
  channelId: string,
  startDate: string,
  endDate: string,
  maxResults = 25
): Promise<
  Array<{ videoId: string; views: number; watchTimeMinutes: number; avgViewDuration: number }>
> {
  const auth = await getOAuthClient();
  const youtubeAnalytics = google.youtubeAnalytics({ version: "v2", auth });

  const res = await youtubeAnalytics.reports.query({
    ids: `channel==${channelId}`,
    startDate,
    endDate,
    metrics: ["views", "estimatedMinutesWatched", "averageViewDuration"].join(","),
    dimensions: "video",
    sort: "-views",
    maxResults,
  });

  const data = res.data as unknown as AnalyticsReport;
  return parseAnalyticsRows(data, (row) => ({
    videoId: row[0] as string,
    views: Number(row[1]),
    watchTimeMinutes: Number(row[2]),
    avgViewDuration: Number(row[3]),
  }));
}

// Fetch traffic source breakdown for a video
export async function fetchVideoTrafficSources(
  channelId: string,
  videoId: string,
  startDate: string,
  endDate: string
): Promise<TrafficSource[]> {
  const auth = await getOAuthClient();
  const youtubeAnalytics = google.youtubeAnalytics({ version: "v2", auth });

  const res = await youtubeAnalytics.reports.query({
    ids: `channel==${channelId}`,
    startDate,
    endDate,
    metrics: ["views", "estimatedMinutesWatched"].join(","),
    dimensions: "insightTrafficSourceType",
    filters: `video==${videoId}`,
    sort: "-views",
  });

  const data = res.data as unknown as AnalyticsReport;
  return parseAnalyticsRows(data, (row) => ({
    type: row[0] as string,
    views: Number(row[1]),
    watchTimeMinutes: Number(row[2]),
  }));
}
