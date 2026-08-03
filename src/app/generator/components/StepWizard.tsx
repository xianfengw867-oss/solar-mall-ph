/*
* @file: /src/app/generator/components/StepWizard.tsx
* @version: V2 - Fixed
* @description: 全面移除 next-intl，回归基于 Zustand 的 locale 状态管理。
*/

"use client";

import React from "react";
import { useGeneratorStore } from "@/store/useGeneratorStore";
import { AnimatePresence, motion } from "framer-motion";
import { Philippineregions } from "@/data/ph-solar-data";
import { LoadEstimator } from "./LoadEstimator";
import type { GeneratorUserInput } from "@/types/generator";

// Translations Dictionary
const t = (locale: "en" | "fil", key: string) => {
  const translations: Record<string, Record<string, string>> = {
    en: {
      step1_title: "Step 1: Location & Bill",
      scenario: "Scenario",
      residential: "Residential",
      commercial: "Commercial",
      region: "Select your Region",
      avg_bill: "Average Monthly Electric Bill (PHP)",
      step2_title: "Step 2: Energy Consumption",
      smart_estimator: "Smart Estimator Mode",
      daily_consumption: "Average Daily Consumption (kWh)",
      peak_load: "Estimated Peak Load (kW)",
      have_ev: "I have an Electric Vehicle",
      how_many_evs: "How many EVs?",
      daily_ev_charge: "Total Daily EV Charging (kWh)",
      step3_title: "Step 3: System Preferences",
      system_type: "System Type",
      grid_tied: "Grid-Tied",
      grid_tied_desc: "Sell excess energy back to the grid.",
      hybrid: "Hybrid",
      hybrid_desc: "Store energy in batteries for backup & self-use.",
      off_grid: "Off-Grid",
      off_grid_desc: "Complete energy independence.",
      battery_autonomy: "Battery Autonomy (Days)",
      autonomy_desc: "How many days should your battery last without sun?",
      step4_title: "Step 4: Roof & Space",
      roof_area: "Available Roof Area (sq. meters)",
      roof_area_desc: "(Optional) Helps us recommend a more accurate system size.",
      step5_title: "Step 5: Review & Confirm",
      review_summary: "Please review your selections before generating the final proposal.",
      reco_pv: "Recommended PV Size",
      reco_battery: "Recommended Battery",
      total_cost: "Estimated Total Cost",
      back: "Back",
      next: "Next",
      generate_scheme: "Generate Full Scheme",
    },
    fil: {
      step1_title: "Hakbang 1: Lokasyon at Bayarin",
      scenario: "Sitwasyon",
      residential: "Residensyal",
      commercial: "Komersyal",
      region: "Piliin ang iyong Rehiyon",
      avg_bill: "Karaniwang Buwanang Bayarin sa Kuryente (PHP)",
      step2_title: "Hakbang 2: Pagkonsumo ng Enerhiya",
      smart_estimator: "Smart Estimator Mode",
      daily_consumption: "Karaniwang Arawang Pagkonsumo (kWh)",
      peak_load: "Tinatayang Peak Load (kW)",
      have_ev: "Mayroon akong Electric Vehicle",
      how_many_evs: "Ilang EV mayroon ka?",
      daily_ev_charge: "Kabuuang Arawang EV Charging (kWh)",
      step3_title: "Hakbang 3: Mga Kagustuhan sa Sistema",
      system_type: "Uri ng Sistema",
      grid_tied: "Grid-Tied",
      grid_tied_desc: "Ipagbili ang sobrang enerhiya pabalik sa grid.",
      hybrid: "Hybrid",
      hybrid_desc: "Mag-imbak ng enerhiya sa mga baterya para sa backup at pansariling paggamit.",
      off_grid: "Off-Grid",
      off_grid_desc: "Kumpletong kalayaan sa enerhiya.",
      battery_autonomy: "Autonomiya ng Baterya (Araw)",
      autonomy_desc: "Ilang araw dapat tumagal ang iyong baterya nang walang araw?",
      step4_title: "Hakbang 4: Bubong at Espasyo",
      roof_area: "Magagamit na Lugar ng Bubong (sq. meters)",
      roof_area_desc: "(Opsyonal) Tumutulong sa amin na magrekomenda ng mas tumpak na laki ng sistema.",
      step5_title: "Hakbang 5: Suriin at Kumpirmahin",
      review_summary: "Paki-suri ang iyong mga napili bago gawin ang pinal na proposal.",
      reco_pv: "Inirerekomendang Laki ng PV",
      reco_battery: "Inirerekomendang Baterya",
      total_cost: "Tinatayang Kabuuang Gastos",
      back: "Bumalik",
      next: "Susunod",
      generate_scheme: "Gawin ang Buong Eskema",
    },
  };
  return translations[locale][key] || key;
};

