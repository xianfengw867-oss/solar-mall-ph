// /src/components/generator/SchemeOutputPage.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useGeneratorStore } from '@/store/useGeneratorStore';
import { MaterialCard } from './MaterialCard';
import { ROIChart } from './ROIChart';
import dynamic from 'next/dynamic';

import type { BOMItem } from '@/types/generator';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useRouter } from 'next/navigation';
import type { Product } from '@/payload-types';

// Dynamic imports for PDF
const PDFDownloadLink = dynamic(
  () => import('@react-pdf/renderer').then((mod) => mod.PDFDownloadLink),
  { ssr: false }
);

const PDFGenerator = dynamic(() => import('./PDFGenerator').then((mod) => mod.PDFGenerator), {
  ssr: false,
});

// Translations Dictionary (保持不变)
const t = (locale: "en" | "fil", key: string, params: Record<string, any> = {}) => {
  const translations: Record<string, Record<string, string>> = {
    en: {
      output_title: "Your Custom Solar Power Scheme",
      output_subtitle: "A detailed proposal for a {kwp} kWp system.",
      bom_title: "Bill of Materials",
      main_components: "Main Components",
      aux_package: "Auxiliary Package",
      financial_summary: "Financial Summary",
      main_materials_subtotal: "Main Materials",
      installation_fee: "Installation Fee",
      total_system_cost: "Total System Cost",
      annual_savings: "Est. Annual Savings",
      payback_period: "Payback Period",
      save_scheme: "Save Scheme",
      saving_scheme: "Saving...",
      download_pdf: "Download as PDF",
      generating_pdf: "Generating PDF...",
      login_to_download: "Login to Download PDF",
      book_survey: "Book Site Survey",
    },
    fil: {
      output_title: "Ang Iyong Pasadyang Solar Power Scheme",
      output_subtitle: "Isang detalyadong proposal para sa isang {kwp} kWp system.",
      bom_title: "Listahan ng Materyales",
      main_components: "Pangunahing Komponente",
      aux_package: "Pantulong na Pakete",
      financial_summary: "Buod ng Pananalapi",
      main_materials_subtotal: "Pangunahing Materyales",
      installation_fee: "Bayad sa Pag-install",
      total_system_cost: "Kabuuang Gastos ng Sistema",
      annual_savings: "Tinatayang Taunang Matitipid",
      payback_period: "Panahon ng Pagbawi ng Gastos",
      save_scheme: "I-save ang Eskema",
      saving_scheme: "Nagse-save...",
      download_pdf: "I-download bilang PDF",
      generating_pdf: "Gumagawa ng PDF...",
      login_to_download: "Mag-login para I-download ang PDF",
      book_survey: "Mag-book ng Site Survey",
    },
  };
  let translation = translations[locale][key] || key;
  for (const key in params) {
    translation = translation.replace(`{${key}}`, params[key]);
  }
  return translation;
};

export const SchemeOutputPage = () => {
  const store = useGeneratorStore();
  const [products, setProducts] = useState<Product[]>([]);
  const router = useRouter();
  const { isLoggedIn, openLoginModal } = useAuth();
  const { addToast } = useToast();
  const { locale } = store;
  
  const [isClient, setIsClient] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setIsClient(true);
    const fetchProducts = async () => {
      try {
        const response = await fetch(`/api/products?limit=100`);
        const data = await response.json();
        if (data.docs) {
          setProducts(data.docs);
        }
      } catch (error) {
        console.error("Failed to fetch products:", error);
      }
    };

    fetchProducts();
  }, []);

  const performSave = async () => {
    setIsSaving(true);
    addToast(t(locale, "saving_scheme"), "info");
    const { derived, ...input } = store;

    try {
      const response = await fetch("/api/generator/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, result: derived }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to save scheme.");

      addToast(`Scheme saved successfully! ID: ${data.data.savedSchemeId}`, "success");
    } catch (error) {
      console.error(error);
      addToast(`Error: ${(error as Error).message}`, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveScheme = () => {
    if (isLoggedIn) {
      performSave();
    } else {
      openLoginModal(performSave);
    }
  };

  const { derived } = store;

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-orange-400">{t(locale, "output_title")}</h1>
          <p className="text-slate-400 mt-2">{t(locale, "output_subtitle", { kwp: derived.pvCapacityKWp.toFixed(2) })}</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <h2 className="text-2xl font-bold mb-4">{t(locale, "bom_title")}</h2>
            <div className="space-y-4">
              <h3 className="font-semibold text-lg text-orange-500">{t(locale, "main_components")}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {derived.mainMaterials.map((item: BOMItem) => {
const productWithImage = products.find(p => p.model === item.product.sku);
                  const hydratedItem = { 
                      ...item, 
                      product: { 
                          ...item.product, 
image: (productWithImage?.images?.[0]?.image && typeof productWithImage.images[0].image === 'object' && productWithImage.images[0].image.url) || item.product.image 
                      } 
                  };
                  return <MaterialCard key={item.product.id} item={hydratedItem} />;
                })}
              </div>
              {derived.auxiliaryPackage && (
                <>
                  <h3 className="font-semibold text-lg text-orange-500 mt-6">{t(locale, "aux_package")}</h3>
                  <MaterialCard item={derived.auxiliaryPackage} />
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-8 bg-slate-800 rounded-lg p-6">
              <h2 className="text-2xl font-bold mb-4">{t(locale, "financial_summary")}</h2>
<div className="space-y-3 font-mono">
  <div className="flex justify-between">
    <span className="text-slate-400">{t(locale, "main_materials_subtotal")}</span>
    <span>PHP {derived.materialsSubtotal.toLocaleString()}</span>
  </div>
  <div className="flex justify-between">
    <span className="text-slate-400">{t(locale, "installation_fee")}</span>
    <span>PHP {derived.installationFee.amount.toLocaleString()}</span>
  </div>
  <div className="flex justify-between text-xl font-bold border-t border-slate-600 pt-3 mt-3">
    <span className="text-orange-400">{t(locale, "total_system_cost")}</span>
    <span className="text-orange-400">PHP {derived.totalSystemCost.toLocaleString()}</span>
  </div>
</div>

<div className="mt-8">
  <ROIChart 
    totalCost={derived.totalSystemCost} 
    annualSavings={derived.annualSavingsPHP} 
    paybackYears={derived.paybackYears}
  />
</div>

              <div className="mt-8 flex flex-col gap-3">
                <button onClick={handleSaveScheme} disabled={isSaving} className="w-full bg-orange-600 py-3 rounded-lg font-bold disabled:bg-slate-600">
                  {isSaving ? t(locale, "saving_scheme") : t(locale, "save_scheme")}
                </button>
                
                {isClient && isLoggedIn ? (
                  <PDFDownloadLink document={<PDFGenerator store={store} />} fileName="Solar_Scheme_Proposal.pdf" className="w-full text-center bg-sky-600 py-3 rounded-lg font-bold">
                    {({ loading }: { loading: boolean }) => loading ? t(locale, "generating_pdf") : t(locale, "download_pdf")}
                  </PDFDownloadLink>
                ) : (
                  <button onClick={() => openLoginModal()} className="w-full bg-sky-600 py-3 rounded-lg font-bold">{t(locale, "login_to_download")}</button>
                )}
                
<button onClick={() => router.push("/survey")} className="w-full lg:w-auto bg-[#f97316] text-white py-3 rounded-lg font-bold">{t(locale, "book_survey")}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};