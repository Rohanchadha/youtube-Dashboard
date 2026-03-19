"use client";

import { useEffect, useState } from "react";
import { CHANNELS } from "@/lib/config/channels";
import { MetricCard } from "@/components/cards/MetricCard";
import { TimeSeriesChart } from "@/components/charts/TimeSeriesChart";
import { Skeleton } from "@/components/ui/skeleton";
import { formatViews } from "@/lib/metrics/derived";

interface ChannelAnalytics {
  channelId: string;
  date: string;
  views: number | null;
  watchTimeMinutes: number | null;
  impressionsCtr: number | null;
  subscribersGained: number | null;
}

interface ChannelStats {
  id: string;
  name: string;
  color: string;
  analytics: ChannelAnalytics[];
  views28: number;
  watchHours28: number;
  avgCtr28: number | null;
  subs28: number;
}

export default function ComparePage() {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    CHANNELS.slice(0, Math.min(3, CHANNELS.length)).map((c) => c.id)
  );
  const [channelStats, setChannelStats] = useState<ChannelStats[]>([]);
  const [loading, setLoading] = useState(false);
  const [metric, setMetric] = useState<"views" | "watchHours" | "ctr" | "subs">("views");

  useEffect(() => {
    if (selectedIds.length === 0) return;
    setLoading(true);

    Promise.all(
      selectedIds.map(async (id) => {
        const config = CHANNELS.find((c) => c.id === id)!;
        const res = await fetch(`/api/channel/${id}/analytics?days=90`).then((r) => r.json());
        const analytics: ChannelAnalytics[] = (res.analytics ?? []).map((a: ChannelAnalytics) => ({
          ...a,
          channelId: id,
        }));

        const since28 = new Date();
        since28.setDate(since28.getDate() - 28);
        const sinceDate = since28.toISOString().split("T")[0];
        const recent = analytics.filter((a) => a.date >= sinceDate);

        const views28 = recent.reduce((s, a) => s + (a.views ?? 0), 0);
        const watchHours28 = Math.round(
          recent.reduce((s, a) => s + (a.watchTimeMinutes ?? 0), 0) / 60
        );
        const ctrs = recent.filter((a) => a.impressionsCtr != null);
        const avgCtr28 =
          ctrs.length > 0
            ? ctrs.reduce((s, a) => s + (a.impressionsCtr ?? 0), 0) / ctrs.length
            : null;
        const subs28 = recent.reduce((s, a) => s + (a.subscribersGained ?? 0), 0);

        return {
          id,
          name: config.name,
          color: config.color,
          analytics,
          views28,
          watchHours28,
          avgCtr28,
          subs28,
        };
      })
    )
      .then(setChannelStats)
      .finally(() => setLoading(false));
  }, [selectedIds.join(",")]);

  // Build unified date-keyed chart data
  const allDates = Array.from(
    new Set(channelStats.flatMap((c) => c.analytics.map((a) => a.date)))
  ).sort();

  const chartData = allDates.map((date) => {
    const row: { date: string; [key: string]: string | number } = { date };
    for (const ch of channelStats) {
      const entry = ch.analytics.find((a) => a.date === date);
      if (metric === "views") row[ch.id] = entry?.views ?? 0;
      else if (metric === "watchHours")
        row[ch.id] = Math.round((entry?.watchTimeMinutes ?? 0) / 60);
      else if (metric === "ctr")
        row[ch.id] = Math.round((entry?.impressionsCtr ?? 0) * 10000) / 100;
      else if (metric === "subs") row[ch.id] = entry?.subscribersGained ?? 0;
    }
    return row;
  });

  const series = channelStats.map((c) => ({
    key: c.id,
    label: c.name,
    color: c.color,
  }));

  function toggleChannel(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 5
        ? [...prev, id]
        : prev
    );
  }

  const metricLabel = {
    views: "Views",
    watchHours: "Watch Hours",
    ctr: "CTR %",
    subs: "Subscribers Gained",
  }[metric];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Compare Channels</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Side-by-side comparison across channels
        </p>
      </div>

      {/* Channel selector */}
      <div>
        <p className="text-sm font-medium mb-2">Select channels (up to 5):</p>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((ch) => {
            const selected = selectedIds.includes(ch.id);
            return (
              <button
                key={ch.id}
                onClick={() => toggleChannel(ch.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-all ${
                  selected
                    ? "border-transparent text-white font-medium"
                    : "border-gray-200 text-gray-600 hover:border-gray-400"
                }`}
                style={selected ? { backgroundColor: ch.color } : {}}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: ch.color }}
                />
                {ch.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* 28d comparison cards */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <MetricCard key={i} title="" value="" loading />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {channelStats.map((ch) => (
            <div
              key={ch.id}
              className="border rounded-lg p-3 space-y-2"
              style={{ borderColor: ch.color + "40" }}
            >
              <p className="font-semibold text-sm" style={{ color: ch.color }}>
                {ch.name}
              </p>
              <div className="text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Views (28d)</span>
                  <span className="font-medium">{formatViews(ch.views28)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Watch Hours</span>
                  <span className="font-medium">{formatViews(ch.watchHours28)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Avg CTR</span>
                  <span className="font-medium">
                    {ch.avgCtr28 !== null ? `${(ch.avgCtr28 * 100).toFixed(1)}%` : "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subs Gained</span>
                  <span className="font-medium">+{formatViews(ch.subs28)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Time series comparison */}
      {!loading && chartData.length > 0 && (
        <div className="border rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">90-Day Trend: {metricLabel}</h3>
            <div className="flex gap-2">
              {(["views", "watchHours", "ctr", "subs"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMetric(m)}
                  className={`text-xs px-3 py-1 rounded-full border transition-all ${
                    metric === m
                      ? "bg-foreground text-background border-foreground"
                      : "border-gray-200 text-gray-600 hover:border-gray-400"
                  }`}
                >
                  {
                    { views: "Views", watchHours: "Watch Hours", ctr: "CTR", subs: "Subs" }[
                      m
                    ]
                  }
                </button>
              ))}
            </div>
          </div>
          <TimeSeriesChart
            data={chartData}
            series={series}
            formatValue={metric === "ctr" ? (v) => `${v.toFixed(1)}%` : undefined}
          />
        </div>
      )}

      {!loading && channelStats.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Select at least one channel to compare.
        </p>
      )}
    </div>
  );
}
