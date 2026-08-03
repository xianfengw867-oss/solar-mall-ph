
// /src/types/generator.ts

/**
 * @fileoverview 根据【环境封锁应对】指令，所有涉及 Products 和 ProposedSchemes 的数据结构在此手动硬编码声明。
 * This file contains all TypeScript interfaces for the Solar Generator module,
 * ensuring decoupling from the main backend entities for independent frontend development and testing.
 */

// ---------------------------------------------------------------------------
// --- Base & Mock Primitives (模拟后端实体)
// ---------------------------------------------------------------------------

/**
 * 模拟的物料/产品接口 (Simplified from `Product` collection)
 * 用于物料清单和价格计算
 */
export interface MockProduct {
  id: string;
  sku: string;
  name: string;
  category: 'PV_MODULE' | 'INVERTER' | 'BATTERY' | 'MOUNTING_KIT' | 'ACCESSORY';
  specifications: Record<string, string | number>; // e.g., { wattage: 550, voltage: 48 }
  sourcingPrice: number; // 代采价 (Sourcing Price)
  currency: 'PHP';
  image?: string; // Optional image URL for display
}

/**
 * 模拟的方案接口 (Simplified from `ProposedScheme` collection)
 * 用于最终保存方案
 */
export interface MockProposedScheme {
  id: string;
  name: string;
  status: "draft" | "saved" | "ordered";
  customer: string; // user ID
  scenario: "RESIDENTIAL" | "COMMERCIAL";
  region: string; // e.g., "Cebu"
  roofArea?: number;
  avgBill: number;
  system: {
    pvCapacityKWp: number;
    batteryCapacityKWh: number;
    inverterCapacityKW: number;
    annualProductionKWh: number;
  };
  financials: {
    totalCost: number;
    annualSavings: number;
    paybackYears: number;
    lcoe: number;
  };
  billOfMaterials: Array<{ product: MockProduct; quantity: number }>;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// --- Generator Specific Types (生成器内部使用的类型)
// ---------------------------------------------------------------------------

/**
 * 步骤2：负载估算器中的电器选项
 */
export interface Appliance {
  id: string;
  name: string;
  icon: string; // e.g., 'aircon.svg'
  peakPowerW: number; // 峰值功率 (瓦)
  avgDailyUseHours?: number; // 平均每日使用小时 (可选，用于更精确计算)
}

/**
 * 物料清单中的项目
 */
export interface BOMItem {
  product: MockProduct;
  quantity: number;
  subtotal: number;
}

/**
 * 费用项目 (安装费、运费等)
 */
export interface FeeItem {
  name: string;
  amount: number;
  description?: string;
}

// ---------------------------------------------------------------------------
// --- Zustand Store State & Actions (状态管理)
// ---------------------------------------------------------------------------

/**
 * 用户在引导式表单中输入的原始状态
 */
export interface GeneratorUserInput {
  locale: 'en' | 'fil';
  step: number; // 当前步骤
  scenario: 'RESIDENTIAL' | 'COMMERCIAL';
  region: string; // 所在地区, e.g., 'Metro Manila'
  avgMonthlyBill: number; // 月均电费
  roofArea?: number; // 屋顶面积 (可选)
  useLoadEstimator: boolean; // 是否使用智能估算模式
  selectedAppliances: Record<string, number>; // e.g., { 'aircon_1.5hp': 2 }
  dailyConsumptionKWh: number; // 日均用电量 (手动输入或根据电器估算)
  peakLoadKW: number; // 峰值负载 (手动输入或根据电器估算)
  autonomyDays: number; // 储能系统自持天数
  systemType: "GRID_TIED" | "HYBRID" | "OFF_GRID"; // [新增] 系统类型
  dailyEVCharge: number; // [新增] 每日电动汽车充电量 (kWh)
  numChargers: number; // [新增] 电动汽车充电器数量
  customBOM?: BOMItem[]; // 用户手动修改后的物料清单
  hasCustomBOM?: boolean; // 是否有过用户替换
  isSchemeGenerated: boolean; // 是否已生成方案并进入结果页
}

/**
 * 根据用户输入计算得出的派生状态
 */
export interface GeneratorDerivedState {
  // System Configuration
  pvCapacityKWp: number; // 光伏系统装机容量 (kWp)
  numberOfPanels: number;
  batteryCapacityKWh: number; // 电池储能容量 (kWh)
  inverterCapacityKW: number; // 逆变器建议容量 (kW)

  // Financial Analysis
  annualProductionKWh: number; // 预估年发电量 (kWh)
  annualSavingsPHP: number; // 预估年节省电费 (PHP)
  paybackYears: number | null; // 投资回收期 (年)
  lcoe: number | null; // 度电成本 (PHP/kWh)

  // Bill of Materials
  mainMaterials: BOMItem[];
  auxiliaryPackage: BOMItem | null; // 辅材包作为一个整体
  installationFee: FeeItem;

  // Totals
  materialsSubtotal: number;
  totalSystemCost: number;

  // Status
  isCalculating: boolean;
  error: string | null;
}

/**
 * Zustand Store 的完整接口定义
 */
export type GeneratorStore = GeneratorUserInput & {
  derived: GeneratorDerivedState;
  // Actions
  setInput: <K extends keyof GeneratorUserInput>(key: K, value: GeneratorUserInput[K]) => void;
  setAppliances: (applianceId: string, quantity: number) => void;
  recalculate: () => void; // 触发计算的函数
  generateScheme: () => void; // 切换到结果页
  updateMaterialInBOM: (oldProductId: string, newProduct: MockProduct) => void;
  goToNextStep: () => void;
  goToPrevStep: () => void;
  setLocale: (locale: 'en' | 'fil') => void;
};
