import { NextResponse } from "next/server";
import { fetchVideoTrafficSources } from "@/lib/youtube/analytics-api";
import { getVideoById } from "@/lib/db/queries/videos";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ videoId: string }> }
) {
  const { videoId } = await params;

  try {
    const video = await getVideoById(videoId);
    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });

    const endDate = new Date().toISOString().split("T")[0];
    const startDate = new Date(video.publishedAt ?? new Date()).toISOString().split("T")[0];

    const sources = await fetchVideoTrafficSources(
      video.channelId,
      videoId,
      startDate,
      endDate
    );

    return NextResponse.json({ sources });
  } catch (error) {
    console.error("Failed to fetch traffic sources:", error);
    return NextResponse.json({ error: "Failed to fetch traffic sources" }, { status: 500 });
  }
}
