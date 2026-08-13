import { describe, expect, it } from "vitest";
import { rankFeed, normalizeScore } from "./ranking";
import type { FeedItem, UserProfile } from "./types";

function item(overrides: Partial<FeedItem>): FeedItem {
  return {
    id: "x",
    type: "paper",
    title: "t",
    venue: "v",
    date: "now",
    authors: "a",
    abstract: "abs",
    tags: [],
    score: 0,
    citations: null,
    url: "https://example.com",
    arxiv_id: null,
    ...overrides,
  };
}

const emptyProfile: UserProfile = { ratings: {}, tagWeights: {} };

describe("rankFeed - top mode", () => {
  it("sorts by raw score descending", () => {
    const items = [
      item({ id: "a", score: 10 }),
      item({ id: "b", score: 50 }),
      item({ id: "c", score: 30 }),
    ];
    const out = rankFeed(items, emptyProfile, "top");
    expect(out.map((i) => i.id)).toEqual(["b", "c", "a"]);
  });

  it("ignores ratings in top mode", () => {
    const items = [
      item({ id: "fire", score: 1 }),
      item({ id: "norm", score: 100 }),
    ];
    const profile: UserProfile = {
      ratings: { fire: 2 },
      tagWeights: { LLMs: 5 },
    };
    const out = rankFeed(items, profile, "top");
    expect(out[0].id).toBe("norm");
  });
});

describe("rankFeed - personalized mode", () => {
  it("falls back to score when no signal", () => {
    const items = [item({ id: "a", score: 1 }), item({ id: "b", score: 99 })];
    const out = rankFeed(items, emptyProfile, "personalized");
    expect(out[0].id).toBe("b");
  });

  it("floats fire-rated items to the top", () => {
    const items = [
      item({ id: "loved", score: 1 }),
      item({ id: "huge", score: 9999 }),
    ];
    const profile: UserProfile = {
      ratings: { loved: 2 },
      tagWeights: { LLMs: 1 },
    };
    const out = rankFeed(items, profile, "personalized");
    expect(out[0].id).toBe("loved");
  });

  it("sinks downvoted items to the bottom", () => {
    const items = [
      item({ id: "skip", score: 9999 }),
      item({ id: "norm", score: 1 }),
    ];
    const profile: UserProfile = {
      ratings: { skip: -1 },
      tagWeights: { LLMs: 1 },
    };
    const out = rankFeed(items, profile, "personalized");
    expect(out[out.length - 1].id).toBe("skip");
  });

  it("orders by tag-weighted relevance when signal exists", () => {
    const items = [
      item({ id: "vision", tags: ["Vision"], score: 1 }),
      item({ id: "llm", tags: ["LLMs"], score: 1 }),
    ];
    const profile: UserProfile = {
      ratings: { _seed: 1 },
      tagWeights: { LLMs: 5, Vision: 1 },
    };
    const out = rankFeed(items, profile, "personalized");
    expect(out[0].id).toBe("llm");
  });
});

describe("normalizeScore", () => {
  it("clamps to 1", () => {
    expect(normalizeScore(20000)).toBe(1);
  });
  it("scales fractionally below the cap", () => {
    expect(normalizeScore(5000)).toBeCloseTo(0.5);
  });
});
