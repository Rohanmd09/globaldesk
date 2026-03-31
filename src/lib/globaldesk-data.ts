import { countryMetrics as fallbackCountries } from "@/data/mock-country-metrics";
import { flowLinks } from "@/data/flow-links";
import type { CountryMetrics, GlobalDeskData, Severity } from "@/types/globaldesk";

type CountryBase = Pick<CountryMetrics, "code" | "name" | "region" | "lat" | "lon">;

type WorldBankEntry = {
  countryiso3code: string;
  date: string;
  value: number | null;
};

type ImfGrowthResponse = {
  values?: Record<string, Record<string, Record<string, number>>>;
};

const WORLD_BANK_BASE = "https://api.worldbank.org/v2";
const IMF_BASE = "https://www.imf.org/external/datamapper/api/v1";

const countries: CountryBase[] = fallbackCountries.map(
  ({ code, name, region, lat, lon }) => ({ code, name, region, lat, lon }),
);

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits = 1) {
  return Number(value.toFixed(digits));
}

function formatGeneratedAt(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(iso));
}

function severityFromRisk(riskScore: number): Severity {
  if (riskScore >= 67) {
    return "critical";
  }

  if (riskScore >= 50) {
    return "elevated";
  }

  return "stable";
}

function sentimentFromMetrics(inflation: number, gdpGrowth: number, currencyPerformance: number) {
  const raw = gdpGrowth * 0.08 + currencyPerformance * 0.06 - inflation * 0.04;
  return round(clamp(raw, -0.9, 0.9), 2);
}

function strengthScore(gdp: number, gdpGrowth: number, tradeVolume: number, capitalFlows: number) {
  const gdpScale = clamp((Math.log10(Math.max(gdp, 0.05)) / 1.6) * 45, 0, 45);
  const growthScale = clamp(gdpGrowth * 4.5, 0, 28);
  const opennessScale = clamp(tradeVolume / 4, 0, 15);
  const flowScale = clamp(capitalFlows * 6, 0, 12);
  return Math.round(clamp(gdpScale + growthScale + opennessScale + flowScale, 8, 98));
}

function riskScore(inflation: number, debtToGdp: number, interestRate: number, currencyPerformance: number) {
  const inflationRisk = clamp(inflation * 5, 0, 30);
  const debtRisk = clamp(debtToGdp / 5, 0, 35);
  const rateRisk = clamp(interestRate * 2.5, 0, 20);
  const fxRisk = clamp(Math.max(-currencyPerformance, 0) * 5, 0, 15);
  return Math.round(clamp(inflationRisk + debtRisk + rateRisk + fxRisk, 10, 98));
}

function growthScore(gdpGrowth: number, imfGrowthForecast: number | null, capitalFlows: number) {
  const actual = clamp(gdpGrowth * 8, 0, 55);
  const forecast = clamp((imfGrowthForecast ?? gdpGrowth) * 5, 0, 33);
  const flows = clamp(capitalFlows * 6, 0, 12);
  return Math.round(clamp(actual + forecast + flows, 8, 96));
}

function latestNonNull(entries: WorldBankEntry[], code: string) {
  return entries.find((entry) => entry.countryiso3code === code && entry.value !== null) ?? null;
}

function latestTwoNonNull(entries: WorldBankEntry[], code: string) {
  return entries.filter((entry) => entry.countryiso3code === code && entry.value !== null).slice(0, 2);
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "*",
      "Accept-Language": "en-US,en;q=0.9",
      "User-Agent": "GlobalDesk/0.1",
      ...(init?.headers ?? {}),
    },
    next: { revalidate: 900 },
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

async function fetchWorldBankIndicator(indicator: string, mrnev = 1) {
  const codes = countries.map((country) => country.code).join(";");
  const url =
    `${WORLD_BANK_BASE}/country/${codes}/indicator/${indicator}` +
    `?format=json&mrnev=${mrnev}&per_page=400`;
  const payload = await fetchJson<[unknown, WorldBankEntry[]]>(url);
  return Array.isArray(payload[1]) ? payload[1] : [];
}

async function fetchImfGrowthForecast() {
  const year = new Date().getUTCFullYear();
  const periods = [year - 1, year, year + 1].join(",");
  const path = countries.map((country) => country.code).join("/");
  const url = `${IMF_BASE}/NGDP_RPCH/${path}?periods=${periods}`;
  const payload = await fetchJson<ImfGrowthResponse>(url);
  const values = payload.values?.NGDP_RPCH ?? {};

  return new Map(
    Object.entries(values).map(([code, series]) => {
      const sortedYears = Object.keys(series).sort().reverse();
      const latestYear = sortedYears.find((entryYear) => typeof series[entryYear] === "number");
      return [code, latestYear ? Number(series[latestYear]) : null] as const;
    }),
  );
}

function deriveHeadline(country: CountryMetrics) {
  if (country.imfGrowthForecast !== null && country.imfGrowthForecast > country.gdpGrowth) {
    return `IMF-style growth expectations are running ahead of the latest World Bank actual print for ${country.name}.`;
  }

  if (country.riskScore >= 67) {
    return `${country.name} is flashing a high-risk macro mix driven by inflation, debt, or currency stress.`;
  }

  if (country.growthScore >= 75) {
    return `${country.name} is screening as a higher-conviction growth market in the current snapshot.`;
  }

  return `${country.name} is showing a mixed macro profile with moderate expansion and selective pressure points.`;
}

function deriveAlert(country: CountryMetrics) {
  if (country.debtToGdp >= 100) {
    return "Debt levels remain a persistent watchpoint versus the current growth path.";
  }

  if (country.inflation >= 5) {
    return "Inflation pressure remains elevated and could tighten financing conditions.";
  }

  if (country.currencyPerformance <= -2) {
    return "Currency weakness is amplifying external vulnerability across the current cycle.";
  }

  return "No acute anomaly is dominant, but the system continues to monitor cross-market shifts.";
}

