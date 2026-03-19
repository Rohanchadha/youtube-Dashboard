import Link from "next/link";
import { CHANNELS } from "@/lib/config/channels";
import { getVideosByChannel } from "@/lib/db/queries/videos";
import { getVideoDailyAnalyticsSince } from "@/lib/db/queries/videos";
import { getLatestVideoSnapshot } from "@/lib/db/queries/videos";
import { computeViewVelocity } from "@/lib/metrics/derived";
import type { DailyViewEntry } from "@/lib/metrics/derived";
import { THRESHOLDS } from "@/lib/metrics/thresholds";
import { formatViews } from "@/lib/metrics/derived";
import { ClassificationBadge } from "@/components/badges/ClassificationBadge";

export async function NeedsAttentionSection() {
  const since90 = new Date();
  since90.setDate(since90.getDate() - 90);
  const sinceDate = since90.toISOString().split("T")[0];

  const attentionVideos = [];

  for (const channel of CHANNELS) {
    const videos = await getVideosByChannel(channel.id);
    for (const video of videos) {
      if (!video.publishedAt) continue;
      const ageMs = Date.now() - video.publishedAt.getTime();
      const ageDays = ageMs / (1000 * 60 * 60 * 24);
      if (ageDays < THRESHOLDS.underperformer.minAgeDays) continue;

      const dailyRows = await getVideoDailyAnalyticsSince(video.id, sinceDate);
      const dailyViews: DailyViewEntry[] = dailyRows.map((r) => ({
        date: r.date,
        views: r.views ?? 0,
      }));

      const velocity = computeViewVelocity(dailyViews);
      if (velocity >= THRESHOLDS.velocity.dying) continue;

      const snapshot = await getLatestVideoSnapshot(video.id);
      attentionVideos.push({
        id: video.id,
        channelId: channel.id,
        channelName: channel.name,
        channelColor: channel.color,
        title: video.title,
        thumbnailUrl: video.thumbnailUrl ?? "",
        totalViews: snapshot?.views ?? 0,
        velocity,
      });
    }
  }

  // Sort by velocity ascending (most dying first)
  attentionVideos.sort((a, b) => a.velocity - b.velocity);
  const top = attentionVideos.slice(0, 10);

  if (top.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No underperforming videos detected. Run the daily snapshot first to populate data.
      </p>
    );
  }

  return (
    <div className="grid gap-2">
      {top.map((video) => (
        <Link
          key={video.id}
          href={`/video/${video.id}`}
          className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
        >
          {video.thumbnailUrl && (
            <img
              src={video.thumbnailUrl}
              alt=""
              className="w-16 h-9 object-cover rounded flex-shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium line-clamp-1">{video.title}</p>
            <p className="text-xs text-muted-foreground">
              <span style={{ color: video.channelColor }}>{video.channelName}</span>
              {" · "}
              {formatViews(video.totalViews)} total views
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <ClassificationBadge classification="underperformer" />
            <span className="text-xs text-red-500 font-medium">
              ×{video.velocity.toFixed(2)} velocity
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
