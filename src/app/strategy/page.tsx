import Link from "next/link";
import { CHANNELS } from "@/lib/config/channels";
import { getVideosByChannel } from "@/lib/db/queries/videos";
import { getVideoDailyAnalyticsSince } from "@/lib/db/queries/videos";
import { getLatestVideoSnapshot } from "@/lib/db/queries/videos";
import {
  computeEventScore,
  computeEvergreenScore,
  computeViewVelocity,
  classifyVideo,
} from "@/lib/metrics/derived";
import type { DailyViewEntry } from "@/lib/metrics/derived";
import { formatViews, formatDuration } from "@/lib/metrics/derived";
import { THRESHOLDS } from "@/lib/metrics/thresholds";
import { ClassificationBadge } from "@/components/badges/ClassificationBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function getStrategyData() {
  const since180 = new Date();
  since180.setDate(since180.getDate() - 180);
  const sinceDate = since180.toISOString().split("T")[0];

  interface VideoEntry {
    id: string;
    channelId: string;
    channelName: string;
    channelColor: string;
    title: string;
    thumbnailUrl: string;
    publishedAt: Date;
    durationSeconds: number;
    totalViews: number;
    totalLikes: number;
    viewsLast7Days: number;
    eventScore: number | null;
    evergreenScore: number | null;
    velocity: number;
    classification: ReturnType<typeof classifyVideo>;
  }

  const allVideos: VideoEntry[] = [];

  for (const channel of CHANNELS) {
    const videos = await getVideosByChannel(channel.id);

    for (const video of videos) {
      if (!video.publishedAt) continue;
      const snapshot = await getLatestVideoSnapshot(video.id);
      const dailyRows = await getVideoDailyAnalyticsSince(video.id, sinceDate);

      const dailyViews: DailyViewEntry[] = dailyRows.map((r) => ({
        date: r.date,
        views: r.views ?? 0,
      }));

      const totalViews = snapshot?.views ?? 0;
      const publishedAt = video.publishedAt;

      const eventScore = computeEventScore(dailyViews, publishedAt, totalViews);
      const evergreenScore = computeEvergreenScore(dailyViews, publishedAt, totalViews);
      const velocity = computeViewVelocity(dailyViews);
      const classification = classifyVideo(eventScore, evergreenScore, velocity, publishedAt);

      const now7 = new Date();
      now7.setDate(now7.getDate() - 7);
      const viewsLast7Days = dailyRows
        .filter((r) => r.date >= now7.toISOString().split("T")[0])
        .reduce((s, r) => s + (r.views ?? 0), 0);

      allVideos.push({
        id: video.id,
        channelId: channel.id,
        channelName: channel.name,
        channelColor: channel.color,
        title: video.title,
        thumbnailUrl: video.thumbnailUrl ?? "",
        publishedAt,
        durationSeconds: video.durationSeconds ?? 0,
        totalViews,
        totalLikes: snapshot?.likes ?? 0,
        viewsLast7Days,
        eventScore,
        evergreenScore,
        velocity,
        classification,
      });
    }
  }

  const evergreenVideos = allVideos
    .filter((v) => v.classification === "evergreen")
    .sort((a, b) => b.viewsLast7Days - a.viewsLast7Days);

  const eventPostMortems = allVideos
    .filter((v) => {
      if (v.classification !== "event") return false;
      const ageDays = (Date.now() - v.publishedAt.getTime()) / (1000 * 60 * 60 * 24);
      return ageDays > 14;
    })
    .sort((a, b) => b.totalViews - a.totalViews)
    .slice(0, 20);

  const underperformers = allVideos
    .filter((v) => v.classification === "underperformer")
    .sort((a, b) => a.velocity - b.velocity)
    .slice(0, 15);

  // "Double down" — videos that perform above their channel average
  const channelAvgViews: Record<string, number> = {};
  for (const ch of CHANNELS) {
    const chVideos = allVideos.filter((v) => v.channelId === ch.id && v.totalViews > 0);
    if (chVideos.length > 0) {
      channelAvgViews[ch.id] =
        chVideos.reduce((s, v) => s + v.totalViews, 0) / chVideos.length;
    }
  }

  const doubleDown = allVideos
    .filter((v) => {
      const avg = channelAvgViews[v.channelId];
      if (!avg) return false;
      return v.totalViews > avg * 1.5;
    })
    .sort((a, b) => b.totalViews - a.totalViews)
    .slice(0, 20);

  return { evergreenVideos, eventPostMortems, underperformers, doubleDown, allVideos };
}

