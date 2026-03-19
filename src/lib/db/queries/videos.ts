import { getDb } from "../client";
import { videos, videoSnapshots, videoDailyAnalytics } from "../schema";
import { eq, and, gte, desc, inArray } from "drizzle-orm";

export async function upsertVideo(data: {
  id: string;
  channelId: string;
  title: string;
  publishedAt: Date;
  durationSeconds?: number | null;
  tags?: string[] | null;
  thumbnailUrl?: string | null;
}) {
  const db = getDb();
  await db
    .insert(videos)
    .values({
      ...data,
      tags: data.tags ? JSON.stringify(data.tags) : null,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: videos.id,
      set: {
        title: data.title,
        durationSeconds: data.durationSeconds,
        tags: data.tags ? JSON.stringify(data.tags) : null,
        thumbnailUrl: data.thumbnailUrl,
        updatedAt: new Date(),
      },
    });
}

export async function getVideosByChannel(channelId: string) {
  const db = getDb();
  return db
    .select()
    .from(videos)
    .where(eq(videos.channelId, channelId))
    .orderBy(desc(videos.publishedAt));
}

export async function getVideoById(id: string) {
  const db = getDb();
  const [video] = await db.select().from(videos).where(eq(videos.id, id)).limit(1);
  return video ?? null;
}

export async function upsertVideoSnapshot(data: {
  videoId: string;
  snapshotDate: string;
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
}) {
  const db = getDb();
  await db
    .insert(videoSnapshots)
    .values(data)
    .onConflictDoUpdate({
      target: [videoSnapshots.videoId, videoSnapshots.snapshotDate],
      set: {
        views: data.views,
        likes: data.likes,
        comments: data.comments,
      },
    });
}

export async function getLatestVideoSnapshot(videoId: string) {
  const db = getDb();
  const [snapshot] = await db
    .select()
    .from(videoSnapshots)
    .where(eq(videoSnapshots.videoId, videoId))
    .orderBy(desc(videoSnapshots.snapshotDate))
    .limit(1);
  return snapshot ?? null;
}

export async function upsertVideoDailyAnalytics(data: {
  videoId: string;
  channelId: string;
  date: string;
  views: number;
  watchTimeMinutes: number;
  avgViewDurationSeconds?: number | null;
  avgViewPercentage?: number | null;
}) {
  const db = getDb();
  await db
    .insert(videoDailyAnalytics)
    .values(data)
    .onConflictDoUpdate({
      target: [videoDailyAnalytics.videoId, videoDailyAnalytics.date],
      set: {
        views: data.views,
        watchTimeMinutes: data.watchTimeMinutes,
        avgViewDurationSeconds: data.avgViewDurationSeconds,
        avgViewPercentage: data.avgViewPercentage,
      },
    });
}

export async function getVideoDailyAnalytics(videoId: string) {
  const db = getDb();
  return db
    .select()
    .from(videoDailyAnalytics)
    .where(eq(videoDailyAnalytics.videoId, videoId))
    .orderBy(videoDailyAnalytics.date);
}

export async function getVideoDailyAnalyticsSince(videoId: string, sinceDate: string) {
  const db = getDb();
  return db
    .select()
    .from(videoDailyAnalytics)
    .where(
      and(eq(videoDailyAnalytics.videoId, videoId), gte(videoDailyAnalytics.date, sinceDate))
    )
    .orderBy(videoDailyAnalytics.date);
}

// Get recent daily analytics for all videos in a channel (for trending calculation)
export async function getChannelVideosDailyAnalyticsSince(
  channelId: string,
  sinceDate: string
) {
  const db = getDb();
  return db
    .select()
    .from(videoDailyAnalytics)
    .where(
      and(
        eq(videoDailyAnalytics.channelId, channelId),
        gte(videoDailyAnalytics.date, sinceDate)
      )
    )
    .orderBy(videoDailyAnalytics.date);
}
