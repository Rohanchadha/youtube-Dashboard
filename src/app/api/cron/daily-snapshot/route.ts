import { NextResponse } from "next/server";
import { CHANNELS } from "@/lib/config/channels";
import { fetchChannels, fetchAllVideoIds, fetchVideoDetails, parseDuration } from "@/lib/youtube/data-api";
import { fetchChannelDailyMetrics, fetchVideoDailyMetrics } from "@/lib/youtube/analytics-api";
import { upsertChannel, upsertChannelDailyAnalytics } from "@/lib/db/queries/channels";
import { upsertVideo, upsertVideoSnapshot, upsertVideoDailyAnalytics, getVideosByChannel } from "@/lib/db/queries/videos";

// Protect this endpoint with a secret
function verifySecret(req: Request): boolean {
  const secret = req.headers.get("x-cron-secret");
  return secret === process.env.CRON_SECRET;
}

export async function POST(req: Request) {
  if (!verifySecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results: Record<string, unknown> = {};
  const today = new Date().toISOString().split("T")[0];

  try {
    // Step 1: Fetch and upsert channel metadata
    const ytChannels = await fetchChannels(CHANNELS.map((c) => c.id));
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
    }
    results.channelsUpdated = ytChannels.length;

    // Step 2: For each channel, fetch and snapshot all videos
    for (const channel of CHANNELS) {
      const ytCh = ytChannels.find((c) => c.id === channel.id);
      if (!ytCh) continue;

      const videoIds = await fetchAllVideoIds(ytCh.contentDetails.relatedPlaylists.uploads);
      const videoDetails = await fetchVideoDetails(videoIds);

      for (const yt of videoDetails) {
        if (yt.status.privacyStatus !== "public") continue;

        await upsertVideo({
          id: yt.id,
          channelId: channel.id,
          title: yt.snippet.title,
          publishedAt: new Date(yt.snippet.publishedAt),
          durationSeconds: parseDuration(yt.contentDetails.duration),
          tags: yt.snippet.tags ?? [],
          thumbnailUrl:
            yt.snippet.thumbnails.maxres?.url ??
            yt.snippet.thumbnails.high?.url ??
            yt.snippet.thumbnails.default?.url,
        });

        await upsertVideoSnapshot({
          videoId: yt.id,
          snapshotDate: today,
          views: parseInt(yt.statistics.viewCount ?? "0"),
          likes: parseInt(yt.statistics.likeCount ?? "0"),
          comments: parseInt(yt.statistics.commentCount ?? "0"),
        });
      }

      results[`${channel.id}_videos`] = videoDetails.length;
    }

    // Step 3: Fetch channel-level daily analytics for last 90 days
    const endDate = today;
    const start90Date = new Date();
    start90Date.setDate(start90Date.getDate() - 90);
    const startDate = start90Date.toISOString().split("T")[0];

    for (const channel of CHANNELS) {
      try {
        const metrics = await fetchChannelDailyMetrics(channel.id, startDate, endDate);
        for (const m of metrics) {
          await upsertChannelDailyAnalytics({
            channelId: channel.id,
            date: m.date,
            views: m.views,
            watchTimeMinutes: m.watchTimeMinutes,
            avgViewDurationSeconds: m.avgViewDurationSeconds,
            avgViewPercentage: m.avgViewPercentage,
            impressions: m.impressions,
            impressionsCtr: m.ctr,
            subscribersGained: m.subscribersGained,
            subscribersLost: m.subscribersLost,
          });
        }
        results[`${channel.id}_analytics_days`] = metrics.length;
      } catch (err) {
        console.error(`Analytics fetch failed for ${channel.id}:`, err);
        results[`${channel.id}_analytics_error`] = String(err);
      }
    }

    // Step 4: Fetch per-video daily analytics (only for videos published in last 180 days)
    const videoAnalyticsStart = new Date();
    videoAnalyticsStart.setDate(videoAnalyticsStart.getDate() - 180);

    for (const channel of CHANNELS) {
      const videos = await getVideosByChannel(channel.id);
      const recentVideos = videos.filter(
        (v) =>
          v.publishedAt &&
          v.publishedAt >= videoAnalyticsStart
      );

      for (const video of recentVideos) {
        try {
          const videoStart = video.publishedAt
            ? new Date(Math.max(video.publishedAt.getTime(), videoAnalyticsStart.getTime()))
                .toISOString()
                .split("T")[0]
            : startDate;

          const dailyMetrics = await fetchVideoDailyMetrics(
            channel.id,
            video.id,
            videoStart,
            endDate
          );

          for (const m of dailyMetrics) {
            await upsertVideoDailyAnalytics({
              videoId: video.id,
              channelId: channel.id,
              date: m.date,
              views: m.views,
              watchTimeMinutes: m.watchTimeMinutes,
              avgViewDurationSeconds: m.avgViewDurationSeconds,
              avgViewPercentage: m.avgViewPercentage,
            });
          }
        } catch (err) {
          // Don't fail the whole job for one video
          console.warn(`Video analytics failed for ${video.id}:`, err);
        }
      }
    }

    return NextResponse.json({ success: true, date: today, results });
  } catch (error) {
    console.error("Daily snapshot cron failed:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
