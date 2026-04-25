import { useState, useEffect, useRef } from "react";

const CATEGORIES = ["All", "LLMs", "RL", "Vision", "Systems", "Theory", "Infra"];

const MOCK_FEED = [
  {
    id: 1,
    type: "paper",
    title: "FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision",
    venue: "arXiv · cs.LG",
    date: "2h ago",
    authors: "Shah et al.",
    abstract: "We present FlashAttention-3 that achieves 1.5-2.0x speedup on H100 GPUs. Key techniques: exploiting asynchrony of Tensor Cores and memory, interleaving block-wise matmul and softmax, and hardware-accelerated FP8 low-precision.",
    tags: ["Systems", "Attention", "H100"],
    score: 847,
    citations: 0,
    relevance: null,
  },
  {
    id: 2,
    type: "blog",
    title: "Anthropic's Interpretability Team Releases Circuit-Level Analysis of Claude 3",
    venue: "Anthropic Research",
    date: "5h ago",
    authors: "Anthropic",
    abstract: "New mechanistic interpretability work identifying specific attention head circuits responsible for in-context learning. Results suggest distinct circuits for different types of few-shot generalization.",
    tags: ["Interpretability", "LLMs"],
    score: 1203,
    citations: null,
    relevance: null,
  },
  {
    id: 3,
    type: "paper",
    title: "Scaling Laws for Reward Model Overoptimization in RLHF",
    venue: "ICML 2025",
    date: "1d ago",
    authors: "Gao, Hilton, Schulman et al.",
    abstract: "We study how policy performance behaves as a function of KL divergence from the initial policy. Surprisingly, the optimal KL budget scales roughly as √(N) where N is the number of reward model parameters.",
    tags: ["RL", "RLHF", "Theory"],
    score: 2341,
    citations: 47,
    relevance: null,
  },
  {
    id: 4,
    type: "paper",
    title: "MegaScale: Scaling Large Language Model Training to More Than 10,000 GPUs",
    venue: "NSDI 2025",
    date: "2d ago",
    authors: "Jiang et al. · ByteDance",
    abstract: "Production system for training LLMs at >10k GPU scale. Key contributions: efficient pipeline scheduling, fault tolerance mechanisms, and a monitoring system that achieves 55.2% MFU.",
    tags: ["Systems", "Infra", "Training"],
    score: 3102,
    citations: 89,
    relevance: null,
  },
  {
    id: 5,
    type: "release",
    title: "vLLM v0.5: Prefix Caching, Multi-LoRA, and Speculative Decoding",
    venue: "GitHub Release",
    date: "3d ago",
    authors: "vLLM Team",
    abstract: "Major release adding production-grade prefix caching with ~2.5x speedup on chatbot workloads, serving multiple LoRA adapters simultaneously, and speculative decoding with draft model support.",
    tags: ["Infra", "Inference", "OSS"],
    score: 4521,
    citations: null,
    relevance: null,
  },
  {
    id: 6,
    type: "paper",
    title: "Diffusion Models Are Real-Time Game Engines",
    venue: "arXiv · cs.CV",
    date: "4d ago",
    authors: "Valevski et al. · Google DeepMind",
    abstract: "We present GameNGen, the first game engine powered entirely by a neural model — a fine-tuned version of Stable Diffusion that can simulate DOOM at >20 FPS. Opens questions about world models and interactive generation.",
    tags: ["Vision", "Diffusion", "World Models"],
    score: 9203,
    citations: 134,
    relevance: null,
  },
];

const typeStyles = {
  paper: { label: "PAPER", color: "#60a5fa" },
  blog: { label: "BLOG", color: "#a78bfa" },
  release: { label: "RELEASE", color: "#34d399" },
};

