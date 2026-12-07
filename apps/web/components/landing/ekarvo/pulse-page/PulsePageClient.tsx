"use client";

import { useState } from "react";
import type { PulseSuiteId } from "./PulseHeroScene";
import { PulseCaseHero } from "../product-pages/ProductCaseHero";
import { PulseSuiteExplorer } from "./PulseSuiteExplorer";
import { PulseRolePerspectives } from "./PulseRolePerspectives";
import { PulseDecisionLab } from "./PulseDecisionLab";

export function PulsePageClient() {
  const [activeSuite, setActiveSuite] = useState<PulseSuiteId>("plan");

  return (
    <div className="ed-pulse-detail">
      <PulseCaseHero activeSuite={activeSuite} onSelectSuite={setActiveSuite} />
      <PulseSuiteExplorer activeSuite={activeSuite} onChangeSuite={setActiveSuite} />
      <PulseRolePerspectives />
      <PulseDecisionLab />
    </div>
  );
}
