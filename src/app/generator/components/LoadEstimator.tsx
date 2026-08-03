
// /src/app/generator/components/LoadEstimator.tsx
"use client";

import React from 'react';
import { useGeneratorStore } from '@/store/useGeneratorStore';
import type { Appliance } from '@/types/generator';

export const MOCK_APPLIANCES: Appliance[] = [
    { id: 'ref', name: 'Refrigerator', icon: '❄️', peakPowerW: 800 },
    { id: 'ac-1hp', name: 'Aircon (1.0 HP)', icon: '💨', peakPowerW: 1200 },
    { id: 'ac-1.5hp', name: 'Aircon (1.5 HP)', icon: '💨', peakPowerW: 1800 },
    { id: 'tv', name: 'Television', icon: '📺', peakPowerW: 200 },
    { id: 'washing-machine', name: 'Washing Machine', icon: '🧼', peakPowerW: 1000 },
    { id: 'lights', name: 'LED Lights (10x)', icon: '💡', peakPowerW: 100 },
    { id: 'e-fan', name: 'Electric Fan', icon: '🌬️', peakPowerW: 150 },
    { id: 'rice-cooker', name: 'Rice Cooker', icon: '🍚', peakPowerW: 1000 },
];

const ApplianceCard = ({ appliance }: { appliance: Appliance }) => {
    const { selectedAppliances, setAppliances } = useGeneratorStore();
    const quantity = selectedAppliances[appliance.id] || 0;

    return (
        <div className="flex flex-col items-center justify-between rounded-lg bg-slate-800 p-3 text-center">
            <div className="text-3xl">{appliance.icon}</div>
            <p className="my-1 text-sm font-medium">{appliance.name}</p>
            <p className="text-xs text-slate-400">{appliance.peakPowerW}W</p>
            <div className="mt-2 flex items-center gap-2">
                <button onClick={() => setAppliances(appliance.id, Math.max(0, quantity - 1))} className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-700">-</button>
                <span className="w-4 text-center font-bold">{quantity}</span>
                <button onClick={() => setAppliances(appliance.id, quantity + 1)} className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-600">+</button>
            </div>
        </div>
    );
}

export const LoadEstimator = () => {
  return (
    <div>
        <p className='text-sm text-slate-400 mb-4'>Select the appliances you use to get a more accurate load estimation.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {MOCK_APPLIANCES.map(appliance => (
                <ApplianceCard key={appliance.id} appliance={appliance} />
            ))}
        </div>
    </div>
  );
};
