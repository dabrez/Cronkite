import type { FeedItem, UserProfile } from "./types";

const MAX_SCORE = 10000;

export function rankFeed(
  items: FeedItem[],
  profile: UserProfile,
  mode: "personalized" | "top"
): FeedItem[] {
  if (mode === "top") {
    return [...items].sort((a, b) => b.score - a.score);
  }

  const hasSignal = Object.keys(profile.tagWeights).length > 0;

  return [...items].sort((a, b) => {
    const rA = profile.ratings[a.id] ?? null;
    const rB = profile.ratings[b.id] ?? null;

    // explicitly skipped items sink to bottom
    if (rA === -1 && rB !== -1) return 1;
    if (rB === -1 && rA !== -1) return -1;

    // explicitly 🔥 items float to top
    if (rA === 2 && rB !== 2) return -1;
    if (rB === 2 && rA !== 2) return 1;

    if (!hasSignal) return b.score - a.score;

    // personalization score: weighted sum of matching tags
    const scoreA = personalScore(a, profile);
    const scoreB = personalScore(b, profile);
    if (scoreA !== scoreB) return scoreB - scoreA;

    return b.score - a.score;
  });
}

function personalScore(item: FeedItem, profile: UserProfile): number {
  if (item.tags.length === 0) return 0;
  const total = item.tags.reduce(
    (sum, tag) => sum + (profile.tagWeights[tag] ?? 0),
    0
  );
  return total / item.tags.length;
}

export function normalizeScore(score: number): number {
  return Math.min(score / MAX_SCORE, 1);
}
