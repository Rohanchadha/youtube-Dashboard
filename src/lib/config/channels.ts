export interface ChannelConfig {
  id: string;
  name: string;
  color: string;
  // Optional: for Brand Accounts managed by a content owner
  contentOwnerId?: string;
}

// TODO: Replace these with your actual YouTube channel IDs
// Channel IDs start with "UC" and can be found in your YouTube Studio URL
// or at youtube.com/channel/<ID>
export const CHANNELS: ChannelConfig[] = [
  { id: "UClboOmA_s2I6-5UgZN7wBYQ", name: "Channel 1", color: "#3B82F6" },
  // { id: "REPLACE_WITH_CHANNEL_ID_2", name: "Channel 2", color: "#10B981" },
  // { id: "REPLACE_WITH_CHANNEL_ID_3", name: "Channel 3", color: "#F59E0B" },
  // { id: "REPLACE_WITH_CHANNEL_ID_4", name: "Channel 4", color: "#EF4444" },
  // { id: "REPLACE_WITH_CHANNEL_ID_5", name: "Channel 5", color: "#8B5CF6" },
];

export const CHANNEL_IDS = CHANNELS.map((c) => c.id);

export function getChannelById(id: string): ChannelConfig | undefined {
  return CHANNELS.find((c) => c.id === id);
}

export function getChannelColor(id: string): string {
  return getChannelById(id)?.color ?? "#6B7280";
}
