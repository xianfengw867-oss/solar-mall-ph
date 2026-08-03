
// /src/store/useGeneratorStore.ts
"use client";

import { create, StateCreator } from "zustand";
import { persist } from "zustand/middleware";
import type {
  GeneratorStore,
  GeneratorUserInput,
  GeneratorDerivedState,
  BOMItem,
  MockProduct,
} from "@/types/generator";
import { calculateSolarScheme, createErrorState } from "@/utils/solar-calculator";
import { MOCK_APPLIANCES } from "@/app/generator/components/LoadEstimator";

function debounce<T extends (...args: any[]) => void>(func: T, waitFor: number) {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>): void => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), waitFor);
  };
}

const initialUserInput: GeneratorUserInput = {
  locale: 'en',
  step: 1,
  scenario: "RESIDENTIAL",
  region: "Metro Manila",
  avgMonthlyBill: 0,
  useLoadEstimator: false,
  selectedAppliances: {},
  dailyConsumptionKWh: 30,
  peakLoadKW: 3,
  autonomyDays: 1,
  systemType: "HYBRID",
  dailyEVCharge: 0,
  numChargers: 0,
  customBOM: undefined,
  hasCustomBOM: false,
  isSchemeGenerated: false,
};

const initialDerivedState: GeneratorDerivedState = {
  ...createErrorState("Initial state. Please provide inputs."),
  isCalculating: false,
};

const storeCreator: StateCreator<GeneratorStore> = (set, get) => {
  const debouncedRecalculate = debounce(async () => {
    set({ derived: { ...get().derived, isCalculating: true } });
    try {
      const baseUrl = typeof window === 'undefined' ? 'http://192.168.1.9:3000' : '';
      const res = await fetch(`${baseUrl}/api/generator/config`);
      if (!res.ok) throw new Error("Failed to fetch fee config");
      const feeConfig = await res.json();

      const results = calculateSolarScheme(get(), feeConfig);
      
      if (!get().hasCustomBOM) {
        set({ 
          customBOM: [...results.mainMaterials, results.auxiliaryPackage].filter(item => item !== null) as BOMItem[],
        });
      }
      set({ derived: { ...results, isCalculating: false } });
    } catch (error) {
      console.error(error);
set({ derived: { ...createErrorState((error as Error).message), isCalculating: false } });
    }
  }, 200);

  return {
    ...initialUserInput,
    derived: initialDerivedState,
    recalculate: debouncedRecalculate,

    setInput: <K extends keyof GeneratorUserInput>(key: K, value: GeneratorUserInput[K]) => {
      const isSystemInput = !["step", "isSchemeGenerated", "useLoadEstimator"].includes(key as string);
      set({ [key]: value } as Pick<GeneratorUserInput, K>);
      if (isSystemInput) {
        set({ hasCustomBOM: false, customBOM: undefined });
        get().recalculate();
      }
    },

    setAppliances: (applianceId: string, quantity: number) => {
      const currentAppliances = get().selectedAppliances;
      const newAppliances = { ...currentAppliances, [applianceId]: quantity };
      if (quantity <= 0) delete newAppliances[applianceId];
      
      let totalPeakLoadW = 0;
      for (const id in newAppliances) {
        const appliance = MOCK_APPLIANCES.find((a) => a.id === id);
        if (appliance) totalPeakLoadW += appliance.peakPowerW * newAppliances[id];
      }
      const newPeakLoadKW = totalPeakLoadW / 1000;
      const newDailyConsumptionKWh = newPeakLoadKW * 4;

      set({
        selectedAppliances: newAppliances,
        peakLoadKW: newPeakLoadKW,
        dailyConsumptionKWh: newDailyConsumptionKWh,
        hasCustomBOM: false, 
        customBOM: undefined,
      });
      get().recalculate();
    },

    updateMaterialInBOM: (oldProductId: string, newProduct: MockProduct) => {
        const currentBOM = get().customBOM || [...get().derived.mainMaterials, get().derived.auxiliaryPackage].filter(Boolean) as BOMItem[];
        const newBOM = currentBOM.map((item: BOMItem) => {
            if (item.product.id === oldProductId) {
                return { 
                    ...item, 
                    product: newProduct, 
                    subtotal: newProduct.sourcingPrice * item.quantity 
                };
            }
            return item;
        });
        set({ customBOM: newBOM, hasCustomBOM: true });
        get().recalculate();
    },

    generateScheme: () => set({ isSchemeGenerated: true }),
    goToNextStep: () => set((state) => ({ step: Math.min(5, state.step + 1) })),
    goToPrevStep: () => set((state) => ({ step: Math.max(1, state.step - 1) })),
    setLocale: (locale: 'en' | 'fil') => set({ locale }),
  };
};

import { PersistStorage, StorageValue } from 'zustand/middleware';

const storage: PersistStorage<GeneratorStore> = {
  getItem: (name) => {
    if (typeof window === 'undefined') {
      return null;
    }
    const str = localStorage.getItem(name);
    if (!str) return null;
    const { state } = JSON.parse(str);
    return {
      state: {
        ...state,
        step: 1,
        derived: initialDerivedState,
        isSchemeGenerated: false,
      } as GeneratorStore,
      version: 0,
    };
  },
  setItem: (name, newValue) => {
    if (typeof window === 'undefined') {
      return;
    }
    const str = JSON.stringify({
      state: newValue.state,
      version: newValue.version,
    });
    localStorage.setItem(name, str);
  },
  removeItem: (name) => {
    if (typeof window === 'undefined') {
      return;
    }
    localStorage.removeItem(name);
  },
};

export const useGeneratorStore = create<GeneratorStore>()(
  persist(storeCreator, {
    name: "solar-generator-storage",
    storage,
  })
);

// Initial calculation on load
useGeneratorStore.getState().recalculate();
