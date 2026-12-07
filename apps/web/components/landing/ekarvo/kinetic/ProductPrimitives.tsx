import type { ReactNode } from "react";

export function ProductWindow({
  title,
  meta,
  badge,
  badgeTone = "teal",
  theme = "light",
  children,
  className = "",
  style,
  ariaLabel,
}: {
  title: string;
  meta?: string;
  badge?: string;
  badgeTone?: "teal" | "mint" | "amber" | "neutral";
  theme?: "light" | "forest";
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}) {
  const isLight = theme === "light";
  const badgeStyles: Record<string, { bg: string; color: string }> = {
    teal: isLight ? { bg: "#E3F2EC", color: "#102F29" } : { bg: "rgba(185, 220, 206, 0.16)", color: "#B9DCCE" },
    mint: { bg: "#B9DCCE", color: "#0D2622" },
    amber: isLight ? { bg: "#F5EDE0", color: "#7B5624" } : { bg: "rgba(189, 146, 84, 0.24)", color: "#F2D5A9" },
    neutral: isLight ? { bg: "#EDF2EE", color: "#52645A" } : { bg: "rgba(255,255,255,0.1)", color: "#CBE0D6" },
  };
  const b = badgeStyles[badgeTone] ?? badgeStyles.teal!;

  return (
    <section
      aria-label={ariaLabel ?? title}
      className={className}
      style={{
        background: isLight ? "#FFFFFF" : "#0D2622",
        color: isLight ? "#102F29" : "#F3F1EB",
        borderRadius: 11,
        border: `1px solid ${isLight ? "#CFD9D3" : "#244A42"}`,
        boxShadow: isLight
          ? "0 22px 54px rgba(16, 47, 41, 0.08), 0 4px 12px rgba(16, 47, 41, 0.04)"
          : "0 28px 68px rgba(13, 38, 34, 0.24), 0 6px 18px rgba(13, 38, 34, 0.14)",
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.75rem",
          padding: "0.7rem 1.05rem",
          background: isLight ? "#F6F8F7" : "#12342E",
          borderBottom: `1px solid ${isLight ? "#E2EAE5" : "#244A42"}`,
          minHeight: 46,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
          <strong style={{ fontSize: "0.875rem", fontWeight: 650, color: isLight ? "#102F29" : "#FFFFFF" }}>
            {title}
          </strong>
          {meta && (
            <span style={{ fontSize: "0.8125rem", color: isLight ? "#52645A" : "#B9DCCE" }}>
              {meta}
            </span>
          )}
        </div>
        {badge && (
          <span
            style={{
              fontSize: "0.8125rem",
              fontWeight: 650,
              padding: "0.2rem 0.6rem",
              borderRadius: 4,
              background: b.bg,
              color: b.color,
              whiteSpace: "nowrap",
            }}
          >
            {badge}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

export function WorkRecord({
  id,
  title,
  fields,
  status,
  tone = "light",
}: {
  id: string;
  title: string;
  fields: readonly { label: string; value: string; highlight?: boolean }[];
  status?: string;
  tone?: "light" | "forest";
}) {
  const isLight = tone === "light";
  return (
    <div
      style={{
        background: isLight ? "#FFFFFF" : "#12342E",
        border: `1px solid ${isLight ? "#CFD9D3" : "#4D8074"}`,
        borderRadius: 9,
        padding: "0.8rem 0.95rem",
        display: "grid",
        gap: "0.45rem",
        color: isLight ? "#102F29" : "#F3F1EB",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: isLight ? "#176B61" : "#B9DCCE" }}>{id}</span>
        {status && (
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 650,
              padding: "0.14rem 0.45rem",
              borderRadius: 4,
              background: isLight ? "#E6F2EC" : "rgba(185,220,206,0.18)",
              color: isLight ? "#102F29" : "#B9DCCE",
            }}
          >
            {status}
          </span>
        )}
      </div>
      <strong style={{ fontSize: "0.9375rem", color: isLight ? "#102F29" : "#FFFFFF" }}>{title}</strong>
      <div style={{ display: "grid", gap: "0.3rem" }}>
        {fields.map((f) => (
          <div
            key={f.label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "0.5rem",
              fontSize: "0.8125rem",
              padding: f.highlight ? "0.2rem 0.4rem" : 0,
              borderRadius: 4,
              background: f.highlight ? (isLight ? "#EAF5EF" : "rgba(185,220,206,0.14)") : "transparent",
            }}
          >
            <span style={{ color: isLight ? "#52645A" : "#CBE0D6" }}>{f.label}</span>
            <span style={{ fontWeight: 650, color: isLight ? "#102F29" : "#FFFFFF" }}>{f.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BusinessDocument({
  title,
  docId,
  lines,
}: {
  title: string;
  docId: string;
  lines: readonly { label: string; value: string; accent?: "teal" | "amber" | "blue" }[];
}) {
  const accentColor = { teal: "#176B61", amber: "#BD9254", blue: "#3C6E71" };
  return (
    <div
      style={{
        background: "#FFFFFF",
        color: "#102F29",
        border: "1px solid #D3DDD7",
        borderRadius: 8,
        padding: "0.75rem 0.85rem",
        display: "grid",
        gap: "0.4rem",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #EAEFEA", paddingBottom: "0.35rem" }}>
        <strong style={{ fontSize: "0.8125rem" }}>{title}</strong>
        <span style={{ fontSize: "0.75rem", color: "#52645A" }}>{docId}</span>
      </div>
      {lines.map((line) => (
        <div
          key={line.label}
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "0.8125rem",
            paddingBottom: "0.18rem",
            borderBottom: line.accent ? `2px solid ${accentColor[line.accent]}` : "1px solid #F2F5F3",
          }}
        >
          <span style={{ color: "#52645A" }}>{line.label}</span>
          <strong style={{ color: "#102F29" }}>{line.value}</strong>
        </div>
      ))}
    </div>
  );
}

export function ApplicationSurface({
  appName,
  query,
  records,
}: {
  appName: string;
  query: string;
  records: readonly { label: string; value: string }[];
}) {
  return (
    <div
      style={{
        background: "#FFFFFF",
        color: "#102F29",
        border: "1px solid #CFD9D3",
        borderRadius: 8,
        overflow: "hidden",
      }}
    >
      <div style={{ padding: "0.42rem 0.65rem", background: "#EFF4F0", borderBottom: "1px solid #DCE5DF", display: "flex", justifyContent: "space-between", fontSize: "0.8125rem", fontWeight: 650 }}>
        <span>{appName}</span>
        <span style={{ color: "#176B61" }}>Connected record</span>
      </div>
      <div style={{ padding: "0.6rem 0.65rem", display: "grid", gap: "0.4rem" }}>
        <div style={{ padding: "0.3rem 0.5rem", borderRadius: 4, background: "#F6F8F6", border: "1px solid #E1E8E3", fontSize: "0.8125rem", color: "#52645A" }}>
          {query}
        </div>
        {records.map((r) => (
          <div key={r.label} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8125rem" }}>
            <span style={{ color: "#52645A" }}>{r.label}</span>
            <strong style={{ color: "#102F29" }}>{r.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Waveform({
  active = false,
  phase = 0,
  barCount = 18,
  height = 28,
  dark = false,
}: {
  active?: boolean;
  phase?: number;
  barCount?: number;
  height?: number;
  dark?: boolean;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 3, height }} aria-hidden="true">
      {Array.from({ length: barCount }).map((_, idx) => {
        const amp = active
          ? 0.28 + 0.72 * Math.abs(Math.sin(phase + idx * 0.65))
          : 0.25 + 0.3 * Math.abs(Math.sin(idx * 0.75 + 0.4));
        return (
          <span
            key={idx}
            style={{
              width: 3,
              height: `${Math.round(amp * 100)}%`,
              borderRadius: 2,
              background: active ? (dark ? "#B9DCCE" : "#176B61") : dark ? "#4D8074" : "#B5C5BC",
              transition: "height 120ms ease",
            }}
          />
        );
      })}
    </div>
  );
}

export function ConversationSurface({
  speaker,
  transcript,
  active = false,
  phase = 0,
}: {
  speaker: string;
  transcript: string;
  active?: boolean;
  phase?: number;
}) {
  return (
    <div
      style={{
        background: "#12342E",
        color: "#F3F1EB",
        border: "1px solid #4D8074",
        borderRadius: 8,
        padding: "0.75rem 0.9rem",
        display: "grid",
        gap: "0.5rem",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
        <strong style={{ fontSize: "0.8125rem", color: "#B9DCCE" }}>{speaker}</strong>
        <Waveform active={active} phase={phase} barCount={14} height={22} dark />
      </div>
      <p style={{ margin: 0, fontSize: "0.8125rem", color: "#F3F1EB", lineHeight: 1.45 }}>
        “{transcript}”
      </p>
    </div>
  );
}

export function ConnectedPath({
  d,
  active = true,
  tone = "teal",
  strokeWidth = 2,
  dashed = false,
}: {
  d: string;
  active?: boolean;
  tone?: "teal" | "mint" | "amber";
  strokeWidth?: number;
  dashed?: boolean;
}) {
  const stroke =
    tone === "amber" ? "#BD9254" : tone === "mint" ? "#B9DCCE" : "#176B61";
  return (
    <path
      d={d}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={dashed ? "5 5" : undefined}
      strokeLinecap="round"
      opacity={active ? 1 : 0.35}
    />
  );
}

export function EditorialSection({
  tone = "ivory",
  rule = false,
  id,
  ariaLabel,
  ariaLabelledBy,
  children,
}: {
  tone?: "ivory" | "sage" | "forest";
  rule?: boolean;
  id?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  children: ReactNode;
}) {
  const cls = `${
    tone === "forest" ? "ek-band-forest" : tone === "sage" ? "ek-band-sage" : "ek-band-ivory"
  }${rule ? " ed-rule" : ""}`;
  return (
    <section id={id} className={cls} aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}>
      <div className="ed-wrap">{children}</div>
    </section>
  );
}

export function ResponsiveScene({
  desktop,
  mobile,
}: {
  desktop: ReactNode;
  mobile: ReactNode;
}) {
  return (
    <>
      <div className="ek-k-viewport--desktop-only">{desktop}</div>
      <div className="ek-k-viewport--mobile-only">{mobile}</div>
    </>
  );
}
