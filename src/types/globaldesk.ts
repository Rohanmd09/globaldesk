export type Severity = "critical" | "elevated" | "stable";

export type CountryMetrics = {
  code: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  gdp: number;
  gdpGrowth: number;
  imfGrowthForecast: number | null;
  inflation: number;
  interestRate: number;
  debtToGdp: number;
  currencyPerformance: number;
  tradeVolume: number;
  capitalFlows: number;
  riskScore: number;
  strengthScore: number;
  growthScore: number;
  sentiment: number;
  headline: string;
  alert: string;
  severity: Severity;
  dataYear: string;
};

export type FlowLink = {
  from: string;
  to: string;
  intensity: number;
  label: string;
};

export type GlobalDeskData = {
  countries: CountryMetrics[];
  flows: FlowLink[];
  sources: string[];
  generatedAt: string;
  generatedAtLabel: string;
  mode: "live" | "fallback";
};
