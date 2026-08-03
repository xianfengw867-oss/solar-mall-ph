
// /src/app/generator/components/RealTimePreviewPanel.tsx
"use client";

import React, { useEffect, useRef } from "react";
import { useGeneratorStore } from "@/store/useGeneratorStore";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { motion, useMotionValue, useSpring, animate } from "framer-motion";
import { Sun, Battery, Wallet, PanelTop, Zap } from "lucide-react";

// --- Mock Data for Chart ---
const mockHourlyData = [
  { hour: "12a", load: 0.5, pv: 0 }, { hour: "3a", load: 0.4, pv: 0 },
  { hour: "6a", load: 1.2, pv: 0.1 }, { hour: "9a", load: 0.9, pv: 2.5 },
  { hour: "12p", load: 0.8, pv: 4.5 }, { hour: "3p", load: 0.9, pv: 3.5 },
  { hour: "6p", load: 2.5, pv: 0.2 }, { hour: "9p", load: 1.5, pv: 0 },
];

const AnimatedNumber = ({ value }: { value: number }) => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const from = parseFloat(node.textContent || "0");

    const controls = animate(from, value, {
      duration: 0.8,
      ease: "easeOut",
      onUpdate(latest: number) {
        node.textContent = latest.toLocaleString(undefined, {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        });
      },
    });

    return () => controls.stop();
  }, [value]);

  return <span ref={ref} />; 
};

const MetricCard = ({ icon: Icon, label, value, unit, placeholder }: { icon: React.ElementType, label: string, value: number, unit: string, placeholder: string }) => (
  <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100 text-slate-800 flex flex-col justify-between">
    <div className="flex items-center text-slate-500">
      <Icon className="w-5 h-5" />
      <span className="ml-2 text-sm font-semibold">{label}</span>
    </div>
    <div className="text-right">
      <p className="text-3xl font-bold text-slate-900">
        {placeholder !== '--' ? <AnimatedNumber value={value} /> : <span className="text-slate-400">--</span>}
      </p>
      <p className="text-sm text-slate-500 -mt-1">{unit}</p>
    </div>
  </div>
);


export const RealTimePreviewPanel = () => {
  const store = useGeneratorStore();
const { derived, step } = store;
  const showResults = step >= 5;

  // Minimalist progress bar for mobile
  const ProgressBar = () => (
    <div className="w-full bg-slate-200 rounded-full h-2.5 dark:bg-slate-700 lg:hidden">
      <div className="bg-orange-500 h-2.5 rounded-full" style={{ width: `${(step / 5) * 100}%` }}></div>
    </div>
  );

  return (
    <div className={`h-full rounded-lg bg-transparent p-6 transition-opacity ${derived.isCalculating ? "opacity-60" : "opacity-100"}`}>
      <ProgressBar />
      <div className="hidden lg:grid grid-cols-3 grid-rows-2 gap-3">
<MetricCard icon={Sun} label="PV System Size" value={derived.pvCapacityKWp} unit="kWp" placeholder={showResults ? String(derived.pvCapacityKWp) : '--'} />
        <MetricCard icon={PanelTop} label="Panels" value={derived.numberOfPanels} unit="pcs" placeholder={showResults ? String(derived.numberOfPanels) : '--'} />
        <MetricCard icon={Battery} label="Battery Storage" value={derived.batteryCapacityKWh} unit="kWh" placeholder={showResults ? String(derived.batteryCapacityKWh) : '--'} />
        <MetricCard icon={Wallet} label="Payback Period" value={derived.paybackYears || 0} unit="Years" placeholder={showResults ? String(derived.paybackYears || 0) : '--'} />
        <MetricCard icon={Wallet} label="Annual Savings" value={derived.annualSavingsPHP} unit="PHP" placeholder={showResults ? String(derived.annualSavingsPHP) : '--'} />
        <MetricCard icon={Wallet} label="Total Cost" value={derived.totalSystemCost} unit="PHP" placeholder={showResults ? String(derived.totalSystemCost) : '--'} />
      </div>

      <div className="mt-4 w-full h-40 min-h-40 hidden lg:block">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={mockHourlyData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
            <defs>
                <linearGradient id="colorPv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#fb923c" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#fb923c" stopOpacity={0}/>
                </linearGradient>
                 <linearGradient id="colorLoad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                </linearGradient>
            </defs>
            <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "1px solid #334155" }} />
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="hour" stroke="#94a3b8" fontSize={10} />
            <YAxis stroke="#94a3b8" fontSize={10} />
            <Area type="monotone" dataKey="pv" name="PV Generation" stroke="#fb923c" fill="url(#colorPv)" />
            <Area type="monotone" dataKey="load" name="Your Load" stroke="#38bdf8" fill="url(#colorLoad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
