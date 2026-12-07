"use client";

import { useState } from "react";
import { PulseHeroScene } from "./PulseHeroScene";
import { PulseSuiteExplorer } from "./PulseSuiteExplorer";
import { PulseRolePerspectives } from "./PulseRolePerspectives";
import { PulseDecisionLab } from "./PulseDecisionLab";
import { evaluatePlanningOption, type PlanningOption } from "./planningExample";

export function PulsePageClient() {
  const [selected, setSelected] = useState<PlanningOption>("current");
  const plan = evaluatePlanningOption(selected);

  return (
    <div className="pulse-edit">
      <PulseHeroScene
        capacity={plan.capacity}
        onPreview={() =>
          setSelected(selected === "current" ? "reallocate" : "current")
        }
      />
      <PulseSuiteExplorer />
      <PulseRolePerspectives />
      <PulseDecisionLab plan={plan} onSelect={setSelected} />
    </div>
  );
}
