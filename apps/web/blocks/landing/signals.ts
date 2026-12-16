// Synthetic operating assumptions. The rate on each route includes oversight.
// This is a cost comparison, not a projection of realized savings.
export const cases = 1200;
export const specialist = 300;
export const eligible = 600;
export const pending = 60;
export const rates = { human: 10, assisted: 6, autonomous: 2 };

export function planFor(agents: number) {
  const assisted = cases - specialist - agents;
  const cost =
    specialist * rates.human +
    assisted * rates.assisted +
    agents * rates.autonomous;
  return {
    assisted,
    cost,
    submitted: cost / cases,
    verified: cost / (cases - pending),
  };
}

export const money = (cost: number) => "$" + cost.toLocaleString("en-US");
export const methods = [
  {
    name: "People",
    title: "Human judgment",
    copy: "A specialist resolves an exception. Their demonstration and the written procedure give the next team a starting point.",
  },
  {
    name: "AI assistance",
    title: "Assisted work",
    copy: "An operator takes a call in another language. Live translation, accent adaptation and clearer audio help both sides understand the decision.",
  },
  {
    name: "Agent teams",
    title: "Autonomous work",
    copy: "One agent reads a claim and its photos. Another checks the policy in a browser. A specialist takes over if the evidence conflicts.",
  },
];
export const pulseViews = [
  {
    name: "Sense",
    caption: "One operating picture",
    labels: ["Demand", "Capacity", "Quality"],
    copy: "A surge in one market draws specialists away from another. Follow the pressure across time zones to spot the next deadline at risk.",
  },
  {
    name: "Simulate",
    caption: "Alternative futures",
    labels: ["Redeploy", "Train", "Automate"],
    copy: "Reassign a team, develop a skill or delegate to agents. Compare the effect on service, quality and cost before changing a single shift.",
  },
  {
    name: "Adapt",
    caption: "Outcome feedback",
    labels: ["Plan", "Actual", "Variance"],
    copy: "Follow a decision into delivery. Compare the forecast with verified results, then use the gap to change staffing, coaching or automation.",
  },
];
export const driveViews = [
  {
    name: "Learn",
    caption: "A reusable skill",
    labels: ["Demonstration", "Policy", "Judgment"],
    copy: "Capture the judgment behind a decision. Pair a demonstration with policy to create a skill another team can reuse.",
  },
  {
    name: "Orchestrate",
    caption: "Coordinated agents",
    labels: ["Voice", "Computer", "API"],
    copy: "One agent speaks with a customer in their language. Others read a form, navigate a browser and update records through an API.",
  },
  {
    name: "Verify",
    caption: "Proof of completion",
    labels: ["Authority", "Action", "Evidence"],
    copy: "Escalate exceptions to the right person. Check the result against the original request and retain proof from the destination system.",
  },
];
