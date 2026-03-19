"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const TRAFFIC_SOURCE_LABELS: Record<string, string> = {
  YT_SEARCH: "YouTube Search",
  SUGGESTED_VIDEO: "Suggested Videos",
  BROWSE_FEATURES: "Browse / Home",
  EXT_URL: "External",
  NOTIFICATION: "Notifications",
  PLAYLIST: "Playlists",
  CHANNEL: "Channel Page",
  NO_LINK_EMBEDDED: "Embedded",
  NO_LINK_OTHER: "Direct / Other",
  SHORTS: "Shorts Feed",
};

const COLORS = [
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#84CC16",
];

interface TrafficSource {
  type: string;
  views: number;
  watchTimeMinutes: number;
}

interface Props {
  sources: TrafficSource[];
  height?: number;
}

export function TrafficSourcePie({ sources, height = 260 }: Props) {
  const data = sources.map((s) => ({
    name: TRAFFIC_SOURCE_LABELS[s.type] ?? s.type,
    value: s.views,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={90}
          paddingAngle={2}
          dataKey="value"
        >
          {data.map((_, index) => (
            <Cell key={index} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip // eslint-disable-next-line @typescript-eslint/no-explicit-any
          formatter={(value: any) => [Number(value).toLocaleString(), "Views"]} />
        <Legend
          iconType="circle"
          iconSize={8}
          formatter={(value) => (
            <span style={{ fontSize: 12 }}>{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
