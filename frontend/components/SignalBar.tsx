"use client";

interface Props {
  rated: number;
  total: number;
}

export default function SignalBar({ rated, total }: Props) {
  const pct = total ? Math.round((rated / total) * 100) : 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <div
        style={{
          flex: 1,
          height: "3px",
          background: "rgba(255,255,255,0.08)",
          borderRadius: "2px",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: "linear-gradient(90deg, #60a5fa, #a78bfa)",
            borderRadius: "2px",
            transition: "width 0.4s ease",
          }}
        />
      </div>
      <span
        style={{
          fontSize: "11px",
          color: "rgba(255,255,255,0.4)",
          fontFamily: "monospace",
          whiteSpace: "nowrap",
        }}
      >
        {rated}/{total} · {pct}%
      </span>
    </div>
  );
}
