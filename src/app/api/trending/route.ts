import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { CHANNELS } from "@/lib/config/channels";
import { fetchTopVideosByViews } from "@/lib/youtube/analytics-api";
import { getVideoById } from "@/lib/db/queries/videos";

const getTrendingVideos = unstable_cache(
  async () => {
    const now = new Date();
    const endDate = now.toISOString().split("T")[0];

    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const startDate = twoDaysAgo.toISOString().split("T")[0];

    // Prior 48h window for velocity comparison
    const fourDaysAgo = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000);
    const priorStartDate = fourDaysAgo.toISOString().split("T")[0];
    const priorEndDate = twoDaysAgo.toISOString().split("T")[0];

    const allTrending = [];

    for (const channel of CHANNELS) {
      try {
        const [current, prior] = await Promise.all([
          fetchTopVideosByViews(channel.id, startDate, endDate, 10),
          fetchTopVideosByViews(channel.id, priorStartDate, priorEndDate, 10),
        ]);

        const priorMap = new Map(prior.map((v) => [v.videoId, v.views]));

        for (const video of current) {
          const dbVideo = await getVideoById(video.videoId);
          const priorViews = priorMap.get(video.videoId) ?? 0;
          const velocity = priorViews > 0 ? video.views / priorViews : video.views > 0 ? 2 : 1;

          allTrending.push({
            videoId: video.videoId,
            channelId: channel.id,
            channelName: channel.name,
            channelColor: channel.color,
            title: dbVideo?.title ?? `Video ${video.videoId}`,
            thumbnailUrl: dbVideo?.thumbnailUrl ?? "",
            publishedAt: dbVideo?.publishedAt?.toISOString() ?? "",
            viewsLast48h: video.views,
            viewsLast48hPrior: priorViews,
            velocity: Math.round(velocity * 100) / 100,
            avgViewDuration: video.avgViewDuration,
          });
        }
      } catch (err) {
        console.warn(`Could not fetch trending for channel ${channel.id}:`, err);
      }
    }

    // Sort by views descending, take top 20 across all channels
    return allTrending.sort((a, b) => b.viewsLast48h - a.viewsLast48h).slice(0, 20);
  },
  ["trending-videos"],
  { revalidate: 900 } // 15 minutes
);

export async function GET() {
  try {
    const trending = await getTrendingVideos();
    return NextResponse.json({ trending });
  } catch (error) {
    console.error("Failed to fetch trending videos:", error);
    return NextResponse.json({ error: "Failed to fetch trending" }, { status: 500 });
  }
}
