"use client";

import { Badge } from "@/components/ui/badge";
import type { VideoClassification } from "@/types/metrics";

const CONFIG: Record<
  VideoClassification,
  { label: string; className: string }
> = {
  event: {
    label: "Event",
    className: "bg-orange-100 text-orange-800 border-orange-200",
  },
  evergreen: {
    label: "Evergreen",
    className: "bg-green-100 text-green-800 border-green-200",
  },
  slow_burn: {
    label: "Slow Burn",
    className: "bg-blue-100 text-blue-800 border-blue-200",
  },
  underperformer: {
    label: "Underperformer",
    className: "bg-red-100 text-red-800 border-red-200",
  },
  too_new: {
    label: "Too New",
    className: "bg-gray-100 text-gray-600 border-gray-200",
  },
  unknown: {
    label: "Unknown",
    className: "bg-gray-100 text-gray-500 border-gray-200",
  },
};

interface Props {
  classification: VideoClassification;
  size?: "sm" | "md";
}

export function ClassificationBadge({ classification, size = "sm" }: Props) {
  const config = CONFIG[classification];
  return (
    <Badge
      variant="outline"
      className={`${config.className} ${size === "sm" ? "text-xs px-1.5 py-0" : "text-sm"} font-medium`}
    >
      {config.label}
    </Badge>
  );
}
