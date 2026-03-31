"use client";

import { create } from "zustand";

type GlobeLayer = "gdp" | "inflation" | "risk";

type GlobalDeskState = {
  hoveredCountryCode: string | null;
  selectedCountryCodes: string[];
  activeLayer: GlobeLayer;
  setHoveredCountryCode: (code: string | null) => void;
  toggleSelectedCountryCode: (code: string) => void;
  setActiveLayer: (layer: GlobeLayer) => void;
};

export const useGlobalDeskStore = create<GlobalDeskState>((set) => ({
  hoveredCountryCode: "IND",
  selectedCountryCodes: ["IND", "USA"],
  activeLayer: "gdp",
  setHoveredCountryCode: (code) => set({ hoveredCountryCode: code }),
  toggleSelectedCountryCode: (code) =>
    set((state) => {
      const alreadySelected = state.selectedCountryCodes.includes(code);

      if (alreadySelected) {
        return {
          selectedCountryCodes: state.selectedCountryCodes.filter(
            (selectedCode) => selectedCode !== code,
          ),
        };
      }

      return {
        selectedCountryCodes: [...state.selectedCountryCodes.slice(-2), code],
      };
    }),
  setActiveLayer: (layer) => set({ activeLayer: layer }),
}));
