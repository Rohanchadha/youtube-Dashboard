import { Suspense } from "react";
import { CHANNELS } from "@/lib/config/channels";
import { fetchChannels } from "@/lib/youtube/data-api";
import { getChannelAnalyticsSince } from "@/lib/db/queries/channels";
import { ChannelCard } from "@/components/cards/ChannelCard";
import { MetricCard } from "@/components/cards/MetricCard";
import { TrendingSection } from "./TrendingSection";
import { NeedsAttentionSection } from "./NeedsAttentionSection";
import { formatViews } from "@/lib/metrics/derived";
import { Skeleton } from "@/components/ui/skeleton";

async function getCommandCenterData() {
  try {
    // Fetch live channel stats
    const ytChannels = await fetchChannels(CHANNELS.map((c) => c.id));

    const since28 = new Date();
    since28.setDate(since28.getDate() - 28);
    const sinceDate = since28.toISOString().split("T")[0];

    const channelData = await Promise.all(
      ytChannels.map(async (ytCh) => {
        const config = CHANNELS.find((c) => c.id === ytCh.id);
        const analytics = await getChannelAnalyticsSince(ytCh.id, sinceDate);
        const filtered = analytics.filter((a) => a.date >= sinceDate);

        const views28 = filtered.reduce((s, a) => s + (a.views ?? 0), 0);
        const watchTime28 = filtered.reduce((s, a) => s + (a.watchTimeMinutes ?? 0), 0);
        const subs28 = filtered.reduce((s, a) => s + (a.subscribersGained ?? 0), 0);

        // Velocity: last 28d vs prior 28d
        const since56Date = new Date(since28.getTime() - 28 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0];
        const allAnalytics = await getChannelAnalyticsSince(ytCh.id, since56Date);
        const prior28 = allAnalytics
          .filter((a) => a.date >= since56Date && a.date < sinceDate)
          .reduce((s, a) => s + (a.views ?? 0), 0);

        const velocityIndex = prior28 > 0 ? Math.round((views28 / prior28) * 100) / 100 : 1;

        return {
          id: ytCh.id,
          name: config?.name ?? ytCh.snippet.title,
          color: config?.color ?? "#6B7280",
          thumbnailUrl:
            ytCh.snippet.thumbnails.high?.url ?? ytCh.snippet.thumbnails.default?.url ?? "",
          subscriberCount: parseInt(ytCh.statistics.subscriberCount ?? "0"),
          totalViews: parseInt(ytCh.statistics.viewCount ?? "0"),
          viewsLast28Days: views28,
          watchTimeMinutesLast28Days: watchTime28,
          subscribersGained28: subs28,
          velocityIndex,
          sparklineData: filtered.map((a) => ({ date: a.date, views: a.views ?? 0 })),
        };
      })
    );

    const totalViews28 = channelData.reduce((s, c) => s + c.viewsLast28Days, 0);
    const totalWatchHours28 = channelData.reduce(
      (s, c) => s + Math.round(c.watchTimeMinutesLast28Days / 60),
      0
    );
    const totalSubsGained28 = channelData.reduce((s, c) => s + c.subscribersGained28, 0);
    const totalSubscribers = channelData.reduce((s, c) => s + c.subscriberCount, 0);

    return { channelData, totalViews28, totalWatchHours28, totalSubsGained28, totalSubscribers };
  } catch {
    return null;
  }
}

function SetupBanner() {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
      <p className="font-semibold text-amber-800 mb-1">Setup required</p>
      <p className="text-amber-700">
        Add your YouTube channel IDs to{" "}
        <code className="bg-amber-100 px-1 rounded">src/lib/config/channels.ts</code>{" "}
        and set your{" "}
        <code className="bg-amber-100 px-1 rounded">YOUTUBE_API_KEY</code> in{" "}
        <code className="bg-amber-100 px-1 rounded">.env.local</code> to get started.
        Then{" "}
        <a href="/api/auth/signin" className="underline text-amber-800 font-medium">
          sign in with Google
        </a>{" "}
        to enable YouTube Analytics.
      </p>
    </div>
  );
}

export default async function CommandCenter() {
  const data = await getCommandCenterData();

  if (!data) {
    return (
      <div className="p-6 space-y-4">
        <h2 className="text-2xl font-bold">Command Center</h2>
        <SetupBanner />
      </div>
    );
  }

  const { channelData, totalViews28, totalWatchHours28, totalSubsGained28, totalSubscribers } = data;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Command Center</h2>
        <p className="text-muted-foreground text-sm mt-1">All channels · Last 28 days</p>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          title="Total Subscribers"
          value={formatViews(totalSubscribers)}
          subtitle="across all channels"
        />
        <MetricCard
          title="Views (28d)"
          value={formatViews(totalViews28)}
          subtitle="across all channels"
        />
        <MetricCard
          title="Watch Hours (28d)"
          value={formatViews(totalWatchHours28)}
          subtitle="hours watched"
        />
        <MetricCard
          title="Subs Gained (28d)"
          value={`+${formatViews(totalSubsGained28)}`}
          subtitle="new subscribers"
        />
      </div>

      {/* Trending Right Now */}
      <section>
        <h3 className="text-lg font-semibold mb-1">Trending Right Now</h3>
        <p className="text-sm text-muted-foreground mb-3">
          Top videos by views in the last 48 hours across all channels
        </p>
        <Suspense
          fallback={
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          }
        >
          <TrendingSection />
        </Suspense>
      </section>

      {/* Channel Health */}
      <section>
        <h3 className="text-lg font-semibold mb-3">Channel Health</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {channelData.map((channel) => (
            <ChannelCard
              key={channel.id}
              id={channel.id}
              name={channel.name}
              color={channel.color}
              thumbnailUrl={channel.thumbnailUrl}
              subscriberCount={channel.subscriberCount}
              totalViews={channel.totalViews}
              viewsLast28Days={channel.viewsLast28Days}
              velocityIndex={channel.velocityIndex}
              sparklineData={channel.sparklineData}
            />
          ))}
        </div>
      </section>

      {/* Needs Attention */}
      <section>
        <h3 className="text-lg font-semibold mb-1">Needs Attention</h3>
        <p className="text-sm text-muted-foreground mb-3">
          Videos with rapidly declining views older than 14 days
        </p>
        <Suspense
          fallback={<Skeleton className="h-48 w-full" />}
        >
          <NeedsAttentionSection />
        </Suspense>
      </section>
    </div>
  );
}
