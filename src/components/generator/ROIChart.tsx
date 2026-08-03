
'use client';

import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';

interface ROIChartProps {
  totalCost: number;
  annualSavings: number;
  paybackYears: number | null;
}

export const ROIChart = ({ totalCost, annualSavings, paybackYears }: ROIChartProps) => {
  if (annualSavings <= 0 || !paybackYears) {
    return (
      <div className="flex items-center justify-center h-64 rounded-lg bg-slate-700/50">
        <p className="text-slate-400">ROI chart not available.</p>
      </div>
    );
  }

  const chartData = Array.from({ length: 26 }, (_, i) => {
    const year = i;
    const cumulativeSavings = year * annualSavings - totalCost;
    return { year: `Y${year}`, 'Cumulative Savings': cumulativeSavings };
  });

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
            <defs>
                <linearGradient id="colorROI" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
            </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="year" stroke="#94a3b8" fontSize={10} />
          <YAxis 
            stroke="#94a3b8" 
            fontSize={10} 
            tickFormatter={(value) => `₱${(value / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', color: '#cbd5e1' }}
            formatter={(value: number) => [`₱${value.toLocaleString()}`, 'Savings']}
          />
          <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" />
          {paybackYears && (
              <ReferenceLine x={`Y${Math.floor(paybackYears)}`} stroke="#f97316" strokeDasharray="3 3" label={{ value: `Payback: ${paybackYears.toFixed(1)}y`, fill: '#f97316', position: 'insideTop' }} />
          )}
          <Area type="monotone" dataKey="Cumulative Savings" stroke="#10b981" fill="url(#colorROI)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
