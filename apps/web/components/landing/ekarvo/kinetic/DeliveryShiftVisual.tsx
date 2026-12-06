"use client";

import { isoPrism, type IsoConfig } from "./iso";

const LEFT_ISO: IsoConfig = {
  originX: 190,
  originY: 230,
  scaleX: 0.72,
  scaleY: 0.36,
  scaleZ: 1,
};

const RIGHT_ISO: IsoConfig = {
  originX: 985,
  originY: 245,
  scaleX: 0.72,
  scaleY: 0.36,
  scaleZ: 1,
};

function renderIsoWorkstations(cfg: IsoConfig, withArtifacts: boolean) {
  const desks = [
    { x: -110, y: -55 },
    { x: 0, y: -55 },
    { x: 110, y: -55 },
    { x: -110, y: 55 },
    { x: 0, y: 55 },
    { x: 110, y: 55 },
  ];
  return desks.map((d, idx) => {
    const desk = isoPrism(d.x - 28, d.y - 20, 0, 56, 40, 14, cfg);
    // Person standing/seated next to desk — exact same count (6) on left and right!
    const px = cfg.originX + (d.x - d.y) * cfg.scaleX;
    const py = cfg.originY + (d.x + d.y) * cfg.scaleY - 26;
    return (
      <g key={idx}>
        <polygon points={desk.frontLeft} fill="#14453D" stroke="#0D2622" />
        <polygon points={desk.frontRight} fill="#0D342E" stroke="#0D2622" />
        <polygon points={desk.top} fill={withArtifacts ? "#4D9E8B" : "#1D5E52"} stroke="#B9DCCE" strokeWidth={1} />
        {/* Person marker (consistent team count preserved) */}
        <circle cx={px} cy={py - 12} r={6.5} fill="#B9DCCE" />
        <path d={`M${px - 8} ${py + 4} C${px - 5} ${py - 4}, ${px + 5} ${py - 4}, ${px + 8} ${py + 4}`} fill="#B9DCCE" />
        {withArtifacts && (
          <g>
            {/* Expanded software interfaces & delivered outcomes around unchanged headcount */}
            <rect x={px + 12} y={py - 28} width={28} height={18} rx={3} fill="#FFFFFF" stroke="#176B61" strokeWidth={1.2} />
            <line x1={px + 16} y1={py - 21} x2={px + 34} y2={py - 21} stroke="#176B61" strokeWidth={2} />
            <line x1={px + 16} y1={py - 15} x2={px + 29} y2={py - 15} stroke="#B9DCCE" strokeWidth={2} />
          </g>
        )}
      </g>
    );
  });
}

/** P8.1 — Panoramic 1,200 x 430 Isometric Editorial Illustration. */
export function DeliveryShiftVisual() {
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div className="ek-k-viewport--desktop-only">
        <svg
          viewBox="0 0 1200 410"
          width="100%"
          role="img"
          aria-label="Panoramic isometric illustration showing six operational specialists at workstations on the left extending their capabilities with reusable procedures on the right to deliver broader enterprise workloads with the same team"
          style={{
            maxWidth: 1200,
            marginInline: "auto",
            display: "block",
            background: "linear-gradient(180deg, #F3F1EB 0%, #E3EDE7 100%)",
            borderRadius: 12,
            border: "1px solid #D1DCD5",
          }}
        >
          {/* Left third: Organized human workforce (6 people & isometric workstations) */}
          <text x={190} y={42} textAnchor="middle" fill="#102F29" fontSize={14} fontWeight={700}>
            6 Specialists · Core Operations
          </text>
          {renderIsoWorkstations(LEFT_ISO, false)}
          <text x={190} y={376} textAnchor="middle" fill="#52645A" fontSize={13.5}>
            Human judgment &amp; domain discipline
          </text>

          {/* Center third: Flowing operating procedures & reusable business knowledge */}
          <path d="M 355 195 C 430 195, 450 165, 515 165" fill="none" stroke="#176B61" strokeWidth={2.2} />
          <path d="M 355 215 C 430 215, 450 245, 515 245" fill="none" stroke="#176B61" strokeWidth={2.2} />

          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${520}, ${112 + i * 68})`}>
              <rect x={0} y={0} width={160} height={52} rx={7} fill="#0D2622" stroke="#176B61" strokeWidth={1.3} />
              <text x={14} y={23} fill="#B9DCCE" fontSize={13} fontWeight={700}>
                {["Operating SOPs", "Policy Constraints", "Verified Checks"][i]}
              </text>
              <text x={14} y={41} fill="#FFFFFF" fontSize={12.5}>
                Reusable capability
              </text>
            </g>
          ))}

          <path d="M 685 165 C 745 165, 765 195, 818 195" fill="none" stroke="#176B61" strokeWidth={2.2} />
          <path d="M 685 245 C 745 245, 765 215, 818 215" fill="none" stroke="#176B61" strokeWidth={2.2} />

          {/* Right third: Exact same 6 people supported by software interfaces & expanded delivered work */}
          <text x={985} y={42} textAnchor="middle" fill="#176B61" fontSize={14} fontWeight={700}>
            6 Specialists + Software, Conversation &amp; Systems
          </text>
          {renderIsoWorkstations(RIGHT_ISO, true)}
          <text x={985} y={376} textAnchor="middle" fill="#102F29" fontSize={13.5} fontWeight={650}>
            Broader multi-domain capacity without shrinking teams
          </text>
        </svg>
      </div>

      {/* Mobile Vertical Composition */}
      <div className="ek-k-mobile-view">
        <div className="ek-k-mobile-stack">
          <div className="ek-k-mobile-node">
            <strong>Established Specialist Workforce</strong>
            <span>Disciplined delivery teams anchored in domain rigor.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Reusable Procedures &amp; Context</strong>
            <span>Knowledge flows alongside live conversations, software and checks.</span>
          </div>
          <div className="ek-k-mobile-node">
            <strong>Expanded Enterprise Output</strong>
            <span>Teams take on greater volume and complexity while keeping governance intact.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
