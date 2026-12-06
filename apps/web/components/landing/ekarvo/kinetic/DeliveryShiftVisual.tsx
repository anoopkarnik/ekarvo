"use client";

import { isoPrism, type IsoConfig } from "./iso";

const LEFT_ISO: IsoConfig = {
  originX: 205,
  originY: 228,
  scaleX: 0.72,
  scaleY: 0.36,
  scaleZ: 1,
};

const RIGHT_ISO: IsoConfig = {
  originX: 1055,
  originY: 228,
  scaleX: 0.72,
  scaleY: 0.36,
  scaleZ: 1,
};

function renderIsoWorkstations(cfg: IsoConfig, withArtifacts: boolean) {
  const desks = [
    { x: -95, y: -48 },
    { x: 0, y: -48 },
    { x: 95, y: -48 },
    { x: -95, y: 48 },
    { x: 0, y: 48 },
    { x: 95, y: 48 },
  ];
  return desks.map((d, idx) => {
    const desk = isoPrism(d.x - 26, d.y - 18, 0, 52, 36, 13, cfg);
    const px = cfg.originX + (d.x - d.y) * cfg.scaleX;
    const py = cfg.originY + (d.x + d.y) * cfg.scaleY - 24;
    return (
      <g key={idx}>
        <polygon points={desk.frontLeft} fill="#14453D" stroke="#0D2622" />
        <polygon points={desk.frontRight} fill="#0D342E" stroke="#0D2622" />
        <polygon points={desk.top} fill={withArtifacts ? "#4D9E8B" : "#1D5E52"} stroke="#B9DCCE" strokeWidth={1} />
        <circle cx={px} cy={py - 11} r={6} fill="#B9DCCE" />
        <path d={`M${px - 7.5} ${py + 4} C${px - 4.5} ${py - 4}, ${px + 4.5} ${py - 4}, ${px + 7.5} ${py + 4}`} fill="#B9DCCE" />
        {withArtifacts && (
          <g>
            {/* Connected software panels, conversation waveforms & document links beside teams */}
            <rect x={px + 11} y={py - 28} width={34} height={22} rx={3} fill="#FFFFFF" stroke="#176B61" strokeWidth={1.2} />
            <line x1={px + 15} y1={py - 21} x2={px + 39} y2={py - 21} stroke="#176B61" strokeWidth={2} />
            <line x1={px + 15} y1={py - 15} x2={px + 33} y2={py - 15} stroke="#4869BB" strokeWidth={1.8} />
            <circle cx={px + 40} cy={py - 11} r={2.3} fill="#176B61" />
          </g>
        )}
      </g>
    );
  });
}

/** P8.1 — Panoramic 1,280 x 430 Isometric Landscape Illustration (continuous ground plane, zero box diagrams). */
export function DeliveryShiftVisual() {
  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div className="ek-k-viewport--desktop-only">
        <svg
          viewBox="0 0 1280 430"
          width="100%"
          role="img"
          aria-label="Panoramic isometric illustration showing delivery teams on the left passing operational procedures along a continuous shared plane into software-supported operations on the right"
          style={{
            maxWidth: 1280,
            marginInline: "auto",
            display: "block",
            background: "linear-gradient(180deg, #F3F1EB 0%, #E2ECE6 100%)",
            borderRadius: 12,
            border: "1px solid #D1DCD5",
          }}
        >
          {/* Continuous Isometric Ground Plane Across All Three Thirds */}
          <polygon
            points="60,248 640,86 1220,248 640,398"
            fill="#EAECE5"
            stroke="#C7D3CC"
            strokeWidth={1.2}
          />
          <polygon
            points="440,218 640,164 840,218 640,276"
            fill="#DCE8E1"
            stroke="#A5BEB2"
            strokeWidth={1}
          />

          {/* Left Third: Enterprise Workforce at Workstations */}
          <text x={205} y={40} textAnchor="middle" fill="#102F29" fontSize={14} fontWeight={700}>
            Enterprise Teams · Domain Rigor
          </text>
          {renderIsoWorkstations(LEFT_ISO, false)}
          <text x={205} y={402} textAnchor="middle" fill="#52645A" fontSize={13.5}>
            Human judgment &amp; established operational knowledge
          </text>

          {/* Center Third: Procedures, Rules & Policies Organizing Along Shared Isometric Knowledge Tracks */}
          <text x={640} y={40} textAnchor="middle" fill="#176B61" fontSize={14} fontWeight={700}>
            Procedures &amp; Policies Organized as Shared Knowledge
          </text>
          {[0, 1, 2].map((track) => {
            const dy = (track - 1) * 34;
            return (
              <g key={track}>
                <path
                  d={`M 365 ${232 + dy * 0.65} C 470 ${232 + dy * 0.65}, 485 ${225 + dy}, 640 ${225 + dy} C 795 ${225 + dy}, 810 ${232 + dy * 0.65}, 905 ${232 + dy * 0.65}`}
                  fill="none"
                  stroke="#176B61"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
                {/* Isometric SOP Strip Along Track */}
                <polygon
                  points={`575,${219 + dy} 695,${202 + dy} 715,${214 + dy} 595,${231 + dy}`}
                  fill="#0D2622"
                  stroke="#B9DCCE"
                  strokeWidth={1}
                />
                <circle cx={640} cy={216 + dy} r={4} fill="#B9DCCE" />
              </g>
            );
          })}
          <text x={640} y={402} textAnchor="middle" fill="#52645A" fontSize={13.5}>
            Operating rules structured once along the workflow
          </text>

          {/* Right Third: Same Workforce Delivering Broader Work Alongside Software, Conversations & System Links */}
          <text x={1055} y={40} textAnchor="middle" fill="#176B61" fontSize={14} fontWeight={700}>
            Same Teams · Expanded Operational Delivery
          </text>
          {renderIsoWorkstations(RIGHT_ISO, true)}
          {/* Ambient Waveform & System Connection Overlay */}
          <path d="M 940 76 Q 970 60 1000 76 T 1060 76 T 1120 76" fill="none" stroke="#176B61" strokeWidth={2} />
          <text x={1055} y={402} textAnchor="middle" fill="#102F29" fontSize={13.5} fontWeight={650}>
            Wider software, document &amp; conversation reach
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
