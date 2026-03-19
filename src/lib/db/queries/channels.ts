import { getDb } from "../client";
import { channels, channelDailyAnalytics } from "../schema";
import { eq, gte, desc } from "drizzle-orm";

export async function upsertChannel(data: {
  id: string;
  name: string;
  handle?: string | null;
  thumbnailUrl?: string | null;
  uploadsPlaylistId?: string | null;
  subscriberCount?: number | null;
  totalViews?: number | null;
  videoCount?: number | null;
}) {
  const db = getDb();
  await db
    .insert(channels)
    .values({ ...data, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: channels.id,
      set: {
        name: data.name,
        handle: data.handle,
        thumbnailUrl: data.thumbnailUrl,
        uploadsPlaylistId: data.uploadsPlaylistId,
        subscriberCount: data.subscriberCount,
        totalViews: data.totalViews,
        videoCount: data.videoCount,
        updatedAt: new Date(),
      },
    });
}

export async function getAllChannels() {
  const db = getDb();
  return db.select().from(channels);
}

export async function getChannelById(id: string) {
  const db = getDb();
  const [channel] = await db.select().from(channels).where(eq(channels.id, id)).limit(1);
  return channel ?? null;
}

export async function upsertChannelDailyAnalytics(data: {
  channelId: string;
  date: string;
  views: number;
  watchTimeMinutes: number;
  avgViewDurationSeconds?: number | null;
  avgViewPercentage?: number | null;
  impressions?: number | null;
  impressionsCtr?: number | null;
  subscribersGained: number;
  subscribersLost: number;
}) {
  const db = getDb();
  await db
    .insert(channelDailyAnalytics)
    .values(data)
    .onConflictDoUpdate({
      target: [channelDailyAnalytics.channelId, channelDailyAnalytics.date],
      set: {
        views: data.views,
        watchTimeMinutes: data.watchTimeMinutes,
        avgViewDurationSeconds: data.avgViewDurationSeconds,
        avgViewPercentage: data.avgViewPercentage,
        impressions: data.impressions,
        impressionsCtr: data.impressionsCtr,
        subscribersGained: data.subscribersGained,
        subscribersLost: data.subscribersLost,
      },
    });
}

export async function getChannelDailyAnalytics(channelId: string, since: string) {
  const db = getDb();
  return db
    .select()
    .from(channelDailyAnalytics)
    .where(
      eq(channelDailyAnalytics.channelId, channelId)
    )
    .orderBy(channelDailyAnalytics.date);
}

export async function getChannelAnalyticsSince(channelId: string, sinceDate: string) {
  const db = getDb();
  return db
    .select()
    .from(channelDailyAnalytics)
    .where(eq(channelDailyAnalytics.channelId, channelId))
    .orderBy(channelDailyAnalytics.date);
}
