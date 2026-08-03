
// /src/data/ph-solar-data.ts

/**
 * @fileoverview 菲律宾主要城市及地区的峰值日照小时数 (Peak Sun Hours, PSH) 数据。
 * This data is crucial for calculating the potential energy generation of a solar PV system.
 * Data is an average and can be refined over time.
 * Source: Based on general solar radiation data for the Philippines.
 */

export const RegionSolarDataMap: Record<string, number> = {
  'Metro Manila': 4.6,  // National Capital Region
  'Cebu': 4.8,          // Central Visayas
  'Davao': 4.5,         // Davao Region
  'Baguio': 4.9,        // Cordillera Administrative Region (higher altitude)
  'Iloilo': 4.7,        // Western Visayas
  'Zamboanga': 4.4,     // Zamboanga Peninsula
  'Cagayan de Oro': 4.6, // Northern Mindanao
  'Palawan': 5.0,       // MIMAROPA (excellent sun exposure)
  'Legazpi': 4.3,       // Bicol Region (more cloud cover)
};

/**
 * A list of regions for use in UI dropdowns.
 */
export const Philippineregions = Object.keys(RegionSolarDataMap);
