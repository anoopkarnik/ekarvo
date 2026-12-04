"use client";

import PlanningCapacity from "./PlanningCapacity";
import PlanningCommercial from "./PlanningCommercial";
import PlanningForecast from "./PlanningForecast";
import PlanningLaunches from "./PlanningLaunches";

export type PlanningPageProps = {
  organizationId: string;
  accountId: string;
  page: string;
  operatingDate: string;
  from: string;
  through: string;
  portfolio?: boolean;
};

export function PlanningViews(props: PlanningPageProps) {
  const key = `${props.organizationId}:${props.accountId}:${props.page}`;
  switch (props.page) {
    case "forecast":
      return <PlanningForecast key={key} {...props} />;
    case "capacity-planning":
    case "forecast-review":
      return <PlanningCapacity key={key} {...props} />;
    case "pipeline-starts":
      return <PlanningLaunches key={key} {...props} />;
    case "contract-margin":
    case "portfolio-economics":
      return <PlanningCommercial key={key} {...props} />;
    default:
      return null;
  }
}
