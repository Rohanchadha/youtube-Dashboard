import { NextResponse } from "next/server";
import { getChannelAnalyticsSince } from "@/lib/db/queries/channels";

// Returns 90-day daily channel analytics from the DB (populated by cron job)
export async function GET(
  req: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  const { channelId } = await params;
  const url = new URL(req.url);
  const days = parseInt(url.searchParams.get("days") ?? "90");

  try {
    const since = new Date();
    since.setDate(since.getDate() - days);
    const sinceDate = since.toISOString().split("T")[0];

    const rows = await getChannelAnalyticsSince(channelId, sinceDate);
    return NextResponse.json({ analytics: rows });
  } catch (error) {
    console.error("Failed to fetch channel analytics:", error);
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 });
  }
}
