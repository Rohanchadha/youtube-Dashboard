import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { CHANNELS } from "@/lib/config/channels";
import { fetchChannels } from "@/lib/youtube/data-api";
import { upsertChannel, getAllChannels } from "@/lib/db/queries/channels";

// Fetch and cache channel summaries for 1 hour
const getCachedChannels = unstable_cache(
  async () => {
    // Fetch live stats from YouTube Data API
    const ytChannels = await fetchChannels(CHANNELS.map((c) => c.id));

    // Upsert into DB and build response
    const result = [];
    for (const ytCh of ytChannels) {
      await upsertChannel({
        id: ytCh.id,
        name: ytCh.snippet.title,
        handle: ytCh.snippet.customUrl,
        thumbnailUrl: ytCh.snippet.thumbnails.high?.url ?? ytCh.snippet.thumbnails.default?.url,
        uploadsPlaylistId: ytCh.contentDetails.relatedPlaylists.uploads,
        subscriberCount: parseInt(ytCh.statistics.subscriberCount ?? "0"),
        totalViews: parseInt(ytCh.statistics.viewCount ?? "0"),
        videoCount: parseInt(ytCh.statistics.videoCount ?? "0"),
      });

      const config = CHANNELS.find((c) => c.id === ytCh.id);
      result.push({
        id: ytCh.id,
        name: config?.name ?? ytCh.snippet.title,
        color: config?.color ?? "#6B7280",
        thumbnailUrl:
          ytCh.snippet.thumbnails.high?.url ?? ytCh.snippet.thumbnails.default?.url ?? "",
        subscriberCount: parseInt(ytCh.statistics.subscriberCount ?? "0"),
        totalViews: parseInt(ytCh.statistics.viewCount ?? "0"),
        videoCount: parseInt(ytCh.statistics.videoCount ?? "0"),
        uploadsPlaylistId: ytCh.contentDetails.relatedPlaylists.uploads,
      });
    }

    return result;
  },
  ["channels-list"],
  { revalidate: 3600 }
);

export async function GET() {
  try {
    const channels = await getCachedChannels();
    return NextResponse.json({ channels });
  } catch (error) {
    console.error("Failed to fetch channels:", error);
    return NextResponse.json({ error: "Failed to fetch channels" }, { status: 500 });
  }
}
