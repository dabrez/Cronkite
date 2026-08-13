"use client";

import { useEffect, useState } from "react";
import type { ExplainResult } from "@/lib/types";

type Level = "simple" | "intermediate" | "technical";

const LEVELS: { key: Level; label: string }[] = [
  { key: "simple", label: "Simple" },
  { key: "intermediate", label: "Intermediate" },
  { key: "technical", label: "Technical" },
];

interface Props {
  itemId: string;
}

export default function ExplainDrawer({ itemId }: Props) {
  const [result, setResult] = useState<ExplainResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState<Level>("simple");

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/explain/${itemId}`)
      .then((r) => {
        if (!r.ok) return r.json().then((b) => Promise.reject(b.detail ?? "Error"));
        return r.json() as Promise<ExplainResult>;
      })
      .then(setResult)
      .catch((e: string) => setError(typeof e === "string" ? e : "Failed to load explanation"))
      .finally(() => setLoading(false));
  }, [itemId]);

  return (
    <div
      style={{
        borderTop: "1px solid rgba(255,255,255,0.06)",
        paddingTop: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      {loading && (
        <div
          style={{
            fontSize: "12px",
            fontFamily: "monospace",
            color: "rgba(255,255,255,0.25)",
            animation: "pulse 1.5s infinite",
          }}
        >
          Generating explanation…
        </div>
      )}

      {error && (
        <div
          style={{
            fontSize: "12px",
            fontFamily: "monospace",
            color: "rgba(239,100,100,0.7)",
          }}
        >
          {error}
        </div>
      )}

      {result && (
        <>
          {/* Level tabs */}
          <div style={{ display: "flex", gap: "4px" }}>
            {LEVELS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setLevel(key)}
                style={{
                  background: level === key ? "rgba(96,165,250,0.15)" : "transparent",
                  border:
                    level === key
                      ? "1px solid rgba(96,165,250,0.3)"
                      : "1px solid rgba(255,255,255,0.07)",
                  borderRadius: "5px",
                  padding: "4px 10px",
                  cursor: "pointer",
                  fontSize: "11px",
                  fontFamily: "monospace",
                  color: level === key ? "#60a5fa" : "rgba(255,255,255,0.35)",
                  transition: "all 0.12s",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Explanation text */}
          <p
            style={{
              margin: 0,
              fontSize: "13px",
              color: "rgba(255,255,255,0.6)",
              lineHeight: 1.7,
            }}
          >
            {result[level]}
          </p>

          {/* Prerequisites */}
          {result.prerequisites.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <span
                style={{
                  fontSize: "10px",
                  fontFamily: "monospace",
                  color: "rgba(255,255,255,0.2)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                To go deeper, you&apos;ll want to know
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {result.prerequisites.map((p) => (
                  <div
                    key={p.concept}
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.06)",
                      borderRadius: "6px",
                      padding: "8px 12px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "rgba(255,255,255,0.7)",
                        display: "block",
                        marginBottom: "2px",
                      }}
                    >
                      {p.concept}
                    </span>
                    <span
                      style={{
                        fontSize: "12px",
                        color: "rgba(255,255,255,0.35)",
                        lineHeight: 1.5,
                      }}
                    >
                      {p.description}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
