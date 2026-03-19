import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { getVideosByChannel } from "@/lib/db/queries/videos";
import { getVideoDailyAnalyticsSince } from "@/lib/db/queries/videos";
import { getLatestVideoSnapshot } from "@/lib/db/queries/videos";
import { computeDerivedMetrics } from "@/lib/metrics/derived";
import type { DailyViewEntry } from "@/lib/metrics/derived";
import type { VideoWithMetrics } from "@/types/metrics";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  const { channelId } = await params;

  try {
    const getVideos = unstable_cache(
      async () => {
        const videos = await getVideosByChannel(channelId);
        const now = new Date();
        const since90 = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        const sinceDate = since90.toISOString().split("T")[0];

        const result: VideoWithMetrics[] = [];

        for (const video of videos) {
          const snapshot = await getLatestVideoSnapshot(video.id);
          const dailyRows = await getVideoDailyAnalyticsSince(video.id, sinceDate);

          const dailyViews: DailyViewEntry[] = dailyRows.map((r) => ({
            date: r.date,
            views: r.views ?? 0,
          }));

          const totalViews = snapshot?.views ?? 0;
          const publishedAt = video.publishedAt ?? new Date();

          // Views in windows
          const now7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          const now28 = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);
          const now48h = new Date(now.getTime() - 48 * 60 * 60 * 1000);

          const viewsLast7Days = dailyRows
            .filter((r) => r.date >= now7.toISOString().split("T")[0])
            .reduce((s, r) => s + (r.views ?? 0), 0);

          const viewsLast28Days = dailyRows
            .filter((r) => r.date >= now28.toISOString().split("T")[0])
            .reduce((s, r) => s + (r.views ?? 0), 0);

          const viewsLast48Hours = dailyRows
            .filter((r) => r.date >= now48h.toISOString().split("T")[0])
            .reduce((s, r) => s + (r.views ?? 0), 0);

          // Avg analytics metrics (use most recent entries)
          const recentRows = dailyRows.slice(-7);
          const avgViewDuration =
            recentRows.length > 0
              ? recentRows.reduce((s, r) => s + (r.avgViewDurationSeconds ?? 0), 0) /
                recentRows.length
              : null;
          const avgViewPct =
            recentRows.length > 0
              ? recentRows.reduce((s, r) => s + (r.avgViewPercentage ?? 0), 0) /
                recentRows.length
              : null;

          const derived = computeDerivedMetrics(
            dailyViews,
            publishedAt,
            totalViews,
            null, // video CTR - would come from Analytics API
            null // channel avg CTR
          );

          result.push({
            id: video.id,
            channelId: video.channelId,
            title: video.title,
            thumbnailUrl: video.thumbnailUrl ?? "",
            publishedAt: publishedAt.toISOString(),
            durationSeconds: video.durationSeconds ?? 0,
            totalViews,
            totalLikes: snapshot?.likes ?? 0,
            totalComments: snapshot?.comments ?? 0,
            avgViewDurationSeconds: avgViewDuration,
            avgViewPercentage: avgViewPct,
            impressions: null,
            ctr: null,
            viewsLast7Days,
            viewsLast28Days,
            viewsLast48Hours,
            derived,
          });
        }

        return result;
      },
      [`channel-videos-${channelId}`],
      { revalidate: 1800 }
    );

    const videos = await getVideos();
    return NextResponse.json({ videos });
  } catch (error) {
    console.error("Failed to fetch channel videos:", error);
    return NextResponse.json({ error: "Failed to fetch videos" }, { status: 500 });
  }
}
