import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { fetchVideoDetails } from "@/lib/youtube/data-api";
import { parseDuration } from "@/lib/youtube/data-api";
import { getVideoById } from "@/lib/db/queries/videos";
import { getLatestVideoSnapshot } from "@/lib/db/queries/videos";
import { getVideoDailyAnalytics } from "@/lib/db/queries/videos";
import { computeDerivedMetrics } from "@/lib/metrics/derived";
import type { DailyViewEntry } from "@/lib/metrics/derived";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ videoId: string }> }
) {
  const { videoId } = await params;

  try {
    const getVideo = unstable_cache(
      async () => {
        // Get from DB first, fallback to API
        const dbVideo = await getVideoById(videoId);
        const snapshot = await getLatestVideoSnapshot(videoId);
        const dailyRows = await getVideoDailyAnalytics(videoId);

        // Fetch fresh stats from Data API
        const [ytVideo] = await fetchVideoDetails([videoId]);
        if (!ytVideo) return null;

        const publishedAt = new Date(ytVideo.snippet.publishedAt);
        const durationSeconds = parseDuration(ytVideo.contentDetails.duration);
        const totalViews = parseInt(ytVideo.statistics.viewCount ?? "0");

        const dailyViews: DailyViewEntry[] = dailyRows.map((r) => ({
          date: r.date,
          views: r.views ?? 0,
        }));

        const derived = computeDerivedMetrics(
          dailyViews,
          publishedAt,
          totalViews,
          null,
          null
        );

        // Avg view duration and percentage from recent daily analytics
        const recentRows = dailyRows.slice(-30);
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

        return {
          id: videoId,
          channelId: ytVideo.snippet.channelId,
          title: ytVideo.snippet.title,
          description: ytVideo.snippet.description,
          thumbnailUrl:
            ytVideo.snippet.thumbnails.maxres?.url ??
            ytVideo.snippet.thumbnails.high?.url ??
            "",
          publishedAt: publishedAt.toISOString(),
          durationSeconds,
          tags: ytVideo.snippet.tags ?? [],
          totalViews,
          totalLikes: parseInt(ytVideo.statistics.likeCount ?? "0"),
          totalComments: parseInt(ytVideo.statistics.commentCount ?? "0"),
          avgViewDurationSeconds: avgViewDuration,
          avgViewPercentage: avgViewPct,
          derived,
          dailyViews: dailyRows.map((r) => ({
            date: r.date,
            views: r.views,
            watchTimeMinutes: r.watchTimeMinutes,
            avgViewDurationSeconds: r.avgViewDurationSeconds,
            avgViewPercentage: r.avgViewPercentage,
          })),
        };
      },
      [`video-${videoId}`],
      { revalidate: 1800 }
    );

    const video = await getVideo();
    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });
    return NextResponse.json({ video });
  } catch (error) {
    console.error("Failed to fetch video:", error);
    return NextResponse.json({ error: "Failed to fetch video" }, { status: 500 });
  }
}
