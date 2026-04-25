"use client";

import type { RelevanceValue } from "@/lib/types";

const OPTIONS: { v: RelevanceValue; label: string; tip: string }[] = [
  { v: 2, label: "🔥", tip: "Essential" },
  { v: 1, label: "👍", tip: "Useful" },
  { v: -1, label: "👎", tip: "Skip" },
];

interface Props {
  value: RelevanceValue;
  onChange: (v: RelevanceValue) => void;
}

export default function RelevanceBubble({ value, onChange }: Props) {
  return (
    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
      {OPTIONS.map((o) => (
        <button
          key={String(o.v)}
          onClick={() => onChange(value === o.v ? null : o.v)}
          title={o.tip}
          style={{
            background: value === o.v ? "rgba(255,255,255,0.15)" : "transparent",
            border:
              value === o.v
                ? "1px solid rgba(255,255,255,0.3)"
                : "1px solid rgba(255,255,255,0.08)",
            borderRadius: "20px",
            padding: "3px 10px",
            cursor: "pointer",
            fontSize: "14px",
            transition: "all 0.15s",
            transform: value === o.v ? "scale(1.12)" : "scale(1)",
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
