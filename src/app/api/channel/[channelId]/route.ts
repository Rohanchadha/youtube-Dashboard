import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { fetchChannels } from "@/lib/youtube/data-api";
import { getChannelById } from "@/lib/db/queries/channels";
import { getChannelById as getChannelConfig } from "@/lib/config/channels";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ channelId: string }> }
) {
  const { channelId } = await params;

  try {
    const getChannel = unstable_cache(
      async () => {
        const [ytCh] = await fetchChannels([channelId]);
        if (!ytCh) return null;
        const config = getChannelConfig(channelId);
        return {
          id: ytCh.id,
          name: config?.name ?? ytCh.snippet.title,
          color: config?.color ?? "#6B7280",
          handle: ytCh.snippet.customUrl,
          thumbnailUrl:
            ytCh.snippet.thumbnails.high?.url ?? ytCh.snippet.thumbnails.default?.url ?? "",
          bannerUrl: ytCh.brandingSettings?.image?.bannerExternalUrl ?? null,
          subscriberCount: parseInt(ytCh.statistics.subscriberCount ?? "0"),
          totalViews: parseInt(ytCh.statistics.viewCount ?? "0"),
          videoCount: parseInt(ytCh.statistics.videoCount ?? "0"),
          publishedAt: ytCh.snippet.publishedAt,
        };
      },
      [`channel-${channelId}`],
      { revalidate: 3600 }
    );

    const channel = await getChannel();
    if (!channel) return NextResponse.json({ error: "Channel not found" }, { status: 404 });
    return NextResponse.json({ channel });
  } catch (error) {
    console.error("Failed to fetch channel:", error);
    return NextResponse.json({ error: "Failed to fetch channel" }, { status: 500 });
  }
}
