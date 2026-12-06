"use client";

import { useState } from "react";
import { PulseHeroScene, type PulseSuiteId } from "./PulseHeroScene";
import { PulseSuiteExplorer } from "./PulseSuiteExplorer";
import { PulseRolePerspectives } from "./PulseRolePerspectives";
import { PulseDecisionLab } from "./PulseDecisionLab";

export function PulsePageClient() {
  const [activeSuite, setActiveSuite] = useState<PulseSuiteId>("plan");

  return (
    <div className="ed-pulse-detail">
      <PulseHeroScene onSelectSuite={setActiveSuite} />
      <PulseSuiteExplorer activeSuite={activeSuite} onChangeSuite={setActiveSuite} />
      <PulseRolePerspectives />
      <PulseDecisionLab />
    </div>
  );
}
