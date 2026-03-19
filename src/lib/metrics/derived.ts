import { VideoClassification, DerivedMetrics } from "@/types/metrics";
import { THRESHOLDS } from "./thresholds";

export interface DailyViewEntry {
  date: string; // YYYY-MM-DD
  views: number;
}

// Days since a publish date
function daysSince(publishedAt: Date): number {
  return Math.floor((Date.now() - publishedAt.getTime()) / (1000 * 60 * 60 * 24));
}

// Sum views for a range of days after publish (0-indexed)
function sumViewsInDayRange(
  dailyViews: DailyViewEntry[],
  publishedAt: Date,
  fromDay: number,
  toDay: number
): number {
  return dailyViews.reduce((sum, entry) => {
    const entryDate = new Date(entry.date);
    const dayOffset = Math.floor(
      (entryDate.getTime() - publishedAt.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (dayOffset >= fromDay && dayOffset <= toDay) {
      return sum + entry.views;
    }
    return sum;
  }, 0);
}

// Sum views for absolute date ranges (last N days, prior N days)
function sumViewsInDateRange(
  dailyViews: DailyViewEntry[],
  startDate: Date,
  endDate: Date
): number {
  return dailyViews.reduce((sum, entry) => {
    const d = new Date(entry.date);
    if (d >= startDate && d <= endDate) return sum + entry.views;
    return sum;
  }, 0);
}

/**
 * Event Score (0-100): % of lifetime views accumulated in the first 3 days.
 * High score = video had a big launch spike (event-driven).
 */
export function computeEventScore(
  dailyViews: DailyViewEntry[],
  publishedAt: Date,
  totalViews: number
): number | null {
  if (totalViews === 0) return null;
  const first3DayViews = sumViewsInDayRange(dailyViews, publishedAt, 0, 2);
  return Math.min(100, Math.round((first3DayViews / totalViews) * 100));
}

/**
 * Evergreen Score (0-100): % of views in weeks 4-8 after publish.
 * High score = video has sustained long-tail viewership.
 * Returns null if video is younger than MIN_AGE_DAYS.
 */
export function computeEvergreenScore(
  dailyViews: DailyViewEntry[],
  publishedAt: Date,
  totalViews: number
): number | null {
  const age = daysSince(publishedAt);
  if (age < THRESHOLDS.evergreen.minAgeDays) return null;
  if (totalViews === 0) return null;

  const weeks4to8Views = sumViewsInDayRange(dailyViews, publishedAt, 28, 55);
  return Math.min(100, Math.round((weeks4to8Views / totalViews) * 100));
}

/**
 * View Velocity: last 7 days views / prior 7 days views.
 * > 1.5 = trending up, 0.8-1.5 = stable, < 0.3 = dying
 */
export function computeViewVelocity(dailyViews: DailyViewEntry[]): number {
  const now = new Date();
  const day7Ago = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const day14Ago = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const last7 = sumViewsInDateRange(dailyViews, day7Ago, now);
  const prior7 = sumViewsInDateRange(dailyViews, day14Ago, day7Ago);

  if (prior7 === 0) return last7 > 0 ? 2 : 1; // Can't divide by zero
  return Math.round((last7 / prior7) * 100) / 100;
}

/**
 * CTR Efficiency: video's CTR compared to the channel's average CTR.
 * > 1.0 = overperforming thumbnail/title
 */
export function computeCtrEfficiency(
  videoCtr: number | null,
  channelAvgCtr: number | null
): number | null {
  if (!videoCtr || !channelAvgCtr || channelAvgCtr === 0) return null;
  return Math.round((videoCtr / channelAvgCtr) * 100) / 100;
}

/**
 * Views per day of life: age-normalized view rate.
 * Lets you fairly compare a 3-year-old video with a 3-week-old one.
 */
export function computeViewsPerDayOfLife(totalViews: number, publishedAt: Date): number {
  const age = Math.max(1, daysSince(publishedAt));
  return Math.round((totalViews / age) * 10) / 10;
}

/**
 * Classify a video based on its scores.
 */
export function classifyVideo(
  eventScore: number | null,
  evergreenScore: number | null,
  velocity: number,
  publishedAt: Date
): VideoClassification {
  const age = daysSince(publishedAt);

  if (age < 14) return "too_new";
  if (eventScore !== null && eventScore > THRESHOLDS.event.isEvent) return "event";
  if (evergreenScore !== null && evergreenScore > THRESHOLDS.evergreen.isEvergreen)
    return "evergreen";
  if (evergreenScore !== null && evergreenScore > THRESHOLDS.evergreen.isSlowBurn)
    return "slow_burn";
  if (velocity < THRESHOLDS.velocity.dying && age > THRESHOLDS.underperformer.minAgeDays)
    return "underperformer";
  return "unknown";
}

/**
 * Compute all derived metrics for a video.
 */
export function computeDerivedMetrics(
  dailyViews: DailyViewEntry[],
  publishedAt: Date,
  totalViews: number,
  videoCtr: number | null,
  channelAvgCtr: number | null
): DerivedMetrics {
  const eventScore = computeEventScore(dailyViews, publishedAt, totalViews);
  const evergreenScore = computeEvergreenScore(dailyViews, publishedAt, totalViews);
  const viewVelocity = computeViewVelocity(dailyViews);
  const ctrEfficiency = computeCtrEfficiency(videoCtr, channelAvgCtr);
  const viewsPerDayOfLife = computeViewsPerDayOfLife(totalViews, publishedAt);
  const classification = classifyVideo(eventScore, evergreenScore, viewVelocity, publishedAt);

  return {
    eventScore,
    evergreenScore,
    viewVelocity,
    ctrEfficiency,
    viewsPerDayOfLife,
    classification,
  };
}

/**
 * Format seconds into a human-readable duration string (e.g. "4:13" or "1:04:13")
 */
export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Format a view count with K/M suffixes (e.g. 1,234,567 → "1.2M")
 */
export function formatViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

/**
 * Get a human-readable label for a velocity value
 */
export function velocityLabel(velocity: number): string {
  if (velocity >= THRESHOLDS.velocity.trendingUp) return "↑ Trending";
  if (velocity >= THRESHOLDS.velocity.stable[0]) return "→ Stable";
  if (velocity >= THRESHOLDS.velocity.dying) return "↓ Slowing";
  return "↓↓ Dying";
}
