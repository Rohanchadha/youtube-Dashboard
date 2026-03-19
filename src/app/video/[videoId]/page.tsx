"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { MetricCard } from "@/components/cards/MetricCard";
import { ClassificationBadge } from "@/components/badges/ClassificationBadge";
import { ViewCurveChart } from "@/components/charts/ViewCurveChart";
import { TrafficSourcePie } from "@/components/charts/TrafficSourcePie";
import { Skeleton } from "@/components/ui/skeleton";
import { formatViews, formatDuration, velocityLabel } from "@/lib/metrics/derived";
import { getChannelById } from "@/lib/config/channels";
import { THRESHOLDS } from "@/lib/metrics/thresholds";
import type { VideoClassification } from "@/types/metrics";

interface VideoData {
  id: string;
  channelId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
  durationSeconds: number;
  tags: string[];
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  avgViewDurationSeconds: number | null;
  avgViewPercentage: number | null;
  derived: {
    eventScore: number | null;
    evergreenScore: number | null;
    viewVelocity: number;
    ctrEfficiency: number | null;
    viewsPerDayOfLife: number;
    classification: VideoClassification;
  };
  dailyViews: Array<{
    date: string;
    views: number | null;
    watchTimeMinutes: number | null;
    avgViewDurationSeconds: number | null;
    avgViewPercentage: number | null;
  }>;
}

interface TrafficSource {
  type: string;
  views: number;
  watchTimeMinutes: number;
}

export default function VideoPage() {
  const params = useParams<{ videoId: string }>();
  const videoId = params.videoId;

  const [video, setVideo] = useState<VideoData | null>(null);
  const [traffic, setTraffic] = useState<TrafficSource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [videoRes, trafficRes] = await Promise.all([
          fetch(`/api/video/${videoId}`).then((r) => r.json()),
          fetch(`/api/video/${videoId}/traffic`).then((r) => r.json()).catch(() => ({ sources: [] })),
        ]);
        setVideo(videoRes.video ?? null);
        setTraffic(trafficRes.sources ?? []);
      } catch (e) {
        console.error("Failed to load video:", e);
      }
      setLoading(false);
    }
    load();
  }, [videoId]);

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-2/3" />
        <div className="flex gap-4">
          <Skeleton className="w-48 h-27 rounded" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <MetricCard key={i} title="" value="" loading />
          ))}
        </div>
        <Skeleton className="h-52 w-full" />
      </div>
    );
  }

  if (!video) {
    return <div className="p-6 text-muted-foreground">Video not found.</div>;
  }

  const config = getChannelById(video.channelId);
  const color = config?.color ?? "#3B82F6";
  const velocity = video.derived.viewVelocity;
  const velocityColor =
    velocity >= THRESHOLDS.velocity.trendingUp
      ? "text-green-600"
      : velocity < THRESHOLDS.velocity.dying
      ? "text-red-500"
      : "text-gray-500";

  const likeRatio =
    video.totalViews > 0 ? ((video.totalLikes / video.totalViews) * 100).toFixed(2) : "—";

  return (
    <div className="p-6 space-y-6">
      {/* Breadcrumb */}
      <div className="text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">Dashboard</Link>
        {" › "}
        <Link href={`/channel/${video.channelId}`} className="hover:underline" style={{ color }}>
          {config?.name ?? video.channelId}
        </Link>
        {" › "}
        <span className="text-foreground">Video</span>
      </div>

      {/* Video header */}
      <div className="flex gap-4 items-start">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className="w-48 rounded-lg flex-shrink-0 object-cover aspect-video"
        />
        <div className="flex-1">
          <div className="flex items-start gap-2 mb-2">
            <h2 className="text-xl font-bold leading-tight">{video.title}</h2>
            <ClassificationBadge classification={video.derived.classification} size="md" />
          </div>
          <p className="text-sm text-muted-foreground mb-1">
            Published{" "}
            {new Date(video.publishedAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
            {" · "}
            {formatDuration(video.durationSeconds)}
          </p>
          <p className="text-sm text-muted-foreground mb-2">
            Channel:{" "}
            <Link
              href={`/channel/${video.channelId}`}
              className="font-medium hover:underline"
              style={{ color }}
            >
              {config?.name ?? video.channelId}
            </Link>
          </p>
          {video.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {video.tags.slice(0, 8).map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard title="Total Views" value={formatViews(video.totalViews)} />
        <MetricCard
          title="Avg View Duration"
          value={
            video.avgViewDurationSeconds
              ? formatDuration(Math.round(video.avgViewDurationSeconds))
              : "—"
          }
        />
        <MetricCard
          title="Avg View %"
          value={video.avgViewPercentage ? `${video.avgViewPercentage.toFixed(1)}%` : "—"}
        />
        <MetricCard title="Like Ratio" value={`${likeRatio}%`} />
      </div>

      {/* Scores and velocity */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          title="Event Score"
          value={video.derived.eventScore !== null ? `${video.derived.eventScore}%` : "—"}
          subtitle="% views in first 3 days"
        />
        <MetricCard
          title="Evergreen Score"
          value={
            video.derived.evergreenScore !== null ? `${video.derived.evergreenScore}%` : "—"
          }
          subtitle={
            video.derived.evergreenScore === null ? "< 45 days old" : "% views in weeks 4–8"
          }
        />
        <MetricCard
          title="View Velocity"
          value={`×${velocity.toFixed(2)}`}
          subtitle={`${velocityLabel(velocity)} (7d vs prior 7d)`}
        />
        <MetricCard
          title="Views / Day of Life"
          value={formatViews(Math.round(video.derived.viewsPerDayOfLife))}
          subtitle="age-normalized rate"
        />
      </div>

      {/* View curve */}
      {video.dailyViews.length > 0 && (
        <div className="border rounded-lg p-4">
          <h3 className="font-semibold mb-1">View Curve</h3>
          <p className="text-sm text-muted-foreground mb-3">
            Orange dashed line = day 3 (event window) · Green dashed line = day 28 (evergreen window)
          </p>
          <ViewCurveChart
            data={video.dailyViews}
            publishedAt={video.publishedAt}
            color={color}
          />
        </div>
      )}

      {/* Traffic sources */}
      {traffic.length > 0 && (
        <div className="border rounded-lg p-4">
          <h3 className="font-semibold mb-3">Traffic Sources</h3>
          <TrafficSourcePie sources={traffic} />
        </div>
      )}

      {video.dailyViews.length === 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
          No daily analytics data yet. Run the daily snapshot cron to populate view curves.
        </div>
      )}
    </div>
  );
}
