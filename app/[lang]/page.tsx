import React from 'react';
import { ShieldCheck, Truck, Zap, MessageCircle, ArrowRight, Star } from 'lucide-react';

export default function SolarHomePage({ params }: { params: { lang: string } }) {
  const isEn = params.lang === 'en';
  
  return (
    <div className="flex flex-col min-h-screen font-sans text-slate-900">
      {/* --- 1. SEO 结构化数据 (JSON-LD) --- */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ShoppingCenter",
            "name": "One-Stop Solar Mall Philippines",
            "description": "Philippines' leading PV system integrator and solar product mall.",
            "areaServed": "Philippines",
            "brand": ["Deye", "Jinko", "Trina", "Solis", "Growatt"]
          })
        }}
      />

      {/* --- 2. Hero Section (针对菲律宾用户偏好的视觉) --- */}
      <section className="relative bg-gradient-to-r from-blue-900 via-blue-800 to-blue-700 text-white pt-24 pb-32 px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6 animate-fade-in-up">
            <div className="inline-block bg-yellow-500 text-blue-900 px-4 py-1 rounded-full text-sm font-bold uppercase tracking-wider">
              {isEn ? "Trusted in Metro Manila & Cebu" : "Pinagkakatiwalaan sa buong Pilipinas"}
            </div>
            <h1 className="text-4xl lg:text-6xl font-extrabold leading-tight">
              {isEn ? "Your One-Stop Solar Partner" : "Ang Iyong Kasama sa Solar"}
            </h1>
            <p className="text-lg text-blue-100 max-w-xl">
              From **Jinko Panels** to **Deye Inverters**. We provide high-efficiency PV systems for households and businesses with 25-year warranties.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button className="bg-white text-blue-900 hover:bg-blue-50 px-8 py-4 rounded-xl font-bold flex items-center justify-center transition-all shadow-xl">
                Shop Now <ArrowRight className="ml-2 h-5 w-5" />
              </button>
              <button className="bg-green-500 hover:bg-green-600 text-white px-8 py-4 rounded-xl font-bold flex items-center justify-center transition-all shadow-xl">
                <MessageCircle className="mr-2 h-5 w-5" /> Get Free Quote
              </button>
            </div>
          </div>
          <div className="hidden lg:block relative">
            {/* 这里预留放置高品质太阳能板样机图 */}
            <div className="absolute -bottom-6 -right-6 bg-white p-6 rounded-2xl shadow-2xl text-blue-900">
              <div className="flex items-center gap-2 mb-2">
                {[1,2,3,4,5].map(s => <Star key={s} className="h-4 w-4 fill-yellow-400 text-yellow-400" />)}
              </div>
              <p className="font-bold text-sm">"Best Solar Provider in PH!"</p>
              <p className="text-xs text-slate-500">- Verified Buyer from Davao</p>
            </div>
            <div className="bg-blue-400/20 rounded-3xl h-[450px] w-full border border-white/20 backdrop-blur-sm overflow-hidden flex items-center justify-center">
               <span className="text-white/50 italic">[High-Quality Solar Panel Image Here]</span>
            </div>
          </div>
        </div>
      </section>

      {/* --- 3. 品牌背书墙 (针对 SEO 关键词: Deye, Jinko, Trina) --- */}
      <div className="max-w-7xl mx-auto w-full -mt-12 px-6">
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-100">
          <p className="text-center text-slate-400 text-sm font-semibold mb-6 uppercase tracking-widest">Authorized Distributor Of</p>
          <div className="flex flex-wrap justify-center items-center gap-8 lg:gap-16 grayscale hover:grayscale-0 transition-all">
            {['Jinko', 'Trina', 'Deye', 'Solis', 'Longi', 'Growatt'].map(brand => (
              <span key={brand} className="text-2xl font-black text-slate-300 hover:text-blue-900 cursor-default">
                {brand}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* --- 4. 核心优势 (B2C 转化逻辑) --- */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-16 text-slate-800">Why Choose Our Solar Mall?</h2>
        <div className="grid md:grid-cols-3 gap-10">
          {[
            { icon: <ShieldCheck className="h-10 w-10 text-blue-600" />, title: "Warranty Guaranteed", desc: "Up to 25 years warranty for panels and 5 years for inverters." },
            { icon: <Zap className="h-10 w-10 text-yellow-500" />, title: "Energy Efficient", desc: "Tier-1 global brands ensuring 21%+ efficiency for your home." },
            { icon: <Truck className="h-10 w-10 text-blue-600" />, title: "Nationwide Delivery", desc: "Fast and secure shipping to Metro Manila, Visayas, and Mindanao." },
          ].map((item, i) => (
            <div key={i} className="p-8 rounded-2xl hover:bg-blue-50 transition-colors border border-transparent hover:border-blue-100 text-center">
              <div className="flex justify-center mb-4">{item.icon}</div>
              <h3 className="text-xl font-bold mb-3">{item.title}</h3>
              <p className="text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}