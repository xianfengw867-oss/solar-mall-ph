"use client";
import '../(frontend)/globals.css';
import React from "react";
import { useGeneratorStore } from "@/store/useGeneratorStore";
import { StepWizard } from "./components/StepWizard";
import { RealTimePreviewPanel } from "./components/RealTimePreviewPanel";
import { GeneratorProgressBar } from "./components/GeneratorProgressBar";
import { SchemeOutputPage } from "@/components/generator/SchemeOutputPage";
import { ToastProvider } from "@/context/ToastContext";
import { ModalProvider } from "@/context/ModalContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";

const ParticleBackground = () => (
  <div className="absolute inset-0 -z-10 h-full w-full bg-slate-950">
    <div className="absolute inset-0 h-full w-full bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_70%,transparent_100%)]"></div>
    <div className="absolute bottom-0 left-0 right-0 top-0 bg-[radial-gradient(circle_500px_at_50%_200px,#f9731622,transparent)]"></div>
  </div>
);

const GeneratorPage = () => {
  const isSchemeGenerated = useGeneratorStore((state) => state.isSchemeGenerated);

  return (
    <CartProvider>
      <ModalProvider>
        <AuthProvider>
          <ToastProvider>
            {isSchemeGenerated ? (
              <SchemeOutputPage />
            ) : (
              <WizardLayout />
            )}
          </ToastProvider>
        </AuthProvider>
      </ModalProvider>
    </CartProvider>
  );
};

const WizardLayout = () => {
  return (
    <main className="font-sans antialiased text-slate-800 bg-slate-50 min-h-screen w-full p-4 lg:p-8">
      <div className="max-w-7xl mx-auto font-sans">
        <header className="text-center mb-12">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Solar Power Calculator
          </h1>
          <p className="text-slate-600 mt-2">
            Estimate your savings and system requirements in minutes.
          </p>
        </header>

        <div className="w-full max-w-4xl mx-auto mb-8">
            <GeneratorProgressBar />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 lg:gap-8 items-start">
          <div className="lg:col-span-2">
            <div className="sticky top-8">
              <RealTimePreviewPanel />
            </div>
          </div>

          <div className="lg:col-span-3 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
            <StepWizard />
          </div>
        </div>
      </div>
    </main>
  );
};

export default GeneratorPage;