import { beforeEach, describe, expect, it } from "vitest";
import { loadProfile, saveRating } from "./storage";

beforeEach(() => {
  localStorage.clear();
});

describe("loadProfile", () => {
  it("returns empty profile when storage is empty", () => {
    expect(loadProfile()).toEqual({ ratings: {}, tagWeights: {} });
  });

  it("returns empty profile when storage is corrupted", () => {
    localStorage.setItem("cronkite_profile", "{not json");
    expect(loadProfile()).toEqual({ ratings: {}, tagWeights: {} });
  });
});

describe("saveRating", () => {
  it("applies tag weights for a 🔥 rating", () => {
    const profile = saveRating(
      { ratings: {}, tagWeights: {} },
      "id1",
      ["LLMs", "RL"],
      2
    );
    expect(profile.ratings.id1).toBe(2);
    expect(profile.tagWeights.LLMs).toBe(2);
    expect(profile.tagWeights.RL).toBe(2);
  });

  it("subtracts on 👎", () => {
    const profile = saveRating(
      { ratings: {}, tagWeights: {} },
      "id1",
      ["LLMs"],
      -1
    );
    expect(profile.tagWeights.LLMs).toBe(-1);
  });

  it("undoes prior rating before applying a new one", () => {
    const a = saveRating({ ratings: {}, tagWeights: {} }, "id1", ["LLMs"], 2);
    const b = saveRating(a, "id1", ["LLMs"], -1);
    expect(b.tagWeights.LLMs).toBe(-1);
    expect(b.ratings.id1).toBe(-1);
  });

  it("clearing a rating zeroes its contribution", () => {
    const a = saveRating({ ratings: {}, tagWeights: {} }, "id1", ["LLMs"], 1);
    const b = saveRating(a, "id1", ["LLMs"], null);
    expect(b.tagWeights.LLMs).toBe(0);
    expect(b.ratings.id1).toBeNull();
  });

  it("persists to localStorage", () => {
    saveRating({ ratings: {}, tagWeights: {} }, "id1", ["LLMs"], 2);
    const reloaded = loadProfile();
    expect(reloaded.ratings.id1).toBe(2);
    expect(reloaded.tagWeights.LLMs).toBe(2);
  });
});
