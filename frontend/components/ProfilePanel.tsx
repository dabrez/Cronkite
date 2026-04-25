"use client";

import type { FeedItem, UserProfile } from "@/lib/types";

interface Props {
  items: FeedItem[];
  profile: UserProfile;
  onClose: () => void;
}

export default function ProfilePanel({ items, profile, onClose }: Props) {
  const ratedItems = items.filter((i) => profile.ratings[i.id] != null);
  const essential = items.filter((i) => profile.ratings[i.id] === 2);
  const skipped = items.filter((i) => profile.ratings[i.id] === -1);

  const topTags = Object.entries(profile.tagWeights)
    .filter(([, w]) => w > 0)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6);

  const totalItems = items.length;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        right: 0,
        width: "300px",
        height: "100vh",
        background: "#0a0a0c",
        borderLeft: "1px solid rgba(255,255,255,0.08)",
        padding: "28px 20px",
        overflowY: "auto",
        zIndex: 100,
        animation: "slideInRight 0.25s ease",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "24px",
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: "12px",
            fontFamily: "monospace",
            color: "rgba(255,255,255,0.5)",
            letterSpacing: "0.1em",
          }}
        >
          YOUR SIGNAL
        </h2>
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            color: "rgba(255,255,255,0.3)",
            cursor: "pointer",
            fontSize: "20px",
            lineHeight: 1,
          }}
        >
          ×
        </button>
      </div>

      {/* Stats grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "10px",
          marginBottom: "24px",
        }}
      >
        {[
          { label: "Rated", v: ratedItems.length },
          { label: "Essential", v: essential.length },
          { label: "Skipped", v: skipped.length },
          {
            label: "Coverage",
            v: totalItems
              ? `${Math.round((ratedItems.length / totalItems) * 100)}%`
              : "0%",
          },
        ].map((s) => (
          <div
            key={s.label}
            style={{
              background: "rgba(255,255,255,0.04)",
              borderRadius: "8px",
              padding: "12px",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <div
              style={{
                fontSize: "20px",
                fontFamily: "monospace",
                color: "rgba(255,255,255,0.85)",
                marginBottom: "3px",
              }}
            >
              {s.v}
            </div>
            <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.3)" }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Inferred interests */}
      <div style={{ marginBottom: "20px" }}>
        <h3
          style={{
            fontSize: "10px",
            fontFamily: "monospace",
            color: "rgba(255,255,255,0.3)",
            letterSpacing: "0.1em",
            marginBottom: "12px",
          }}
        >
          INFERRED INTERESTS
        </h3>
        {topTags.length === 0 ? (
          <p
            style={{
              fontSize: "13px",
              color: "rgba(255,255,255,0.2)",
              fontStyle: "italic",
              lineHeight: 1.5,
            }}
          >
            Rate items with 🔥 to build your profile
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {topTags.map(([tag, weight]) => {
              const maxW = Math.max(...topTags.map(([, w]) => w));
              const pct = maxW > 0 ? (weight / maxW) * 100 : 0;
              return (
                <div key={tag}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "3px",
                    }}
                  >
                    <span
                      style={{ fontSize: "13px", color: "rgba(255,255,255,0.6)" }}
                    >
                      {tag}
                    </span>
                    <span
                      style={{
                        fontSize: "11px",
                        fontFamily: "monospace",
                        color: "rgba(255,255,255,0.25)",
                      }}
                    >
                      {weight.toFixed(1)}
                    </span>
                  </div>
                  <div
                    style={{
                      height: "2px",
                      background: "rgba(255,255,255,0.06)",
                      borderRadius: "1px",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: "linear-gradient(90deg, #60a5fa, #a78bfa)",
                        borderRadius: "1px",
                        transition: "width 0.4s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* How it works */}
      <div
        style={{
          background: "rgba(96,165,250,0.05)",
          borderRadius: "8px",
          padding: "12px",
          border: "1px solid rgba(96,165,250,0.12)",
        }}
      >
        <p
          style={{
            fontSize: "12px",
            color: "rgba(255,255,255,0.35)",
            lineHeight: 1.6,
            margin: 0,
          }}
        >
          🔥 trains feed toward similar topics. 👎 collapses them. Stored locally,
          no account needed.
        </p>
      </div>
    </div>
  );
}
