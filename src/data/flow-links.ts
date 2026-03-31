import type { FlowLink } from "@/types/globaldesk";

export const flowLinks: FlowLink[] = [
  { from: "USA", to: "CHN", intensity: 0.95, label: "trade pressure" },
  { from: "USA", to: "IND", intensity: 0.6, label: "capital rotation" },
  { from: "DEU", to: "CHN", intensity: 0.52, label: "industrial exposure" },
  { from: "CHN", to: "AUS", intensity: 0.68, label: "commodity demand" },
  { from: "BRA", to: "CHN", intensity: 0.58, label: "resource flows" },
  { from: "JPN", to: "USA", intensity: 0.48, label: "yield arbitrage" },
];
