"use client";

import { useState } from "react";
import type { FeedItem, RelevanceValue } from "@/lib/types";
import RelevanceBubble from "./RelevanceBubble";
import ExplainDrawer from "./ExplainDrawer";

const TYPE_STYLES: Record<string, { label: string; color: string }> = {
  paper:   { label: "PAPER",   color: "#60a5fa" },
  blog:    { label: "BLOG",    color: "#a78bfa" },
  release: { label: "RELEASE", color: "#34d399" },
};

interface Props {
  item: FeedItem;
  onRate: (id: string, tags: string[], v: RelevanceValue) => void;
}

export default function FeedCard({ item, onRate }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [showExplain, setShowExplain] = useState(false);
  const t = TYPE_STYLES[item.type] ?? TYPE_STYLES.paper;

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.03)",
        border:
          item.relevance === 2
            ? "1px solid rgba(96,165,250,0.35)"
            : item.relevance === -1
            ? "1px solid rgba(255,255,255,0.04)"
            : "1px solid rgba(255,255,255,0.07)",
        borderLeft:
          item.relevance === 2
            ? "3px solid #60a5fa"
            : item.relevance === -1
            ? "3px solid rgba(255,255,255,0.08)"
            : "3px solid transparent",
        borderRadius: "12px",
        padding: "20px 24px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        opacity: item.relevance === -1 ? 0.45 : 1,
        transition: "opacity 0.2s, border-color 0.2s",
        animation: "slideIn 0.3s ease",
      }}
    >
      {/* Header row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "16px",
        }}
      >
        <div style={{ flex: 1 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "8px",
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontSize: "10px",
                fontFamily: "monospace",
                fontWeight: 700,
                color: t.color,
                letterSpacing: "0.1em",
                border: `1px solid ${t.color}40`,
                borderRadius: "4px",
                padding: "2px 7px",
              }}
            >
              {t.label}
            </span>
            <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.35)" }}>
              {item.venue}
            </span>
            <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.2)" }}>·</span>
            <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.35)" }}>
              {item.date}
            </span>
          </div>
          <h3
            onClick={() => setExpanded(!expanded)}
            style={{
              fontSize: "15px",
              fontFamily: "'Instrument Serif', Georgia, serif",
              fontWeight: 400,
              color: "rgba(255,255,255,0.9)",
              lineHeight: 1.4,
              cursor: "pointer",
              margin: 0,
            }}
          >
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              style={{
                color: "inherit",
                textDecoration: "none",
              }}
              onMouseEnter={(e) =>
                ((e.target as HTMLElement).style.textDecoration = "underline")
              }
              onMouseLeave={(e) =>
                ((e.target as HTMLElement).style.textDecoration = "none")
              }
            >
              {item.title}
            </a>
          </h3>
          <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.3)", margin: "4px 0 0" }}>
            {item.authors}
          </p>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "4px",
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontSize: "13px",
              fontFamily: "monospace",
              color: "rgba(255,255,255,0.3)",
            }}
          >
            ↑ {item.score.toLocaleString()}
          </span>
          {item.citations !== null && (
            <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.2)" }}>
              {item.citations} cites
            </span>
          )}
        </div>
      </div>

      {/* Expandable abstract */}
      {expanded && item.abstract && (
        <p
          style={{
            fontSize: "13px",
            color: "rgba(255,255,255,0.55)",
            lineHeight: 1.65,
            margin: 0,
            paddingTop: "8px",
            borderTop: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          {item.abstract}
        </p>
      )}

      {/* Footer row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
          {item.tags.map((tag) => (
            <span
              key={tag}
              style={{
                fontSize: "11px",
                color: "rgba(255,255,255,0.35)",
                background: "rgba(255,255,255,0.05)",
                borderRadius: "4px",
                padding: "2px 8px",
              }}
            >
              {tag}
            </span>
          ))}
          <button
            onClick={() => setShowExplain(!showExplain)}
            style={{
              background: showExplain ? "rgba(96,165,250,0.12)" : "transparent",
              border: showExplain
                ? "1px solid rgba(96,165,250,0.25)"
                : "1px solid rgba(255,255,255,0.08)",
              borderRadius: "4px",
              padding: "2px 8px",
              cursor: "pointer",
              fontSize: "11px",
              fontFamily: "monospace",
              color: showExplain ? "#60a5fa" : "rgba(255,255,255,0.3)",
              transition: "all 0.12s",
            }}
          >
            {showExplain ? "close" : "explain"}
          </button>
        </div>
        <RelevanceBubble
          value={item.relevance ?? null}
          onChange={(v) => onRate(item.id, item.tags, v)}
        />
      </div>

      {showExplain && <ExplainDrawer itemId={item.id} />}
    </div>
  );
}