function VideoRow({
  video,
}: {
  video: Awaited<ReturnType<typeof getStrategyData>>["evergreenVideos"][0];
}) {
  return (
    <Link
      href={`/video/${video.id}`}
      className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
    >
      {video.thumbnailUrl && (
        <img
          src={video.thumbnailUrl}
          alt=""
          className="w-14 h-8 object-cover rounded flex-shrink-0"
        />
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium line-clamp-1">{video.title}</p>
        <p className="text-xs text-muted-foreground">
          <span style={{ color: video.channelColor }}>{video.channelName}</span>
          {" · "}
          {formatViews(video.totalViews)} total · {formatDuration(video.durationSeconds)}
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0 text-xs">
        <span className="text-green-600 font-medium">{formatViews(video.viewsLast7Days)}/7d</span>
        <ClassificationBadge classification={video.classification} />
      </div>
    </Link>
  );
}

export default async function StrategyPage() {
  const { evergreenVideos, eventPostMortems, underperformers, doubleDown, allVideos } =
    await getStrategyData();

  const hasData = allVideos.length > 0;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Content Strategy Board</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Actionable insights for your content team
        </p>
      </div>

      {!hasData && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
          No video data yet. Add your channel IDs to{" "}
          <code className="bg-amber-100 px-1 rounded">src/lib/config/channels.ts</code> and run
          the daily snapshot cron.
        </div>
      )}

      {/* Overview stats */}
      {hasData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm text-muted-foreground">Evergreen Videos</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-600">{evergreenVideos.length}</p>
              <p className="text-xs text-muted-foreground">bringing steady views</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm text-muted-foreground">Event Videos</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-orange-500">{eventPostMortems.length}</p>
              <p className="text-xs text-muted-foreground">past peak (14+ days old)</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm text-muted-foreground">Underperformers</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-red-500">{underperformers.length}</p>
              <p className="text-xs text-muted-foreground">dying velocity</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm text-muted-foreground">Double Down</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-blue-600">{doubleDown.length}</p>
              <p className="text-xs text-muted-foreground">1.5× above channel avg</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Evergreen Library */}
      {evergreenVideos.length > 0 && (
        <section>
          <div className="mb-3">
            <h3 className="text-lg font-semibold text-green-700">
              🌱 Evergreen Library
            </h3>
            <p className="text-sm text-muted-foreground">
              These videos have sustained long-tail views. Promote and protect them — they&apos;re
              your best long-term assets.
            </p>
          </div>
          <div className="space-y-2">
            {evergreenVideos.slice(0, 15).map((video) => (
              <VideoRow key={video.id} video={video} />
            ))}
          </div>
        </section>
      )}

      {/* Double Down */}
      {doubleDown.length > 0 && (
        <section>
          <div className="mb-3">
            <h3 className="text-lg font-semibold text-blue-700">
              🚀 Double Down
            </h3>
            <p className="text-sm text-muted-foreground">
              Videos performing 1.5× above their channel average. Make more content like these.
            </p>
          </div>
          <div className="space-y-2">
            {doubleDown.slice(0, 15).map((video) => (
              <VideoRow key={video.id} video={video} />
            ))}
          </div>
        </section>
      )}

      {/* Event post-mortems */}
      {eventPostMortems.length > 0 && (
        <section>
          <div className="mb-3">
            <h3 className="text-lg font-semibold text-orange-700">
              ⚡ Event Video Post-Mortems
            </h3>
            <p className="text-sm text-muted-foreground">
              Event-driven videos now past their peak (14+ days old). Did they retain any
              audience or go flat?
            </p>
          </div>
          <div className="space-y-2">
            {eventPostMortems.map((video) => (
              <VideoRow key={video.id} video={video} />
            ))}
          </div>
        </section>
      )}

      {/* Underperformers */}
      {underperformers.length > 0 && (
        <section>
          <div className="mb-3">
            <h3 className="text-lg font-semibold text-red-700">
              ⚠️ Underperformers
            </h3>
            <p className="text-sm text-muted-foreground">
              Videos with rapidly declining views. Consider if thumbnails or titles need
              refreshing, or if these topics aren&apos;t resonating.
            </p>
          </div>
          <div className="space-y-2">
            {underperformers.map((video) => (
              <VideoRow key={video.id} video={video} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
