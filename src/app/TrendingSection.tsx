import { TrendingTable } from "@/components/tables/TrendingTable";
import { CHANNELS } from "@/lib/config/channels";
import { fetchTopVideosByViews } from "@/lib/youtube/analytics-api";
import { getVideoById } from "@/lib/db/queries/videos";
import { unstable_cache } from "next/cache";

const getTrending = unstable_cache(
  async () => {
    const now = new Date();
    const endDate = now.toISOString().split("T")[0];
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const startDate = twoDaysAgo.toISOString().split("T")[0];
    const fourDaysAgo = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000);
    const priorStartDate = fourDaysAgo.toISOString().split("T")[0];
    const priorEndDate = startDate;

    const all = [];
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
          all.push({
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
      } catch {
        // Skip channels with errors (e.g., OAuth not configured yet)
      }
    }

    return all.sort((a, b) => b.viewsLast48h - a.viewsLast48h).slice(0, 20);
  },
  ["trending-home"],
  { revalidate: 900 }
);

export async function TrendingSection() {
  try {
    const trending = await getTrending();
    if (trending.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          No trending data yet. Run the daily snapshot cron to populate data.
        </p>
      );
    }
    return <TrendingTable videos={trending} />;
  } catch {
    return (
      <p className="text-sm text-muted-foreground">
        Trending data requires Google OAuth setup. Sign in first.
      </p>
    );
  }
}
