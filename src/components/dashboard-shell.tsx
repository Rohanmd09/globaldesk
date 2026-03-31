"use client";

import { useGlobalDeskStore } from "@/store/use-globaldesk-store";
import type { CountryMetrics, GlobalDeskData } from "@/types/globaldesk";

import { GlobeScene } from "./globe-scene";

const layerOptions = [
  { key: "gdp", label: "Macro spikes" },
  { key: "inflation", label: "Inflation map" },
  { key: "risk", label: "Risk lens" },
] as const;

function metricTone(value: number, positiveThreshold: number, warningThreshold: number) {
  if (value >= positiveThreshold) {
    return "text-[#7cffb2]";
  }

  if (value >= warningThreshold) {
    return "text-[#f4d35e]";
  }

  return "text-[#ff5f57]";
}

function compareCountries(selectedCountries: CountryMetrics[]) {
  if (selectedCountries.length === 0) {
    return "Select up to three countries on the globe to open comparison mode.";
  }

  if (selectedCountries.length === 1) {
    return `Focus locked on ${selectedCountries[0].name}. Add another region to expose relative deltas and ranked scoring.`;
  }

  const bestGrowth = [...selectedCountries].sort((a, b) => b.growthScore - a.growthScore)[0];
  const highestRisk = [...selectedCountries].sort((a, b) => b.riskScore - a.riskScore)[0];

  return `${bestGrowth.name} leads the growth outlook, while ${highestRisk.name} carries the heaviest risk burden across the active selection.`;
}

