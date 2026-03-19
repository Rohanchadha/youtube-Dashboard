"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MetricCard } from "@/components/cards/MetricCard";
import { VideoTable } from "@/components/tables/VideoTable";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import { EvergreenScatterPlot } from "@/components/charts/EvergreenScatterPlot";
import { ClassificationBadge } from "@/components/badges/ClassificationBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatViews } from "@/lib/metrics/derived";
import { getChannelById } from "@/lib/config/channels";
import type { VideoWithMetrics } from "@/types/metrics";

interface ChannelDetails {
  id: string;
  name: string;
  color: string;
  thumbnailUrl: string;
  subscriberCount: number;
  totalViews: number;
  videoCount: number;
}

interface AnalyticsRow {
  channelId: string;
  date: string;
  views: number | null;
  watchTimeMinutes: number | null;
  avgViewDurationSeconds: number | null;
  avgViewPercentage: number | null;
  impressions: number | null;
  impressionsCtr: number | null;
  subscribersGained: number | null;
  subscribersLost: number | null;
}

export default function ChannelPage() {
  const params = useParams<{ channelId: string }>();
  const channelId = params.channelId;
  const config = getChannelById(channelId);

  const [channel, setChannel] = useState<ChannelDetails | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsRow[]>([]);
  const [videos, setVideos] = useState<VideoWithMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("views");

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [chRes, analyticsRes, videosRes] = await Promise.all([
          fetch(`/api/channel/${channelId}`).then((r) => r.json()),
          fetch(`/api/channel/${channelId}/analytics?days=90`).then((r) => r.json()),
          fetch(`/api/channel/${channelId}/videos`).then((r) => r.json()),
        ]);
        setChannel(chRes.channel ?? null);
        setAnalytics(analyticsRes.analytics ?? []);
        setVideos(videosRes.videos ?? []);
      } catch (e) {
        console.error("Failed to load channel data:", e);
      }
      setLoading(false);
    }
    load();
  }, [channelId]);

  const color = config?.color ?? channel?.color ?? "#3B82F6";

  // Compute summary metrics from analytics
  const since28 = new Date();
  since28.setDate(since28.getDate() - 28);
  const sinceDate28 = since28.toISOString().split("T")[0];

  const analytics28 = analytics.filter((a) => a.date >= sinceDate28);
  const totalViews28 = analytics28.reduce((s, a) => s + (a.views ?? 0), 0);
  const totalWatchHours28 = Math.round(
    analytics28.reduce((s, a) => s + (a.watchTimeMinutes ?? 0), 0) / 60
  );
  const avgCtr =
    analytics28.length > 0
      ? analytics28.reduce((s, a) => s + (a.impressionsCtr ?? 0), 0) / analytics28.length
      : 0;
  const subsGained = analytics28.reduce((s, a) => s + (a.subscribersGained ?? 0), 0);

  // Chart data
  const SERIES_MAP: Record<string, { key: string; label: string }[]> = {
    views: [{ key: "views", label: "Views" }],
    watch_time: [{ key: "watchTimeHours", label: "Watch Hours" }],
    ctr: [{ key: "impressionsCtr", label: "CTR %" }],
    subs: [{ key: "subscribersGained", label: "Subscribers Gained" }],
  };

  const chartData = analytics.map((a) => ({
    date: a.date,
    views: a.views ?? 0,
    watchTimeHours: Math.round((a.watchTimeMinutes ?? 0) / 60),
    impressionsCtr: Math.round((a.impressionsCtr ?? 0) * 10000) / 100, // to percent
    subscribersGained: a.subscribersGained ?? 0,
  }));

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <div className="flex items-center gap-4">
          <Skeleton className="w-16 h-16 rounded-full" />
          <div>
            <Skeleton className="h-6 w-48 mb-2" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <MetricCard key={i} title="" value="" loading />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!channel) {
    return <div className="p-6 text-muted-foreground">Channel not found.</div>;
  }

  const currentSeries = SERIES_MAP[activeTab] ?? SERIES_MAP.views;

  return (
    <div className="p-6 space-y-6">
      {/* Channel header */}
      <div className="flex items-center gap-4">
        {channel.thumbnailUrl && (
          <img
            src={channel.thumbnailUrl}
            alt={channel.name}
            className="w-16 h-16 rounded-full object-cover border-2"
            style={{ borderColor: color }}
          />
        )}
        <div>
          <h2 className="text-2xl font-bold">{channel.name}</h2>
          <p className="text-muted-foreground text-sm">
            {formatViews(channel.subscriberCount)} subscribers ·{" "}
            {formatViews(channel.totalViews)} total views ·{" "}
            {channel.videoCount.toLocaleString()} videos
          </p>
        </div>
      </div>

      {/* 28-day summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard title="Views (28d)" value={formatViews(totalViews28)} />
        <MetricCard title="Watch Hours (28d)" value={formatViews(totalWatchHours28)} />
        <MetricCard
          title="Avg CTR (28d)"
          value={analytics28.length ? `${avgCtr.toFixed(2)}%` : "—"}
        />
        <MetricCard
          title="Subs Gained (28d)"
          value={subsGained > 0 ? `+${formatViews(subsGained)}` : "0"}
        />
      </div>

      {/* Analytics chart */}
      {analytics.length > 0 && (
        <div className="border rounded-lg p-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">90-Day Trend</h3>
              <TabsList>
                <TabsTrigger value="views">Views</TabsTrigger>
                <TabsTrigger value="watch_time">Watch Hours</TabsTrigger>
                <TabsTrigger value="ctr">CTR %</TabsTrigger>
                <TabsTrigger value="subs">Subscribers</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value={activeTab} className="mt-0">
              <TimeSeriesChart
                data={chartData}
                series={currentSeries.map((s) => ({ ...s, color }))}
                formatValue={
                  activeTab === "ctr"
                    ? (v) => `${v.toFixed(1)}%`
                    : undefined
                }
              />
            </TabsContent>
          </Tabs>
        </div>
      )}

      {/* Video table */}
      {videos.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold">All Videos</h3>
            <div className="flex gap-2 text-xs text-muted-foreground">
              {(["event", "evergreen", "slow_burn", "underperformer"] as const).map((c) => (
                <ClassificationBadge key={c} classification={c} />
              ))}
            </div>
          </div>
          <VideoTable videos={videos} />
        </section>
      )}

      {/* Event vs Evergreen scatter */}
      {videos.length > 0 && (
        <section>
          <h3 className="text-lg font-semibold mb-1">Event vs. Evergreen</h3>
          <p className="text-sm text-muted-foreground mb-3">
            Shows whether your videos spike quickly (event) or build steady long-tail views (evergreen)
          </p>
          <div className="border rounded-lg p-4">
            <EvergreenScatterPlot videos={videos} channelColor={color} />
          </div>
        </section>
      )}

      {analytics.length === 0 && videos.length === 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
          No analytics data yet. Sign in with Google and run the daily snapshot cron at{" "}
          <code className="bg-amber-100 px-1 rounded">
            POST /api/cron/daily-snapshot
          </code>{" "}
          with header{" "}
          <code className="bg-amber-100 px-1 rounded">x-cron-secret: [your secret]</code>.
        </div>
      )}
    </div>
  );
}
