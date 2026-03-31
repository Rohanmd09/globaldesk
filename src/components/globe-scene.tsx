"use client";

import dynamic from "next/dynamic";
import type { GlobeMethods, GlobeProps } from "react-globe.gl";
import countriesTopology from "world-atlas/countries-110m.json";
import { feature } from "topojson-client";
import { startTransition, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";

import { useGlobalDeskStore } from "@/store/use-globaldesk-store";
import type { CountryMetrics, FlowLink } from "@/types/globaldesk";

const Globe = dynamic(() => import("react-globe.gl"), { ssr: false }) as React.ComponentType<
  GlobeProps & { ref?: MutableRefObject<GlobeMethods | undefined> }
>;

type TopologyObject = {
  geometries: unknown[];
};

type WorldAtlasTopology = {
  objects: {
    countries: TopologyObject;
  };
};

type GlobePolygon = {
  type: string;
  geometry: unknown;
  properties: {
    iso3: string | null;
    hasData: boolean;
  };
};

const COUNTRY_ID_TO_ISO3: Record<string, string> = {
  "036": "AUS",
  "076": "BRA",
  "156": "CHN",
  "276": "DEU",
  "356": "IND",
  "392": "JPN",
  "710": "ZAF",
  "840": "USA",
};

function layerColor(metric: CountryMetrics, activeLayer: "gdp" | "inflation" | "risk") {
  if (activeLayer === "inflation") {
    return metric.inflation > 4.5 ? "#ff5f57" : "#f4d35e";
  }

  if (activeLayer === "risk") {
    return metric.riskScore > 65 ? "#ff5f57" : metric.riskScore > 50 ? "#ff9f1c" : "#7cffb2";
  }

  return metric.gdp > 10 ? "#7cffb2" : metric.gdp > 3 ? "#5bc0eb" : "#f4d35e";
}

function spikeHeight(metric: CountryMetrics, activeLayer: "gdp" | "inflation" | "risk") {
  if (activeLayer === "inflation") {
    return 0.12 + metric.inflation / 14;
  }

  if (activeLayer === "risk") {
    return 0.16 + metric.riskScore / 150;
  }

  return 0.1 + metric.gdp / 22;
}

function useContainerWidth() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!ref.current) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width);
    });

    observer.observe(ref.current);
    setWidth(ref.current.getBoundingClientRect().width);

    return () => observer.disconnect();
  }, []);

  return { ref, width };
}