function liveCountryMetric(
  base: CountryBase,
  series: {
    gdp: WorldBankEntry[];
    gdpGrowth: WorldBankEntry[];
    inflation: WorldBankEntry[];
    interestRate: WorldBankEntry[];
    debtToGdp: WorldBankEntry[];
    tradeVolume: WorldBankEntry[];
    capitalFlows: WorldBankEntry[];
    exchangeRate: WorldBankEntry[];
  },
  imfGrowth: Map<string, number | null>,
): CountryMetrics {
  const fallback = fallbackCountries.find((country) => country.code === base.code);

  if (!fallback) {
    throw new Error(`Missing fallback country for ${base.code}`);
  }

  const gdpEntry = latestNonNull(series.gdp, base.code);
  const growthEntry = latestNonNull(series.gdpGrowth, base.code);
  const inflationEntry = latestNonNull(series.inflation, base.code);
  const interestEntry = latestNonNull(series.interestRate, base.code);
  const debtEntry = latestNonNull(series.debtToGdp, base.code);
  const tradeEntry = latestNonNull(series.tradeVolume, base.code);
  const flowEntry = latestNonNull(series.capitalFlows, base.code);
  const fxEntries = latestTwoNonNull(series.exchangeRate, base.code);

  const gdp = gdpEntry?.value ? round(gdpEntry.value / 1_000_000_000_000, 1) : fallback.gdp;
  const gdpGrowth = growthEntry?.value ?? fallback.gdpGrowth;
  const imfGrowthForecast = imfGrowth.get(base.code) ?? fallback.imfGrowthForecast;
  const inflation = inflationEntry?.value ?? fallback.inflation;
  const interestRate = interestEntry?.value ?? fallback.interestRate;
  const debtToGdp = debtEntry?.value ?? fallback.debtToGdp;
  const tradeVolume = tradeEntry?.value ?? fallback.tradeVolume;
  const capitalFlows = flowEntry?.value ?? fallback.capitalFlows;
  const currencyPerformance =
    fxEntries.length === 2 && fxEntries[0].value && fxEntries[1].value
      ? round(((fxEntries[1].value - fxEntries[0].value) / fxEntries[1].value) * 100, 1)
      : fallback.currencyPerformance;

  const computedStrength = strengthScore(gdp, gdpGrowth, tradeVolume, capitalFlows);
  const computedRisk = riskScore(inflation, debtToGdp, interestRate, currencyPerformance);
  const computedGrowth = growthScore(gdpGrowth, imfGrowthForecast, capitalFlows);
  const sentiment = sentimentFromMetrics(inflation, gdpGrowth, currencyPerformance);

  const country: CountryMetrics = {
    ...base,
    gdp,
    gdpGrowth: round(gdpGrowth, 1),
    imfGrowthForecast: imfGrowthForecast === null ? null : round(imfGrowthForecast, 1),
    inflation: round(inflation, 1),
    interestRate: round(interestRate, 2),
    debtToGdp: round(debtToGdp, 1),
    currencyPerformance,
    tradeVolume: round(tradeVolume, 1),
    capitalFlows: round(capitalFlows, 1),
    strengthScore: computedStrength,
    riskScore: computedRisk,
    growthScore: computedGrowth,
    sentiment,
    headline: "",
    alert: "",
    severity: severityFromRisk(computedRisk),
    dataYear: gdpEntry?.date ?? growthEntry?.date ?? fallback.dataYear,
  };

  return {
    ...country,
    headline: deriveHeadline(country),
    alert: deriveAlert(country),
  };
}

export async function getGlobalDeskData(): Promise<GlobalDeskData> {
  const generatedAt = new Date().toISOString();

  try {
    const [
      gdp,
      gdpGrowth,
      inflation,
      interestRate,
      debtToGdp,
      tradeVolume,
      capitalFlows,
      exchangeRate,
      imfGrowth,
    ] = await Promise.all([
      fetchWorldBankIndicator("NY.GDP.MKTP.CD"),
      fetchWorldBankIndicator("NY.GDP.MKTP.KD.ZG"),
      fetchWorldBankIndicator("FP.CPI.TOTL.ZG"),
      fetchWorldBankIndicator("FR.INR.LEND"),
      fetchWorldBankIndicator("GC.DOD.TOTL.GD.ZS"),
      fetchWorldBankIndicator("NE.TRD.GNFS.ZS"),
      fetchWorldBankIndicator("BX.KLT.DINV.WD.GD.ZS"),
      fetchWorldBankIndicator("PA.NUS.FCRF", 2),
      fetchImfGrowthForecast().catch(() => new Map<string, number | null>()),
    ]);

    return {
      countries: countries.map((country) =>
        liveCountryMetric(
          country,
          {
            gdp,
            gdpGrowth,
            inflation,
            interestRate,
            debtToGdp,
            tradeVolume,
            capitalFlows,
            exchangeRate,
          },
          imfGrowth,
        ),
      ),
      flows: flowLinks,
      sources: [
        "World Bank Indicators API",
        "IMF DataMapper API (growth forecast overlay when reachable)",
      ],
      generatedAt,
      generatedAtLabel: formatGeneratedAt(generatedAt),
      mode: "live",
    };
  } catch {
    return {
      countries: fallbackCountries,
      flows: flowLinks,
      sources: ["Fallback local dataset"],
      generatedAt,
      generatedAtLabel: formatGeneratedAt(generatedAt),
      mode: "fallback",
    };
  }
}
