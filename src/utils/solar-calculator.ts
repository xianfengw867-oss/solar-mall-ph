
// /src/utils/solar-calculator.ts

/**
 * @fileoverview All calculation logic for the Solar Generator module.
 * Contains pure functions for system sizing, financial analysis, and bill of materials.
 * V2: Implemented advanced Gemini formulas as per GSMP audit.
 */

import { RegionSolarDataMap } from "@/data/ph-solar-data";
import type {
  GeneratorUserInput,
  GeneratorDerivedState,
  MockProduct,
  BOMItem,
  FeeItem,
} from "@/types/generator";

// --- V2 Constants & Assumptions ---
const PV_SIZING_FACTOR = 1.2; // Oversizing factor for PV array
const PANEL_DEGRADATION_FACTOR = 0.95; // Accounts for long-term degradation
const SYSTEM_LOSS_FACTOR = 0.8; // Combined losses (temp, dirt, wiring, etc.)
const INVERTER_EFFICIENCY = 0.95;
const BATTERY_DOD = 0.8; // Depth of Discharge for LiFePO4 batteries
const SYSTEM_LIFESPAN_YEARS = 25;
const OPEX_RATE = 0.01; // Annual O&M cost as a percentage of total system cost
const SALVAGE_VALUE_RATE = 0.05; // Salvage value as a percentage of total cost
const PHP_PER_KWH = 12.0; // Average electricity rate in PHP

// Default Installation Fee Configuration - This is now fetched from an API
// It is passed into the calculateSolarScheme function.

// --- Mock Product Database ---
export const MOCK_PRODUCTS: MockProduct[] = [
  {
    id: "PV-550W",
    sku: "SLR-PV-550",
    name: "Solar Panel 550W",
    category: "PV_MODULE",
    specifications: { wattage: 550 },
    sourcingPrice: 7500,
    currency: "PHP",
  },
  {
    id: "INV-5KW",
    sku: "SLR-INV-5K",
    name: "Hybrid Inverter 5kW",
    category: "INVERTER",
    specifications: { powerKW: 5 },
    sourcingPrice: 45000,
    currency: "PHP",
  },
    {
    id: "INV-10KW",
    sku: "SLR-INV-10K",
    name: "Hybrid Inverter 10kW",
    category: "INVERTER",
    specifications: { powerKW: 10 },
    sourcingPrice: 70000,
    currency: "PHP",
  },
  {
    id: "BAT-5KWH",
    sku: "SLR-BAT-5KWH",
    name: "LiFePO4 Battery Module 5kWh",
    category: "BATTERY",
    specifications: { capacityKWh: 5 },
    sourcingPrice: 80000,
    currency: "PHP",
  },
  {
    id: "AUX-S",
    sku: "SLR-AUX-S",
    name: "Typhoon-Proof Installation Kit (Small, 1-8 Panels)",
    category: "MOUNTING_KIT",
    specifications: { maxPanels: 8 },
    sourcingPrice: 15000,
    currency: "PHP",
  },
  {
    id: "AUX-M",
    sku: "SLR-AUX-M",
    name: "Typhoon-Proof Installation Kit (Medium, 9-16 Panels)",
    category: "MOUNTING_KIT",
    specifications: { maxPanels: 16 },
    sourcingPrice: 25000,
    currency: "PHP",
  },
    {
    id: "AUX-L",
    sku: "SLR-AUX-L",
    name: "Typhoon-Proof Installation Kit (Large, 17+ Panels)",
    category: "MOUNTING_KIT",
    specifications: { maxPanels: 100 },
    sourcingPrice: 40000,
    currency: "PHP",
  },
];

const getProduct = (id: string) => MOCK_PRODUCTS.find((p) => p.id === id)!;

interface FeeConfig {
    baseFee: number;
    feePerPanel: number;
}

