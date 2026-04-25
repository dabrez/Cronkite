"use client";

import type { UserProfile, RelevanceValue } from "./types";

const STORAGE_KEY = "cronkite_profile";

export function loadProfile(): UserProfile {
  if (typeof window === "undefined") return { ratings: {}, tagWeights: {} };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as UserProfile;
  } catch {
    // corrupted storage
  }
  return { ratings: {}, tagWeights: {} };
}

export function saveRating(
  profile: UserProfile,
  itemId: string,
  tags: string[],
  value: RelevanceValue
): UserProfile {
  const prev = profile.ratings[itemId] ?? null;
  const newRatings = { ...profile.ratings, [itemId]: value };
  const newWeights = { ...profile.tagWeights };

  // undo previous rating effect on tag weights
  if (prev !== null) {
    const prevWeight = prev === 2 ? 2 : prev === 1 ? 1 : -1;
    tags.forEach((tag) => {
      newWeights[tag] = (newWeights[tag] ?? 0) - prevWeight;
    });
  }

  // apply new rating
  if (value !== null) {
    const w = value === 2 ? 2 : value === 1 ? 1 : -1;
    tags.forEach((tag) => {
      newWeights[tag] = (newWeights[tag] ?? 0) + w;
    });
  }

  const updated: UserProfile = { ratings: newRatings, tagWeights: newWeights };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // storage full
  }
  return updated;
}
