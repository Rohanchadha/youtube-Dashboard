"use client";

import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import type { VideoWithMetrics } from "@/types/metrics";
import { formatViews } from "@/lib/metrics/derived";
import { THRESHOLDS } from "@/lib/metrics/thresholds";

interface Props {
  videos: VideoWithMetrics[];
  channelColor?: string;
  height?: number;
}

const CLASSIFICATION_COLORS: Record<string, string> = {
  event: "#F59E0B",
  evergreen: "#10B981",
  slow_burn: "#3B82F6",
  underperformer: "#EF4444",
  too_new: "#9CA3AF",
  unknown: "#6B7280",
};

export function EvergreenScatterPlot({ videos, channelColor = "#3B82F6", height = 300 }: Props) {
  // Only include videos with enough data for the scatter
  const data = videos
    .filter((v) => v.derived.eventScore !== null && v.totalViews > 0)
    .map((v) => ({
      x: v.derived.eventScore ?? 0, // % views in first 3 days (event score)
      y: v.totalViews,
      title: v.title,
      classification: v.derived.classification,
      videoId: v.id,
    }));

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: typeof data[0] }> }) => {
    if (active && payload && payload.length > 0) {
      const d = payload[0].payload;
      return (
        <div className="bg-white border rounded shadow-md p-2 text-xs max-w-[200px]">
          <p className="font-medium line-clamp-2">{d.title}</p>
          <p className="text-muted-foreground">Event score: {d.x}%</p>
          <p className="text-muted-foreground">Total views: {formatViews(d.y)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div>
      <p className="text-xs text-muted-foreground mb-2">
        X = % of views in first 3 days (higher = more event-driven)
        &nbsp;·&nbsp; Y = total lifetime views
      </p>
      <ResponsiveContainer width="100%" height={height}>
        <ScatterChart margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            type="number"
            dataKey="x"
            name="Event Score"
            domain={[0, 100]}
            tick={{ fontSize: 11 }}
            label={{ value: "Event Score %", position: "insideBottom", offset: -2, fontSize: 11 }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="Total Views"
            tick={{ fontSize: 11 }}
            tickFormatter={formatViews}
            width={55}
          />
          <Tooltip content={<CustomTooltip />} />
          {/* Event threshold line */}
          <ReferenceLine
            x={THRESHOLDS.event.isEvent}
            stroke="#F59E0B"
            strokeDasharray="4 4"
            label={{ value: "Event →", fontSize: 10, fill: "#F59E0B", position: "top" }}
          />
          <Scatter data={data} fillOpacity={0.7}>
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={CLASSIFICATION_COLORS[entry.classification] ?? channelColor}
              />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap gap-3 mt-2">
        {Object.entries(CLASSIFICATION_COLORS).map(([key, color]) => (
          <div key={key} className="flex items-center gap-1 text-xs text-muted-foreground">
            <span className="w-2 h-2 rounded-full inline-block" style={{ background: color }} />
            <span className="capitalize">{key.replace("_", " ")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
