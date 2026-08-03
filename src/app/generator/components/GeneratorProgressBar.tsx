
'use client';

import { useGeneratorStore } from '@/store/useGeneratorStore';
import { Check } from 'lucide-react';

const steps = [
  { id: 1, name: 'Location' },
  { id: 2, name: 'Load' },
  { id: 3, name: 'Recommendation' },
  { id: 4, name: 'Customization' },
  { id: 5, name: 'Review' },
];

export const GeneratorProgressBar = () => {
  const currentStep = useGeneratorStore(state => state.step);

  return (
    <nav aria-label="Progress">
      <ol role="list" className="flex items-center">
        {steps.map((step, stepIdx) => (
<li key={step.name} className={`relative flex-1 ${stepIdx !== steps.length - 1 ? 'pr-4 sm:pr-12' : ''}`}>
            {currentStep > step.id ? (
              <>
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="h-0.5 w-full bg-orange-600" />
                </div>
                <a
                  href="#"
                  className="relative flex h-8 w-8 items-center justify-center rounded-full bg-orange-600 hover:bg-orange-700"
                >
                  <Check className="h-5 w-5 text-white" aria-hidden="true" />
                  <span className="sr-only">{step.name}</span>
                </a>
              </>
            ) : currentStep === step.id ? (
              <>
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="h-0.5 w-full bg-slate-700" />
                </div>
                <a
                  href="#"
                  className="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-orange-600 bg-slate-900"
                  aria-current="step"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-600" aria-hidden="true" />
                  <span className="sr-only">{step.name}</span>
                </a>
              </>
            ) : (
              <>
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="h-0.5 w-full bg-slate-700" />
                </div>
                <a
                  href="#"
                  className="group relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-700 bg-slate-900 hover:border-slate-500"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-transparent group-hover:bg-slate-500" aria-hidden="true" />
                  <span className="sr-only">{step.name}</span>
                </a>
              </>
            )}
<span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] sm:text-xs text-slate-400">{step.name}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
};