// Generic UI Components
const Label = (props: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className="block font-semibold text-slate-700 mb-2" {...props} />
);
const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
<input
    className="w-full p-3 lg:p-4 text-base text-slate-800 border border-slate-300 bg-white rounded-xl shadow-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all"
    {...props}
  />
);
const Select = (props: React.SelectHTMLAttributes<HTMLSelectElement>) => (
<select
    className="w-full p-3 lg:p-4 text-base text-slate-800 border border-slate-300 bg-white rounded-xl shadow-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all"
    {...props}
  />
);

// Step Components
const Step1Component = () => {
  const { locale, scenario, region, avgMonthlyBill, setInput } = useGeneratorStore();
  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="scenario">{t(locale, "scenario")}</Label>
<div className="mt-1 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
  <button onClick={() => setInput("scenario", "RESIDENTIAL")} className={`px-4 py-2 rounded-lg font-semibold transition-all text-sm ${scenario === "RESIDENTIAL" ? "bg-blue-600 text-white shadow-md" : "bg-slate-200 text-slate-600"}`}>{t(locale, "residential")}</button>
  <button onClick={() => setInput("scenario", "COMMERCIAL")} className={`px-4 py-2 rounded-lg font-semibold transition-all text-sm ${scenario === "COMMERCIAL" ? "bg-blue-600 text-white shadow-md" : "bg-slate-200 text-slate-600"}`}>{t(locale, "commercial")}</button>
</div>
      </div>
      <div>
        <Label htmlFor="region">{t(locale, "region")}</Label>
        <Select id="region" value={region} onChange={(e) => setInput("region", e.target.value)}>
          {Philippineregions.map((r) => (<option key={r} value={r}>{r}</option>))}
        </Select>
      </div>
      <div>
        <Label htmlFor="avgMonthlyBill">{t(locale, "avg_bill")}</Label>
<div className="relative">
    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">PHP</span>
    <Input id="avgMonthlyBill" type="number" value={avgMonthlyBill} onChange={(e) => setInput("avgMonthlyBill", Number(e.target.value))} placeholder="e.g., 5000" className="pl-12" />
</div>
      </div>
    </div>
  );
};

const Step2Component = () => {
  const { locale, useLoadEstimator, dailyConsumptionKWh, peakLoadKW, numChargers, dailyEVCharge, setInput } = useGeneratorStore();
  const hasEV = numChargers > 0;

  const handleEVToggle = () => {
    if (hasEV) {
      setInput("numChargers", 0);
      setInput("dailyEVCharge", 0);
    } else {
      setInput("numChargers", 1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-lg bg-slate-800/50 p-3">
        <Label htmlFor="useLoadEstimator" className="font-bold text-white">{t(locale, "smart_estimator")}</Label>
        <button 
          onClick={() => setInput("useLoadEstimator", !useLoadEstimator)} 
          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out transform lg:scale-100 scale-125 ${useLoadEstimator ? "bg-orange-600" : "bg-slate-700"}`}
        >
          <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${useLoadEstimator ? "translate-x-5" : "translate-x-0"}`} />
        </button>
      </div>

      {useLoadEstimator ? (
        <LoadEstimator />
      ) : (
        <div className="space-y-4">
          <div><Label htmlFor="dailyConsumptionKWh">{t(locale, "daily_consumption")}</Label><Input id="dailyConsumptionKWh" type="number" value={dailyConsumptionKWh} onChange={(e) => setInput("dailyConsumptionKWh", Number(e.target.value))} placeholder="e.g., 30"/></div>
          <div><Label htmlFor="peakLoadKW">{t(locale, "peak_load")}</Label><Input id="peakLoadKW" type="number" value={peakLoadKW} onChange={(e) => setInput("peakLoadKW", Number(e.target.value))} placeholder="e.g., 3"/></div>
        </div>
      )}
      
      <div className="flex items-center justify-between rounded-lg bg-slate-800/50 p-3 mt-4">
        <Label htmlFor="hasEV" className="font-bold text-white">{t(locale, "have_ev")}</Label>
        <button 
          onClick={handleEVToggle} 
          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${hasEV ? "bg-orange-600" : "bg-slate-700"}`}
        >
          <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${hasEV ? "translate-x-5" : "translate-x-0"}`} />
        </button>
      </div>
      {hasEV && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-4 pl-4 border-l-2 border-orange-500 overflow-hidden">
          <div><Label>{t(locale, "how_many_evs")}</Label><Input type="number" value={numChargers} onChange={e => setInput("numChargers", Number(e.target.value))} /></div>
          <div><Label>{t(locale, "daily_ev_charge")}</Label><Input type="number" value={dailyEVCharge} onChange={e => setInput("dailyEVCharge", Number(e.target.value))} /></div>
        </motion.div>
      )}
    </div>
  );
};

const SystemTypeCard = ({ type, title, description }: { type: GeneratorUserInput["systemType"], title: string, description: string}) => {
  const { systemType, setInput } = useGeneratorStore();
  const isSelected = systemType === type;
  return (
    <button 
      onClick={() => setInput("systemType", type)} 
      className={`p-4 rounded-lg text-left border-2 transition-all ${isSelected ? "border-orange-500 bg-orange-500/10" : "border-slate-700 bg-slate-800/50"}`}
    >
      <p className="font-bold text-white">{title}</p>
      <p className="text-xs text-slate-400 mt-1">{description}</p>
    </button>
  );
};

