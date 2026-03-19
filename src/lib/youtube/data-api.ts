import { google } from "googleapis";
import { YTChannel, YTVideo, YTPlaylistItem } from "@/types/youtube";

const youtube = google.youtube("v3");

function getApiKey(): string {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY environment variable is not set");
  return key;
}

// Fetch channel metadata + statistics for multiple channel IDs at once
export async function fetchChannels(channelIds: string[]): Promise<YTChannel[]> {
  const res = await youtube.channels.list({
    key: getApiKey(),
    part: ["snippet", "statistics", "contentDetails", "brandingSettings"],
    id: channelIds,
    maxResults: 50,
  });

  return (res.data.items ?? []) as unknown as YTChannel[];
}

// Fetch all video IDs from a channel's uploads playlist (paginated)
export async function fetchAllVideoIds(uploadsPlaylistId: string): Promise<string[]> {
  const key = getApiKey();
  const videoIds: string[] = [];
  let pageToken: string | undefined;

  do {
    const res = await youtube.playlistItems.list({
      key,
      part: ["contentDetails"],
      playlistId: uploadsPlaylistId,
      maxResults: 50,
      pageToken,
    });

    const items = (res.data.items ?? []) as unknown as YTPlaylistItem[];
    for (const item of items) {
      if (item.contentDetails?.videoId) {
        videoIds.push(item.contentDetails.videoId);
      }
    }

    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);

  return videoIds;
}

// Batch-fetch video details (max 50 IDs per call)
export async function fetchVideoDetails(videoIds: string[]): Promise<YTVideo[]> {
  const key = getApiKey();
  const results: YTVideo[] = [];

  // Process in chunks of 50 (API limit)
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const res = await youtube.videos.list({
      key,
      part: ["snippet", "statistics", "contentDetails", "status"],
      id: chunk,
      maxResults: 50,
    });
    results.push(...((res.data.items ?? []) as unknown as YTVideo[]));
  }

  return results;
}

// Parse ISO 8601 duration (e.g. PT4M13S) to seconds
export function parseDuration(iso: string): number {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const h = parseInt(match[1] ?? "0");
  const m = parseInt(match[2] ?? "0");
  const s = parseInt(match[3] ?? "0");
  return h * 3600 + m * 60 + s;
}
