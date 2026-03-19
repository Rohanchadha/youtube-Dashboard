"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

interface DailyEntry {
  date: string;
  views: number | null;
}

interface Props {
  data: DailyEntry[];
  publishedAt: string;
  color?: string;
  height?: number;
}

export function ViewCurveChart({
  data,
  publishedAt,
  color = "#3B82F6",
  height = 220,
}: Props) {
  const publishDate = new Date(publishedAt);

  // Add day offset from publish date
  const chartData = data.map((entry) => {
    const d = new Date(entry.date);
    const dayNum = Math.floor(
      (d.getTime() - publishDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    return { day: dayNum, views: entry.views ?? 0, date: entry.date };
  });

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        <defs>
          <linearGradient id="viewGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis
          dataKey="day"
          tick={{ fontSize: 11 }}
          label={{ value: "Day", position: "insideBottomRight", offset: -5, fontSize: 11 }}
        />
        <YAxis tick={{ fontSize: 11 }} width={50} />
        <Tooltip
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          formatter={(value: any) => [Number(value).toLocaleString(), "Views"]}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          labelFormatter={(label: any) => `Day ${label}`}
        />
        {/* Mark the 3-day event window */}
        <ReferenceLine x={3} stroke="#F59E0B" strokeDasharray="4 4" label={{ value: "Day 3", fontSize: 10, fill: "#F59E0B" }} />
        {/* Mark the 28-day mark */}
        <ReferenceLine x={28} stroke="#10B981" strokeDasharray="4 4" label={{ value: "Day 28", fontSize: 10, fill: "#10B981" }} />
        <Area
          type="monotone"
          dataKey="views"
          stroke={color}
          strokeWidth={2}
          fill="url(#viewGradient)"
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
