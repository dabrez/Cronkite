"use client";

import { useState, useEffect, useCallback } from "react";
import type { FeedItem, RelevanceValue, UserProfile } from "@/lib/types";
import { loadProfile, saveRating } from "@/lib/storage";
import { rankFeed } from "@/lib/ranking";
import FeedCard from "./FeedCard";
import ProfilePanel from "./ProfilePanel";
import SignalBar from "./SignalBar";

const CATEGORIES = ["All", "LLMs", "RL", "Vision", "Systems", "Theory", "Infra"];
type SortMode = "personalized" | "top";

export default function Feed() {
  const [rawItems, setRawItems] = useState<FeedItem[]>([]);
  const [profile, setProfile] = useState<UserProfile>({ ratings: {}, tagWeights: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState("All");
  const [sortMode, setSortMode] = useState<SortMode>("personalized");
  const [showProfile, setShowProfile] = useState(false);

  // Load profile from localStorage on mount
  useEffect(() => {
    setProfile(loadProfile());
  }, []);

  // Fetch feed from backend proxy
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch("/api/feed")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<FeedItem[]>;
      })
      .then((data) => {
        if (!cancelled) setRawItems(data);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleRate = useCallback(
    (id: string, tags: string[], value: RelevanceValue) => {
      setProfile((prev) => {
        const updated = saveRating(prev, id, tags, value);
        return updated;
      });
    },
    []
  );

  // Merge ratings into items, then filter and rank
  const itemsWithRatings: FeedItem[] = rawItems.map((item) => ({
    ...item,
    relevance: (profile.ratings[item.id] ?? null) as RelevanceValue,
  }));

  const filtered = itemsWithRatings.filter(
    (item) => category === "All" || item.tags.includes(category)
  );

  const ranked = rankFeed(filtered, profile, sortMode);

  const ratedCount = Object.keys(profile.ratings).length;
  const totalCount = rawItems.length;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#080809",
        color: "#fff",
        fontFamily: "'DM Sans', system-ui, sans-serif",
        paddingRight: showProfile ? "300px" : "0",
        transition: "padding-right 0.25s ease",
      }}
    >
      {/* Sticky header */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "#080809",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          padding: "0 32px",
        }}
      >
        <div style={{ maxWidth: "760px", margin: "0 auto" }}>
          {/* Title row */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "18px 0 14px",
            }}
          >
            <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
              <h1
                style={{
                  margin: 0,
                  fontSize: "18px",
                  fontFamily: "'Instrument Serif', Georgia, serif",
                  fontWeight: 400,
                  letterSpacing: "-0.01em",
                }}
              >
                cronkite<span style={{ color: "#60a5fa" }}>⚡</span>
              </h1>
              <span
                style={{
                  fontSize: "11px",
                  fontFamily: "monospace",
                  color: "rgba(255,255,255,0.25)",
                  letterSpacing: "0.06em",
                }}
              >
                AI PAPERS · LIVE
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ width: "130px" }}>
                <SignalBar rated={ratedCount} total={totalCount} />
              </div>
              <button
                onClick={() => setShowProfile(!showProfile)}
                style={{
                  background: showProfile
                    ? "rgba(96,165,250,0.15)"
                    : "rgba(255,255,255,0.06)",
                  border: showProfile
                    ? "1px solid rgba(96,165,250,0.3)"
                    : "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "8px",
                  padding: "7px 14px",
                  cursor: "pointer",
                  fontSize: "12px",
                  color: showProfile ? "#60a5fa" : "rgba(255,255,255,0.6)",
                  fontFamily: "monospace",
                  letterSpacing: "0.04em",
                  transition: "all 0.15s",
                }}
              >
                {ratedCount > 0 ? `${ratedCount} rated` : "Profile"}
              </button>
            </div>
          </div>

          {/* Category + sort bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingBottom: "12px",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", gap: "4px", overflowX: "auto" }}>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  style={{
                    background:
                      category === cat ? "rgba(255,255,255,0.1)" : "transparent",
                    border:
                      category === cat
                        ? "1px solid rgba(255,255,255,0.15)"
                        : "1px solid transparent",
                    borderRadius: "6px",
                    padding: "5px 12px",
                    cursor: "pointer",
                    fontSize: "12px",
                    color:
                      category === cat
                        ? "rgba(255,255,255,0.9)"
                        : "rgba(255,255,255,0.35)",
                    fontFamily: "monospace",
                    whiteSpace: "nowrap",
                    transition: "all 0.15s",
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              style={{
                background: "#0a0a0c",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "6px",
                padding: "5px 10px",
                fontSize: "11px",
                color: "rgba(255,255,255,0.4)",
                fontFamily: "monospace",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <option value="personalized">Personalized</option>
              <option value="top">Top</option>
            </select>
          </div>
        </div>
      </div>

      {/* Feed */}
      <div
        style={{
          maxWidth: "760px",
          margin: "0 auto",
          padding: "24px 32px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        {loading && (
          <div
            style={{
              textAlign: "center",
              padding: "80px 0",
              color: "rgba(255,255,255,0.2)",
              fontFamily: "monospace",
              fontSize: "13px",
              animation: "pulse 1.5s infinite",
            }}
          >
            Fetching papers…
          </div>
        )}

        {error && !loading && (
          <div
            style={{
              background: "rgba(239,68,68,0.08)",
              border: "1px solid rgba(239,68,68,0.2)",
              borderRadius: "10px",
              padding: "16px 20px",
              color: "rgba(255,100,100,0.8)",
              fontSize: "13px",
              fontFamily: "monospace",
            }}
          >
            Backend unreachable — is the FastAPI server running?
            <br />
            <span style={{ opacity: 0.5, fontSize: "11px" }}>
              cd backend && uvicorn main:app --reload
            </span>
          </div>
        )}

        {!loading && !error && ratedCount === 0 && (
          <div
            style={{
              background: "rgba(96,165,250,0.05)",
              border: "1px solid rgba(96,165,250,0.12)",
              borderRadius: "10px",
              padding: "14px 18px",
              display: "flex",
              gap: "10px",
              alignItems: "flex-start",
            }}
          >
            <span style={{ fontSize: "16px" }}>👋</span>
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                color: "rgba(255,255,255,0.45)",
                lineHeight: 1.6,
              }}
            >
              Rate papers using 🔥 👍 👎 to train your feed. The more you rate,
              the more the ranking reflects your actual interests.
            </p>
          </div>
        )}

        {ranked.map((item) => (
          <FeedCard key={item.id} item={item} onRate={handleRate} />
        ))}

        {!loading && ranked.length > 0 && (
          <div
            style={{
              textAlign: "center",
              padding: "28px 0 12px",
              color: "rgba(255,255,255,0.12)",
              fontSize: "11px",
              fontFamily: "monospace",
            }}
          >
            {ranked.length} items · {ratedCount} rated
          </div>
        )}
      </div>

      {showProfile && (
        <ProfilePanel
          items={itemsWithRatings}
          profile={profile}
          onClose={() => setShowProfile(false)}
        />
      )}
    </div>
  );
}