function RelevanceBubble({ value, onChange }) {
  const options = [
    { v: 2, label: "🔥", tip: "Essential" },
    { v: 1, label: "👍", tip: "Useful" },
    { v: -1, label: "👎", tip: "Skip" },
  ];
  return (
    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
      {options.map((o) => (
        <button
          key={o.v}
          onClick={() => onChange(value === o.v ? null : o.v)}
          title={o.tip}
          style={{
            background: value === o.v ? "rgba(255,255,255,0.15)" : "transparent",
            border: value === o.v ? "1px solid rgba(255,255,255,0.3)" : "1px solid rgba(255,255,255,0.08)",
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

function SignalBar({ rated, total }) {
  const pct = total ? Math.round((rated / total) * 100) : 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <div style={{ flex: 1, height: "3px", background: "rgba(255,255,255,0.08)", borderRadius: "2px" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: "linear-gradient(90deg, #60a5fa, #a78bfa)", borderRadius: "2px", transition: "width 0.4s ease" }} />
      </div>
      <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.4)", fontFamily: "monospace", whiteSpace: "nowrap" }}>
        {rated}/{total} rated · {pct}% signal
      </span>
    </div>
  );
}

function FeedCard({ item, onRate, isNew }) {
  const [expanded, setExpanded] = useState(false);
  const t = typeStyles[item.type];

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: "12px",
        padding: "20px 24px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        transition: "border-color 0.2s, background 0.2s",
        animation: isNew ? "slideIn 0.3s ease" : "none",
        borderLeft: item.relevance === 2 ? "3px solid #60a5fa" : item.relevance === -1 ? "3px solid rgba(255,255,255,0.1)" : "1px solid rgba(255,255,255,0.07)",
        opacity: item.relevance === -1 ? 0.5 : 1,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px" }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "10px", fontFamily: "monospace", fontWeight: 700, color: t.color, letterSpacing: "0.1em", border: `1px solid ${t.color}40`, borderRadius: "4px", padding: "2px 7px" }}>
              {t.label}
            </span>
            <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.35)" }}>{item.venue}</span>
            <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.25)" }}>·</span>
            <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.35)" }}>{item.date}</span>
          </div>
          <h3
            onClick={() => setExpanded(!expanded)}
            style={{ fontSize: "15px", fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, color: "rgba(255,255,255,0.9)", lineHeight: 1.4, cursor: "pointer", margin: 0 }}
          >
            {item.title}
          </h3>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px", flexShrink: 0 }}>
          <span style={{ fontSize: "13px", fontFamily: "monospace", color: "rgba(255,255,255,0.3)" }}>↑ {item.score.toLocaleString()}</span>
          {item.citations !== null && (
            <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.2)" }}>{item.citations} cites</span>
          )}
        </div>
      </div>

      {expanded && (
        <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.55)", lineHeight: 1.65, margin: 0, paddingTop: "4px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          {item.abstract}
        </p>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {item.tags.map((tag) => (
            <span key={tag} style={{ fontSize: "11px", color: "rgba(255,255,255,0.35)", background: "rgba(255,255,255,0.05)", borderRadius: "4px", padding: "2px 8px" }}>
              {tag}
            </span>
          ))}
        </div>
        <RelevanceBubble value={item.relevance} onChange={(v) => onRate(item.id, v)} />
      </div>
    </div>
  );
}

function ProfilePanel({ items, onClose }) {
  const rated = items.filter((i) => i.relevance !== null);
  const essential = rated.filter((i) => i.relevance === 2);
  const skipped = rated.filter((i) => i.relevance === -1);
  const tagCounts = {};
  essential.forEach((i) => i.tags.forEach((t) => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));
  const topTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div style={{ position: "fixed", top: 0, right: 0, width: "320px", height: "100vh", background: "#0c0c0f", borderLeft: "1px solid rgba(255,255,255,0.08)", padding: "32px 24px", overflowY: "auto", zIndex: 100, animation: "slideInRight 0.25s ease" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "28px" }}>
        <h2 style={{ margin: 0, fontSize: "14px", fontFamily: "monospace", color: "rgba(255,255,255,0.6)", letterSpacing: "0.08em" }}>YOUR SIGNAL</h2>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.3)", cursor: "pointer", fontSize: "20px" }}>×</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "28px" }}>
        {[
          { label: "Rated", v: rated.length },
          { label: "Essential", v: essential.length },
          { label: "Skipped", v: skipped.length },
          { label: "Signal %", v: items.length ? `${Math.round(rated.length / items.length * 100)}%` : "0%" },
        ].map((s) => (
          <div key={s.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: "8px", padding: "14px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontSize: "22px", fontFamily: "monospace", color: "rgba(255,255,255,0.85)", marginBottom: "4px" }}>{s.v}</div>
            <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.3)" }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: "24px" }}>
        <h3 style={{ fontSize: "11px", fontFamily: "monospace", color: "rgba(255,255,255,0.3)", letterSpacing: "0.08em", marginBottom: "14px" }}>INFERRED INTERESTS</h3>
        {topTags.length === 0 ? (
          <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.25)", fontStyle: "italic" }}>Rate items marked 🔥 to build your profile</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {topTags.map(([tag, count]) => (
              <div key={tag} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", color: "rgba(255,255,255,0.6)" }}>{tag}</span>
                <div style={{ display: "flex", gap: "3px" }}>
                  {Array.from({ length: count }).map((_, i) => (
                    <div key={i} style={{ width: "8px", height: "8px", borderRadius: "2px", background: "#60a5fa" }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ background: "rgba(96,165,250,0.06)", borderRadius: "8px", padding: "14px", border: "1px solid rgba(96,165,250,0.15)" }}>
        <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.4)", lineHeight: 1.6, margin: 0 }}>
          Feed ranking updates as you rate. 🔥 items train toward more like this. 👎 collapses similar content. No account needed — stored locally.
        </p>
      </div>
    </div>
  );
}

export default function AINewsReader() {
  const [items, setItems] = useState(MOCK_FEED);
  const [activeCategory, setActiveCategory] = useState("All");
  const [showProfile, setShowProfile] = useState(false);
  const [sortBy, setSortBy] = useState("relevance");

  const rated = items.filter((i) => i.relevance !== null).length;

  const handleRate = (id, value) => {
    setItems((prev) => prev.map((item) => item.id === id ? { ...item, relevance: value } : item));
  };

  const filtered = items
    .filter((item) => activeCategory === "All" || item.tags.includes(activeCategory))
    .sort((a, b) => {
      if (sortBy === "relevance") {
        const aScore = a.relevance === 2 ? 3 : a.relevance === 1 ? 2 : a.relevance === -1 ? -1 : 1;
        const bScore = b.relevance === 2 ? 3 : b.relevance === 1 ? 2 : b.relevance === -1 ? -1 : 1;
        if (aScore !== bScore) return bScore - aScore;
      }
      return b.score - a.score;
    });

  return (
    <div style={{
      minHeight: "100vh",
      background: "#080809",
      color: "white",
      fontFamily: "'DM Sans', system-ui, sans-serif",
      paddingRight: showProfile ? "320px" : "0",
      transition: "padding-right 0.25s ease",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500&family=Instrument+Serif&display=swap');
        * { box-sizing: border-box; }
        @keyframes slideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideInRight { from { transform: translateX(20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
        button:hover { opacity: 0.85; }
      `}</style>

      {/* Header */}
      <div style={{ position: "sticky", top: 0, zIndex: 50, background: "#080809", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "0 32px" }}>
        <div style={{ maxWidth: "760px", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 0 14px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
                <h1 style={{ margin: 0, fontSize: "18px", fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400, letterSpacing: "-0.01em" }}>
                  arxiv<span style={{ color: "#60a5fa" }}>⚡</span>pulse
                </h1>
                <span style={{ fontSize: "11px", fontFamily: "monospace", color: "rgba(255,255,255,0.25)", letterSpacing: "0.06em" }}>PERSONALIZED · LIVE</span>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ width: "120px" }}>
                <SignalBar rated={rated} total={items.length} />
              </div>
              <button
                onClick={() => setShowProfile(!showProfile)}
                style={{
                  background: showProfile ? "rgba(96,165,250,0.15)" : "rgba(255,255,255,0.06)",
                  border: showProfile ? "1px solid rgba(96,165,250,0.3)" : "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "8px",
                  padding: "7px 14px",
                  cursor: "pointer",
                  fontSize: "12px",
                  color: showProfile ? "#60a5fa" : "rgba(255,255,255,0.6)",
                  fontFamily: "monospace",
                  letterSpacing: "0.04em",
                }}
              >
                {rated > 0 ? `${rated} rated` : "Profile"}
              </button>
            </div>
          </div>

          {/* Category + Sort Bar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "12px", gap: "12px" }}>
            <div style={{ display: "flex", gap: "4px", overflowX: "auto" }}>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  style={{
                    background: activeCategory === cat ? "rgba(255,255,255,0.1)" : "transparent",
                    border: activeCategory === cat ? "1px solid rgba(255,255,255,0.15)" : "1px solid transparent",
                    borderRadius: "6px",
                    padding: "5px 12px",
                    cursor: "pointer",
                    fontSize: "12px",
                    color: activeCategory === cat ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)",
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
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "6px",
                padding: "5px 10px",
                fontSize: "11px",
                color: "rgba(255,255,255,0.35)",
                fontFamily: "monospace",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <option value="relevance" style={{ background: "#0c0c0f" }}>Personalized</option>
              <option value="score" style={{ background: "#0c0c0f" }}>Top</option>
            </select>
          </div>
        </div>
      </div>

      {/* Feed */}
      <div style={{ maxWidth: "760px", margin: "0 auto", padding: "28px 32px", display: "flex", flexDirection: "column", gap: "12px" }}>
        {rated === 0 && (
          <div style={{ background: "rgba(96,165,250,0.05)", border: "1px solid rgba(96,165,250,0.12)", borderRadius: "10px", padding: "14px 18px", display: "flex", gap: "10px", alignItems: "flex-start", marginBottom: "4px" }}>
            <span style={{ fontSize: "16px" }}>👋</span>
            <p style={{ margin: 0, fontSize: "13px", color: "rgba(255,255,255,0.45)", lineHeight: 1.6 }}>
              Rate items using 🔥 👍 👎 to train your feed. The more you rate, the more the ranking reflects your actual research focus.
            </p>
          </div>
        )}

        {filtered.map((item) => (
          <FeedCard key={item.id} item={item} onRate={handleRate} isNew={false} />
        ))}

        <div style={{ textAlign: "center", padding: "32px 0 16px", color: "rgba(255,255,255,0.15)", fontSize: "12px", fontFamily: "monospace" }}>
          END OF FEED · {filtered.length} items · {rated} rated
        </div>
      </div>

      {showProfile && <ProfilePanel items={items} onClose={() => setShowProfile(false)} />}
    </div>
  );
}