export function DashboardShell({ data }: { data: GlobalDeskData }) {
  const activeLayer = useGlobalDeskStore((state) => state.activeLayer);
  const hoveredCountryCode = useGlobalDeskStore((state) => state.hoveredCountryCode);
  const selectedCountryCodes = useGlobalDeskStore((state) => state.selectedCountryCodes);
  const setActiveLayer = useGlobalDeskStore((state) => state.setActiveLayer);
  const countryMetrics = data.countries;
  const flowLinks = data.flows;

  const focusCountry =
    countryMetrics.find((country) => country.code === hoveredCountryCode) ??
    countryMetrics.find((country) => country.code === selectedCountryCodes.at(-1)) ??
    countryMetrics[0];

  const selectedCountries = countryMetrics.filter((country) =>
    selectedCountryCodes.includes(country.code),
  );

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#040404_0%,#090d11_100%)] text-white">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-4 px-4 py-4 lg:px-6">
        <section className="grid gap-4 xl:grid-cols-[1.55fr_0.9fr]">
          <div className="border border-white/10 bg-black/70">
            <div className="flex flex-col gap-4 border-b border-white/10 px-5 py-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.35em] text-[#59f8e8]">
                  GlobalDesk / immersive macro intelligence
                </p>
                <h1 className="mt-3 max-w-3xl text-4xl font-semibold uppercase tracking-[0.08em] text-white lg:text-6xl">
                  The world as a live financial interface.
                </h1>
              </div>
              <div className="grid gap-2 text-right text-sm text-white/60">
                <span>Data refresh cadence: 15 min</span>
                <span>Mode: {data.mode === "live" ? "live official feeds" : "fallback local snapshot"}</span>
                <span>Engine: Next.js + React Three Fiber + Zustand</span>
              </div>
            </div>
            <div className="grid gap-4 p-4 lg:grid-cols-[1fr_280px]">
              <GlobeScene countries={countryMetrics} flows={flowLinks} />
              <aside className="flex flex-col gap-4">
                <section className="border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-[11px] uppercase tracking-[0.3em] text-white/45">
                    Active layer
                  </p>
                  <div className="mt-4 grid gap-2">
                    {layerOptions.map((option) => (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => setActiveLayer(option.key)}
                        className={`flex items-center justify-between border px-3 py-3 text-left text-sm uppercase tracking-[0.18em] transition ${
                          activeLayer === option.key
                            ? "border-[#59f8e8] bg-[#59f8e8]/10 text-white"
                            : "border-white/10 bg-black text-white/60 hover:border-white/30 hover:text-white"
                        }`}
                      >
                        <span>{option.label}</span>
                        <span>{activeLayer === option.key ? "Live" : "Standby"}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-[11px] uppercase tracking-[0.3em] text-white/45">
                    Focus region
                  </p>
                  <div className="mt-4 flex items-end justify-between gap-4">
                    <div>
                      <p className="text-2xl font-semibold uppercase tracking-[0.08em]">
                        {focusCountry.name}
                      </p>
                      <p className="text-sm uppercase tracking-[0.18em] text-white/45">
                        {focusCountry.region}
                      </p>
                    </div>
                    <span
                      className={`border px-2 py-1 text-[11px] uppercase tracking-[0.26em] ${
                        focusCountry.severity === "critical"
                          ? "border-[#ff5f57] text-[#ff5f57]"
                          : focusCountry.severity === "elevated"
                            ? "border-[#f4d35e] text-[#f4d35e]"
                            : "border-[#7cffb2] text-[#7cffb2]"
                      }`}
                    >
                      {focusCountry.severity}
                    </span>
                  </div>
                  <p className="mt-4 border-l-2 border-[#59f8e8] pl-3 text-sm leading-7 text-white/72">
                    {focusCountry.headline}
                  </p>
                  <p className="mt-3 text-sm leading-7 text-white/55">{focusCountry.alert}</p>
                  <p className="mt-4 text-xs uppercase tracking-[0.22em] text-white/35">
                    Data year {focusCountry.dataYear}
                  </p>
                </section>
              </aside>
            </div>
          </div>

          <section className="grid gap-4">
            <div className="border border-white/10 bg-white/[0.03] p-5">
              <p className="text-[11px] uppercase tracking-[0.3em] text-white/45">
                Country intelligence
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="border border-white/10 bg-black p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-white/45">GDP</p>
                  <p className="mt-3 text-4xl font-semibold">
                    {focusCountry.gdp.toFixed(1)}
                    <span className="ml-2 text-base text-white/45">USD T</span>
                  </p>
                </div>
                <div className="border border-white/10 bg-black p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-white/45">Inflation</p>
                  <p className="mt-3 text-4xl font-semibold">
                    {focusCountry.inflation.toFixed(1)}
                    <span className="ml-2 text-base text-white/45">%</span>
                  </p>
                </div>
                <div className="border border-white/10 bg-black p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-white/45">
                    GDP growth
                  </p>
                  <p className="mt-3 text-4xl font-semibold">
                    {focusCountry.gdpGrowth.toFixed(1)}
                    <span className="ml-2 text-base text-white/45">%</span>
                  </p>
                </div>
                <div className="border border-white/10 bg-black p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-white/45">
                    IMF forecast
                  </p>
                  <p className="mt-3 text-4xl font-semibold">
                    {focusCountry.imfGrowthForecast?.toFixed(1) ?? "--"}
                    <span className="ml-2 text-base text-white/45">%</span>
                  </p>
                </div>
                <div className="border border-white/10 bg-black p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-white/45">
                    Strength / Risk
                  </p>
                  <p className="mt-3 text-3xl font-semibold">
                    {focusCountry.strengthScore}
                    <span className="mx-2 text-white/25">/</span>
                    {focusCountry.riskScore}
                  </p>
                </div>
                <div className="border border-white/10 bg-black p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-white/45">FDI inflows</p>
                  <p className="mt-3 text-4xl font-semibold">
                    {focusCountry.capitalFlows.toFixed(1)}
                    <span className="ml-2 text-base text-white/45">% GDP</span>
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3">
                {[
                  ["Growth potential", focusCountry.growthScore, 75, 60],
                  ["Economic strength", focusCountry.strengthScore, 80, 60],
                  ["Risk pressure", 100 - focusCountry.riskScore, 55, 35],
                ].map(([label, score, positiveThreshold, warningThreshold]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between border border-white/10 bg-black px-4 py-3 text-sm uppercase tracking-[0.18em]"
                  >
                    <span className="text-white/58">{label}</span>
                    <span
                      className={metricTone(
                        Number(score),
                        Number(positiveThreshold),
                        Number(warningThreshold),
                      )}
                    >
                      {score}/100
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-white/10 bg-white/[0.03] p-5">
              <p className="text-[11px] uppercase tracking-[0.3em] text-white/45">
                Signal feed
              </p>
              <div className="mt-4 grid gap-3">
                {countryMetrics
                  .slice()
                  .sort((a, b) => b.riskScore - a.riskScore)
                  .slice(0, 4)
                  .map((country) => (
                    <div
                      key={country.code}
                      className="border border-white/10 bg-black px-4 py-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold uppercase tracking-[0.14em]">
                          {country.name}
                        </p>
                        <span className="text-xs uppercase tracking-[0.24em] text-[#59f8e8]">
                          score {country.riskScore}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-white/65">{country.alert}</p>
                    </div>
                  ))}
              </div>
            </div>
          </section>
        </section>

        <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.3em] text-white/45">
                  Comparison engine
                </p>
                <p className="mt-2 text-sm leading-7 text-white/62">
                  {compareCountries(selectedCountries)}
                </p>
              </div>
              <span className="border border-white/10 px-3 py-2 text-xs uppercase tracking-[0.24em] text-white/55">
                {selectedCountries.length} regions
              </span>
            </div>
            <div className="mt-5 overflow-hidden border border-white/10">
              <div className="grid grid-cols-[1.2fr_repeat(5,minmax(0,1fr))] bg-white/[0.04] px-4 py-3 text-[11px] uppercase tracking-[0.24em] text-white/45">
                <span>Region</span>
                <span>Growth</span>
                <span>IMF</span>
                <span>Risk</span>
                <span>Inflation</span>
                <span>Sent.</span>
              </div>
              {selectedCountries.map((country) => (
                <div
                  key={country.code}
                  className="grid grid-cols-[1.2fr_repeat(5,minmax(0,1fr))] border-t border-white/10 px-4 py-4 text-sm uppercase tracking-[0.12em]"
                >
                  <span>{country.name}</span>
                  <span className="text-[#7cffb2]">{country.growthScore}</span>
                  <span>{country.imfGrowthForecast?.toFixed(1) ?? "--"}%</span>
                  <span className="text-[#ff9f1c]">{country.riskScore}</span>
                  <span>{country.inflation.toFixed(1)}%</span>
                  <span className={country.sentiment >= 0 ? "text-[#7cffb2]" : "text-[#ff5f57]"}>
                    {country.sentiment >= 0 ? "+" : ""}
                    {country.sentiment.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between gap-4">
              <p className="text-[11px] uppercase tracking-[0.3em] text-white/45">
                Flow monitor
              </p>
              <span className="text-xs uppercase tracking-[0.24em] text-white/55">
                {flowLinks.length} active channels
              </span>
            </div>
            <div className="mt-5 grid gap-3">
              {flowLinks.map((flow) => (
                <div key={`${flow.from}-${flow.to}`} className="border border-white/10 bg-black px-4 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm uppercase tracking-[0.16em] text-white">
                      {flow.from} to {flow.to}
                    </p>
                    <span className="text-xs uppercase tracking-[0.24em] text-[#59f8e8]">
                      {(flow.intensity * 100).toFixed(0)}%
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-white/58">{flow.label}</p>
                  <div className="mt-3 h-2 border border-white/10 bg-white/5">
                    <div
                      className="h-full bg-[linear-gradient(90deg,#59f8e8_0%,#7cffb2_100%)]"
                      style={{ width: `${flow.intensity * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-6 text-white/40">
              Sources: {data.sources.join(" / ")}. Snapshot generated {data.generatedAtLabel} UTC.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
