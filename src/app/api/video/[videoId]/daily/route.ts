import { NextResponse } from "next/server";
import { getVideoDailyAnalytics } from "@/lib/db/queries/videos";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ videoId: string }> }
) {
  const { videoId } = await params;

  try {
    const rows = await getVideoDailyAnalytics(videoId);
    return NextResponse.json({ daily: rows });
  } catch (error) {
    console.error("Failed to fetch video daily analytics:", error);
    return NextResponse.json({ error: "Failed to fetch daily analytics" }, { status: 500 });
  }
}