export function GlobeScene({
  countries,
  flows,
}: {
  countries: CountryMetrics[];
  flows: FlowLink[];
}) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const { ref, width } = useContainerWidth();

  const activeLayer = useGlobalDeskStore((state) => state.activeLayer);
  const hoveredCountryCode = useGlobalDeskStore((state) => state.hoveredCountryCode);
  const selectedCountryCodes = useGlobalDeskStore((state) => state.selectedCountryCodes);
  const setHoveredCountryCode = useGlobalDeskStore((state) => state.setHoveredCountryCode);
  const toggleSelectedCountryCode = useGlobalDeskStore(
    (state) => state.toggleSelectedCountryCode,
  );

  const countriesByCode = useMemo(
    () => new Map(countries.map((country) => [country.code, country])),
    [countries],
  );

  const polygonData = useMemo(() => {
    const topology = countriesTopology as WorldAtlasTopology;
    const geoJson = feature(topology as never, topology.objects.countries as never) as unknown as {
      features: Array<{ id: string | number; geometry: unknown; type: string }>;
    };

    return geoJson.features.map((countryFeature) => {
      const iso3 =
        COUNTRY_ID_TO_ISO3[String(countryFeature.id).padStart(3, "0")] ?? null;

      return {
        type: countryFeature.type,
        geometry: countryFeature.geometry,
        properties: {
          iso3,
          hasData: iso3 !== null && countriesByCode.has(iso3),
        },
      } satisfies GlobePolygon;
    });
  }, [countriesByCode]);

  const pointData = useMemo(
    () =>
      countries.map((country) => ({
        ...country,
        color: layerColor(country, activeLayer),
        altitude: spikeHeight(country, activeLayer),
      })),
    [activeLayer, countries],
  );

  const arcData = useMemo(
    () =>
      flows
        .map((flow) => {
          const from = countriesByCode.get(flow.from);
          const to = countriesByCode.get(flow.to);

          if (!from || !to) {
            return null;
          }

          return {
            ...flow,
            startLat: from.lat,
            startLng: from.lon,
            endLat: to.lat,
            endLng: to.lon,
          };
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null),
    [countriesByCode, flows],
  );

  const hoveredCountry =
    (hoveredCountryCode ? countriesByCode.get(hoveredCountryCode) : null) ?? null;

  useEffect(() => {
    const globe = globeRef.current;

    if (!globe) {
      return;
    }

    const controls = globe.controls?.();
    if (controls) {
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.45;
      controls.enablePan = false;
      controls.minDistance = 150;
      controls.maxDistance = 320;
    }

    globe.pointOfView?.({ lat: 18, lng: 8, altitude: 2.15 }, 0);
  }, []);

  return (
    <div
      ref={ref}
      className="relative h-[560px] w-full overflow-hidden border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(89,248,232,0.14),_transparent_35%),linear-gradient(180deg,#020406_0%,#05070a_100%)]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.28)_60%,rgba(0,0,0,0.78)_100%)]" />
      <div className="absolute left-4 top-4 z-10 flex gap-2 text-[11px] uppercase tracking-[0.28em] text-white/60">
        <span>Country mesh</span>
        <span className="text-[#59f8e8]">Hover to inspect</span>
      </div>

      {width > 0 ? (
        <Globe
          ref={globeRef}
          width={width}
          height={560}
          backgroundColor="rgba(0,0,0,0)"
          animateIn
          waitForGlobeReady
          showGlobe
          showAtmosphere
          atmosphereColor="#59f8e8"
          atmosphereAltitude={0.16}
          polygonsData={polygonData}
          polygonCapColor={(polygon) => {
            const currentPolygon = polygon as GlobePolygon;
            const iso3 = currentPolygon.properties.iso3;
            const country = iso3 ? countriesByCode.get(iso3) : null;

            if (!country) {
              return "rgba(15, 20, 28, 0.92)";
            }

            if (hoveredCountryCode === iso3) {
              return "rgba(255,255,255,0.92)";
            }

            if (iso3 && selectedCountryCodes.includes(iso3)) {
              return "rgba(89,248,232,0.82)";
            }

            return `${layerColor(country, activeLayer)}cc`;
          }}
          polygonSideColor={(polygon) =>
            (polygon as GlobePolygon).properties.hasData
              ? "rgba(89,248,232,0.18)"
              : "rgba(255,255,255,0.04)"
          }
          polygonStrokeColor={(polygon) =>
            (polygon as GlobePolygon).properties.hasData
              ? "rgba(255,255,255,0.18)"
              : "rgba(255,255,255,0.05)"
          }
          polygonAltitude={(polygon) => {
            const iso3 = (polygon as GlobePolygon).properties.iso3;

            if (!iso3 || !countriesByCode.has(iso3)) {
              return 0.003;
            }

            if (hoveredCountryCode === iso3) {
              return 0.028;
            }

            if (selectedCountryCodes.includes(iso3)) {
              return 0.018;
            }

            return 0.008;
          }}
          polygonsTransitionDuration={220}
          polygonCapCurvatureResolution={8}
          pointsData={pointData}
          pointLat="lat"
          pointLng="lon"
          pointColor="color"
          pointAltitude="altitude"
          pointRadius={0.3}
          pointResolution={12}
          pointsMerge={false}
          pointsTransitionDuration={200}
          arcsData={arcData}
          arcStartLat="startLat"
          arcStartLng="startLng"
          arcEndLat="endLat"
          arcEndLng="endLng"
          arcColor={() => ["#59f8e8", "#7cffb2"]}
          arcAltitude={(arc) => 0.14 + (arc as { intensity: number }).intensity * 0.18}
          arcStroke={(arc) => 0.45 + (arc as { intensity: number }).intensity * 0.55}
          arcDashLength={0.45}
          arcDashGap={0.25}
          arcDashAnimateTime={2400}
          arcCurveResolution={48}
          labelsData={hoveredCountry ? [hoveredCountry] : []}
          labelLat="lat"
          labelLng="lon"
          labelText="name"
          labelAltitude={0.24}
          labelSize={1.2}
          labelDotRadius={0.18}
          labelColor={() => "#ffffff"}
          labelResolution={3}
          labelIncludeDot
          onPolygonHover={(polygon) => {
            const currentPolygon = polygon as GlobePolygon | null;
            startTransition(() => {
              setHoveredCountryCode(
                currentPolygon?.properties.iso3 &&
                  countriesByCode.has(currentPolygon.properties.iso3)
                  ? currentPolygon.properties.iso3
                  : null,
              );
            });
          }}
          onPolygonClick={(polygon) => {
            const iso3 = (polygon as GlobePolygon).properties.iso3;

            if (!iso3 || !countriesByCode.has(iso3)) {
              return;
            }

            startTransition(() => {
              toggleSelectedCountryCode(iso3);
            });
          }}
        />
      ) : null}

      <div className="pointer-events-none absolute bottom-4 left-4 z-10 max-w-[320px] border border-white/10 bg-black/80 p-4 backdrop-blur-sm">
        {hoveredCountry ? (
          <>
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#59f8e8]">Hover target</p>
            <p className="mt-2 text-2xl font-semibold uppercase tracking-[0.08em] text-white">
              {hoveredCountry.name}
            </p>
            <p className="mt-2 text-sm leading-6 text-white/65">
              Click to {selectedCountryCodes.includes(hoveredCountry.code) ? "remove" : "select"}{" "}
              this country and load its live macro profile in the side panels.
            </p>
            <div className="mt-4 flex gap-3 text-xs uppercase tracking-[0.22em] text-white/45">
              <span>GDP {hoveredCountry.gdp.toFixed(1)}T</span>
              <span>Inflation {hoveredCountry.inflation.toFixed(1)}%</span>
            </div>
          </>
        ) : (
          <>
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#59f8e8]">Globe controls</p>
            <p className="mt-2 text-sm leading-6 text-white/65">
              Drag to rotate, scroll to zoom, hover a highlighted country to preview it, then click to
              select and compare.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
