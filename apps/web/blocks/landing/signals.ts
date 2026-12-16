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
export const steps = [
  {
    name: "Capture",
    title: "Expert demonstration",
    copy: "A dispatcher demonstrates a reroute. The team turns the recording and its written policy into a reusable procedure.",
  },
  {
    name: "Execute",
    title: "Approval required",
    copy: "A voice agent takes a call. A second agent checks the order on screen and waits for approval before changing the route.",
  },
  {
    name: "Verify",
    title: "Destination confirmed",
    copy: "After approval, the carrier’s record must show the new destination. A successful API call alone leaves the case open.",
  },
];
