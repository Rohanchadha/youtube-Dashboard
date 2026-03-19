"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Sparklines, SparklinesLine } from "react-sparklines";
import { formatViews } from "@/lib/metrics/derived";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  id: string;
  name: string;
  color: string;
  thumbnailUrl: string;
  subscriberCount: number;
  totalViews: number;
  viewsLast28Days?: number;
  velocityIndex?: number;
  sparklineData?: Array<{ date: string; views: number }>;
  loading?: boolean;
}

export function ChannelCard({
  id,
  name,
  color,
  thumbnailUrl,
  subscriberCount,
  totalViews,
  viewsLast28Days,
  velocityIndex,
  sparklineData,
  loading,
}: Props) {
  if (loading) {
    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-3">
            <Skeleton className="w-10 h-10 rounded-full" />
            <Skeleton className="h-5 w-32" />
          </div>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-4 w-24 mb-2" />
          <Skeleton className="h-4 w-20 mb-3" />
          <Skeleton className="h-8 w-full" />
        </CardContent>
      </Card>
    );
  }

  const velocityText =
    velocityIndex === undefined
      ? null
      : velocityIndex >= 1.5
      ? "↑ Growing"
      : velocityIndex >= 0.8
      ? "→ Stable"
      : "↓ Declining";

  const velocityColor =
    velocityIndex === undefined
      ? ""
      : velocityIndex >= 1.5
      ? "text-green-600"
      : velocityIndex >= 0.8
      ? "text-gray-500"
      : "text-red-500";

  return (
    <Link href={`/channel/${id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-3">
            {thumbnailUrl ? (
              <img
                src={thumbnailUrl}
                alt={name}
                className="w-10 h-10 rounded-full object-cover flex-shrink-0"
              />
            ) : (
              <div
                className="w-10 h-10 rounded-full flex-shrink-0"
                style={{ backgroundColor: color }}
              />
            )}
            <span className="font-semibold text-sm leading-tight">{name}</span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1 mb-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subscribers</span>
              <span className="font-medium">{formatViews(subscriberCount)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Total views</span>
              <span className="font-medium">{formatViews(totalViews)}</span>
            </div>
            {viewsLast28Days !== undefined && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Last 28 days</span>
                <span className="font-medium">{formatViews(viewsLast28Days)}</span>
              </div>
            )}
            {velocityText && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Trend</span>
                <span className={`font-medium ${velocityColor}`}>{velocityText}</span>
              </div>
            )}
          </div>
          {sparklineData && sparklineData.length > 0 && (
            <div className="h-8">
              <Sparklines data={sparklineData.map((d) => d.views)} margin={2}>
                <SparklinesLine color={color} style={{ fill: "none", strokeWidth: 1.5 }} />
              </Sparklines>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
