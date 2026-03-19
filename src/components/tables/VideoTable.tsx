"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ClassificationBadge } from "@/components/badges/ClassificationBadge";
import { formatViews, formatDuration, velocityLabel } from "@/lib/metrics/derived";
import type { VideoWithMetrics } from "@/types/metrics";
import { THRESHOLDS } from "@/lib/metrics/thresholds";

type SortKey = keyof Pick<
  VideoWithMetrics,
  "totalViews" | "viewsLast7Days" | "viewsLast28Days" | "viewsLast48Hours" | "publishedAt"
>;

interface Props {
  videos: VideoWithMetrics[];
}

export function VideoTable({ videos }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("viewsLast28Days");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  const sorted = [...videos].sort((a, b) => {
    const aVal = a[sortKey];
    const bVal = b[sortKey];
    if (typeof aVal === "number" && typeof bVal === "number") {
      return sortDir === "desc" ? bVal - aVal : aVal - bVal;
    }
    if (typeof aVal === "string" && typeof bVal === "string") {
      return sortDir === "desc" ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
    }
    return 0;
  });

  const SortIndicator = ({ col }: { col: SortKey }) =>
    sortKey === col ? (
      <span className="ml-1">{sortDir === "desc" ? "↓" : "↑"}</span>
    ) : null;

  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[300px]">Video</TableHead>
            <TableHead className="text-right cursor-pointer" onClick={() => handleSort("totalViews")}>
              Total Views <SortIndicator col="totalViews" />
            </TableHead>
            <TableHead className="text-right cursor-pointer" onClick={() => handleSort("viewsLast48Hours")}>
              48h Views <SortIndicator col="viewsLast48Hours" />
            </TableHead>
            <TableHead className="text-right cursor-pointer" onClick={() => handleSort("viewsLast7Days")}>
              7d Views <SortIndicator col="viewsLast7Days" />
            </TableHead>
            <TableHead className="text-right cursor-pointer" onClick={() => handleSort("viewsLast28Days")}>
              28d Views <SortIndicator col="viewsLast28Days" />
            </TableHead>
            <TableHead className="text-right">Avg View%</TableHead>
            <TableHead className="text-right">Avg Duration</TableHead>
            <TableHead className="text-right">Velocity</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right cursor-pointer" onClick={() => handleSort("publishedAt")}>
              Published <SortIndicator col="publishedAt" />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((video) => {
            const velocity = video.derived.viewVelocity;
            const velocityColor =
              velocity >= THRESHOLDS.velocity.trendingUp
                ? "text-green-600"
                : velocity < THRESHOLDS.velocity.dying
                ? "text-red-500"
                : "text-gray-500";

            return (
              <TableRow key={video.id}>
                <TableCell>
                  <Link
                    href={`/video/${video.id}`}
                    className="flex items-center gap-2 hover:underline"
                  >
                    {video.thumbnailUrl && (
                      <img
                        src={video.thumbnailUrl}
                        alt=""
                        className="w-16 h-9 object-cover rounded flex-shrink-0"
                      />
                    )}
                    <span className="text-sm font-medium line-clamp-2 leading-snug">
                      {video.title}
                    </span>
                  </Link>
                </TableCell>
                <TableCell className="text-right text-sm">
                  {formatViews(video.totalViews)}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {formatViews(video.viewsLast48Hours)}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {formatViews(video.viewsLast7Days)}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {formatViews(video.viewsLast28Days)}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {video.avgViewPercentage != null
                    ? `${video.avgViewPercentage.toFixed(1)}%`
                    : "—"}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {video.avgViewDurationSeconds != null
                    ? formatDuration(Math.round(video.avgViewDurationSeconds))
                    : "—"}
                </TableCell>
                <TableCell className={`text-right text-sm font-medium ${velocityColor}`}>
                  {velocityLabel(velocity)}
                </TableCell>
                <TableCell>
                  <ClassificationBadge classification={video.derived.classification} />
                </TableCell>
                <TableCell className="text-right text-sm text-muted-foreground">
                  {new Date(video.publishedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
