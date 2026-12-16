// One illustrative week, shared by the chart, its print and the accessible readout.
export const signals = [
  {
    name: "Delivery",
    values: [93, 94, 96, 95, 98],
    unit: "%",
    label: "on time",
    insight: "More cases met their deadline. What did it take?",
  },
  {
    name: "Quality",
    values: [3, 4, 3, 6, 8],
    unit: "%",
    label: "rework",
    insight: "More cases came back for correction, even as delivery improved.",
  },
  {
    name: "Cost",
    values: [12, 11, 13, 12, 15],
    unit: "$",
    label: "per case",
    insight: "Check where repeat work is absorbing the delivery gain.",
  },
] as const;

export function amount(lens: number, day: number) {
  const { values, unit } = signals[lens]!;
  return unit === "$" ? "$" + values[day] : values[day] + unit;
}

export function heights(lens: number) {
  const { values } = signals[lens]!;
  const low = Math.min(...values);
  const range = Math.max(...values) - low;
  return values.map((value) => (value - low) / range);
}
