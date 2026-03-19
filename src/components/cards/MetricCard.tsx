"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: number; // positive = good, negative = bad
  loading?: boolean;
  icon?: React.ReactNode;
}

export function MetricCard({ title, value, subtitle, trend, loading, icon }: Props) {
  if (loading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-24" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-32 mb-1" />
          <Skeleton className="h-3 w-20" />
        </CardContent>
      </Card>
    );
  }

  const trendColor =
    trend === undefined
      ? ""
      : trend > 0
      ? "text-green-600"
      : trend < 0
      ? "text-red-500"
      : "text-gray-500";

  const trendArrow = trend === undefined ? "" : trend > 0 ? "↑" : trend < 0 ? "↓" : "→";

  return (
    <Card>
      <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        {icon && <span className="text-muted-foreground">{icon}</span>}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {(subtitle || trend !== undefined) && (
          <p className="text-xs text-muted-foreground mt-1">
            {trend !== undefined && (
              <span className={trendColor}>
                {trendArrow} {Math.abs(trend).toFixed(0)}%{" "}
              </span>
            )}
            {subtitle}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
