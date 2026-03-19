// Configurable thresholds for video classification and scoring
// Adjust these based on your channel's typical performance patterns

export const THRESHOLDS = {
  // Event score: % of lifetime views accumulated in first 3 days
  event: {
    isEvent: 60, // score > 60 = event video
  },

  // Evergreen score: % of views in weeks 4-8 (requires video to be >= MIN_AGE_DAYS old)
  evergreen: {
    isEvergreen: 15, // score > 15 = evergreen
    isSlowBurn: 5, // score 5-15 = slow burn
    minAgeDays: 45, // minimum age to calculate evergreen score
  },

  // View velocity: last 7 days views / prior 7 days views
  velocity: {
    trendingUp: 1.5,
    stable: [0.8, 1.5], // between these values = stable
    dying: 0.3, // below this = dying/underperformer
  },

  // Underperformer: dying velocity AND older than this many days
  underperformer: {
    minAgeDays: 14,
  },

  // CTR efficiency: video CTR / channel average CTR
  ctrEfficiency: {
    overperforming: 1.0,
    underperforming: 0.7,
  },
} as const;
