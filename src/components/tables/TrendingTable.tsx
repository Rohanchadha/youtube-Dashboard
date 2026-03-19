"use client";

import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatViews, formatDuration, velocityLabel } from "@/lib/metrics/derived";
import { THRESHOLDS } from "@/lib/metrics/thresholds";
import { getChannelColor } from "@/lib/config/channels";

interface TrendingVideo {
  videoId: string;
  channelId: string;
  channelName: string;
  channelColor: string;
  title: string;
  thumbnailUrl: string;
  publishedAt: string;
  viewsLast48h: number;
  viewsLast48hPrior: number;
  velocity: number;
  avgViewDuration: number | null;
}

interface Props {
  videos: TrendingVideo[];
}

export function TrendingTable({ videos }: Props) {
  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[300px]">Video</TableHead>
            <TableHead>Channel</TableHead>
            <TableHead className="text-right">Views (48h)</TableHead>
            <TableHead className="text-right">Velocity</TableHead>
            <TableHead className="text-right">Avg Duration</TableHead>
            <TableHead className="text-right">Published</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {videos.map((video) => {
            const velocityColor =
              video.velocity >= THRESHOLDS.velocity.trendingUp
                ? "text-green-600"
                : video.velocity < THRESHOLDS.velocity.dying
                ? "text-red-500"
                : "text-gray-500";

            return (
              <TableRow key={video.videoId}>
                <TableCell>
                  <Link
                    href={`/video/${video.videoId}`}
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
                <TableCell>
                  <Link href={`/channel/${video.channelId}`}>
                    <span
                      className="text-sm font-medium hover:underline"
                      style={{ color: video.channelColor }}
                    >
                      {video.channelName}
                    </span>
                  </Link>
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {formatViews(video.viewsLast48h)}
                </TableCell>
                <TableCell className={`text-right text-sm font-medium ${velocityColor}`}>
                  {velocityLabel(video.velocity)}
                  <span className="text-muted-foreground font-normal ml-1">
                    ×{video.velocity.toFixed(1)}
                  </span>
                </TableCell>
                <TableCell className="text-right text-sm">
                  {video.avgViewDuration ? formatDuration(Math.round(video.avgViewDuration)) : "—"}
                </TableCell>
                <TableCell className="text-right text-sm text-muted-foreground">
                  {video.publishedAt
                    ? new Date(video.publishedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    : "—"}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