export function calculateSolarScheme(
    userInput: GeneratorUserInput, 
    feeConfig: FeeConfig
): Omit<GeneratorDerivedState, "isCalculating"> {
  try {
    const psh = RegionSolarDataMap[userInput.region] || 4.5;
    const totalDailyEnergy = userInput.dailyConsumptionKWh + userInput.dailyEVCharge;

    // 1. System Sizing (V2 Formulas)
    const pvCapacityKWp = (totalDailyEnergy * PV_SIZING_FACTOR) / (psh * SYSTEM_LOSS_FACTOR * PANEL_DEGRADATION_FACTOR);
    
    let batteryCapacityKWh = 0;
    if (userInput.systemType === "HYBRID" || userInput.systemType === "OFF_GRID") {
        batteryCapacityKWh = (totalDailyEnergy * userInput.autonomyDays) / (BATTERY_DOD * INVERTER_EFFICIENCY);
    }

    const panel = getProduct("PV-550W");
    const numberOfPanels = Math.ceil((pvCapacityKWp * 1000) / (panel.specifications.wattage as number));
    const inverterCapacityKW = Math.max(userInput.peakLoadKW, pvCapacityKWp * 0.8);

    // 2. Bill of Materials & Costing
    const { mainMaterials, auxiliaryPackage } = getBillOfMaterials(numberOfPanels, inverterCapacityKW, batteryCapacityKWh);
    const materialsSubtotal = [...mainMaterials, auxiliaryPackage].reduce((sum, item) => sum + (item?.subtotal || 0), 0);

    const installationFee: FeeItem = {
      name: "Installation Fee",
      amount: feeConfig.baseFee + numberOfPanels * feeConfig.feePerPanel,
      description: `Includes base fee and fee for ${numberOfPanels} panels`,
    };

    const totalSystemCost = materialsSubtotal + installationFee.amount;

    // 3. Financial Analysis (V2 Formulas)
    const annualProductionKWh = pvCapacityKWp * psh * 365 * SYSTEM_LOSS_FACTOR;
    const annualSavingsPHP = annualProductionKWh * PHP_PER_KWH;

    const totalLifetimeOpex = totalSystemCost * OPEX_RATE * SYSTEM_LIFESPAN_YEARS;
    const salvageValue = totalSystemCost * SALVAGE_VALUE_RATE;
    const totalLifetimeProduction = annualProductionKWh * SYSTEM_LIFESPAN_YEARS;
    
    const lcoe = totalLifetimeProduction > 0 ? (totalSystemCost + totalLifetimeOpex - salvageValue) / totalLifetimeProduction : null;
    const paybackYears = totalSystemCost > 0 && annualSavingsPHP > 0 ? totalSystemCost / annualSavingsPHP : null;

    return {
      pvCapacityKWp,
      numberOfPanels,
      batteryCapacityKWh,
      inverterCapacityKW,
      annualProductionKWh,
      annualSavingsPHP,
      paybackYears,
      lcoe,
      mainMaterials,
      auxiliaryPackage,
      installationFee,
      materialsSubtotal,
      totalSystemCost,
      error: null,
    };

  } catch (error) {
    console.error("Error in solar calculation:", error);
    return createErrorState((error as Error).message);
  }
}

function getBillOfMaterials(numberOfPanels: number, inverterKW: number, batteryKWh: number) {
  const mainMaterials: BOMItem[] = [];
  const panel = getProduct("PV-550W");
  mainMaterials.push({ product: panel, quantity: numberOfPanels, subtotal: panel.sourcingPrice * numberOfPanels });

  const inverter = inverterKW > 5 ? getProduct("INV-10KW") : getProduct("INV-5KW");
  mainMaterials.push({ product: inverter, quantity: 1, subtotal: inverter.sourcingPrice });

  if (batteryKWh > 0) {
    const battery = getProduct("BAT-5KWH");
    const numBatteries = Math.ceil(batteryKWh / (battery.specifications.capacityKWh as number));
    mainMaterials.push({ product: battery, quantity: numBatteries, subtotal: battery.sourcingPrice * numBatteries });
  }

  let auxProduct;
  if (numberOfPanels <= 8) auxProduct = getProduct("AUX-S");
  else if (numberOfPanels <= 16) auxProduct = getProduct("AUX-M");
  else auxProduct = getProduct("AUX-L");
  
  const auxiliaryPackage: BOMItem = { product: auxProduct, quantity: 1, subtotal: auxProduct.sourcingPrice };

  return { mainMaterials, auxiliaryPackage };
}

export function createErrorState(errorMsg: string): Omit<GeneratorDerivedState, "isCalculating"> {
  const emptyFee: FeeItem = { name: "Installation Fee", amount: 0 };
  return {
    pvCapacityKWp: 0, numberOfPanels: 0, batteryCapacityKWh: 0, inverterCapacityKW: 0,
    annualProductionKWh: 0, annualSavingsPHP: 0, paybackYears: null, lcoe: null,
    mainMaterials: [], auxiliaryPackage: null, installationFee: emptyFee,
    materialsSubtotal: 0, totalSystemCost: 0, error: errorMsg,
  };
}