const Step3Component = () => {
  const { locale, autonomyDays, setInput } = useGeneratorStore();
  return (
    <div className="space-y-6">
      <div>
        <Label>{t(locale, "system_type")}</Label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2">
          <SystemTypeCard type="GRID_TIED" title={t(locale, "grid_tied")} description={t(locale, "grid_tied_desc")} />
          <SystemTypeCard type="HYBRID" title={t(locale, "hybrid")} description={t(locale, "hybrid_desc")} />
          <SystemTypeCard type="OFF_GRID" title={t(locale, "off_grid")} description={t(locale, "off_grid_desc")} />
        </div>
      </div>
      <div>
        <Label htmlFor="autonomyDays">{t(locale, "battery_autonomy")}</Label>
        <p className="text-xs text-slate-400 mb-2">{t(locale, "autonomy_desc")}</p>
        <Input id="autonomyDays" type="number" value={autonomyDays} onChange={(e) => setInput("autonomyDays", Number(e.target.value))} placeholder="e.g., 1" />
      </div>
    </div>
  );
};

const Step4Component = () => {
  const { locale, roofArea, setInput } = useGeneratorStore();
  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="roofArea">{t(locale, "roof_area")}</Label>
        <p className="text-xs text-slate-400 mb-2">{t(locale, "roof_area_desc")}</p>
        <Input id="roofArea" type="number" value={roofArea || ""} onChange={(e) => setInput("roofArea", e.target.value ? Number(e.target.value) : undefined)} placeholder="e.g., 50" />
      </div>
    </div>
  );
};

const SummaryItem = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex justify-between items-center border-b border-slate-100 last:border-0 pb-2 mb-2">
    <dt className="text-sm text-slate-600">{label}</dt>
    <dd className="text-base font-semibold text-slate-900">{value}</dd>
  </div>
);

const Step5Component = () => {
  const store = useGeneratorStore();
  const { locale } = store;
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300">{t(locale, "review_summary")}</p>
<dl className="rounded-lg bg-white/70 p-4 space-y-0">
        <SummaryItem label={t(locale, "region")} value={store.region} />
        <SummaryItem label={t(locale, "system_type")} value={store.systemType} />
        <SummaryItem label={t(locale, "daily_consumption")} value={`${(store.dailyConsumptionKWh + store.dailyEVCharge).toFixed(1)} kWh`} />
        <SummaryItem label={t(locale, "reco_pv")} value={`${store.derived.pvCapacityKWp.toFixed(2)} kWp`} />
        <SummaryItem label={t(locale, "reco_battery")} value={`${store.derived.batteryCapacityKWh.toFixed(1)} kWh`} />
        <SummaryItem label={t(locale, "total_cost")} value={`PHP ${store.derived.totalSystemCost.toLocaleString()}`} />
      </dl>
    </div>
  );
};


const Step = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -20 }}
    transition={{ duration: 0.3, ease: "easeInOut" }}
    className="w-full"
  >
    <h2 className="mb-6 text-2xl font-bold text-orange-400">{title}</h2>
    <div className="space-y-4">{children}</div>
  </motion.div>
);

export const StepWizard = () => {
  const { locale, step, goToNextStep, goToPrevStep, generateScheme, isSchemeGenerated } = useGeneratorStore();

  const handleNextClick = () => {
    if (step === 5) {
      generateScheme();   // 触发生成方案并切换页面
    } else {
      goToNextStep();
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1: return <Step title={t(locale, "step1_title")}><Step1Component /></Step>;
      case 2: return <Step title={t(locale, "step2_title")}><Step2Component /></Step>;
      case 3: return <Step title={t(locale, "step3_title")}><Step3Component /></Step>;
      case 4: return <Step title={t(locale, "step4_title")}><Step4Component /></Step>;
      case 5: return <Step title={t(locale, "step5_title")}><Step5Component /></Step>;
      default: return <Step title="Welcome">Unknown Step</Step>;
    }
  };

  // 如果已经生成方案，则不渲染 Wizard（由 page.tsx 控制切换）
  if (isSchemeGenerated) return null;

  return (
<div className="flex h-full flex-col justify-between p-2 sm:p-6">
      <AnimatePresence mode="wait">
        <div key={step} className="flex-1">{renderStep()}</div>
      </AnimatePresence>

      <div className="mt-6 flex justify-between">
<button 
  onClick={goToPrevStep} 
  disabled={step === 1} 
  className="px-8 py-3 bg-slate-200 text-slate-700 rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all font-bold disabled:opacity-50"
>
  {t(locale, "back")}
</button>
<button 
  onClick={handleNextClick} 
  className="px-8 py-3 bg-[#f97316] text-white rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all font-bold"
>
  {step === 5 ? t(locale, "generate_scheme") : t(locale, "next")}
</button>
      </div>
    </div>
  );
};