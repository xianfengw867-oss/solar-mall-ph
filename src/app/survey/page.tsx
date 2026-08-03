
// /src/app/survey/page.tsx
"use client";

import React, { useState } from 'react';

const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input className="w-full rounded-md border-slate-700 bg-slate-800 p-3 text-white focus:border-orange-500 focus:ring-orange-500" {...props} />
);
const Label = (props: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className="block text-sm font-medium text-slate-300 mb-1" {...props} />
);

const SurveyPage = () => {
    const [locale, setLocale] = useState('en');
    const [contactMethod, setContactMethod] = useState("whatsapp");
    const [address, setAddress] = useState("");

    const handleMockMapSelection = () => {
        setAddress("123 Solar Street, Metro Manila, Philippines, 1605");
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const formData = new FormData(e.target as HTMLFormElement);
        const data = Object.fromEntries(formData.entries());
        console.log("Survey Form Submitted:", data);
        alert("Survey request submitted! Our team will contact you shortly.");
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
            <div className="max-w-2xl w-full bg-slate-800/50 rounded-xl p-8 shadow-2xl backdrop-blur-lg">
                <h1 className="text-3xl font-bold text-orange-400 mb-2">{locale === 'en' ? "Book a Site Survey" : "Mag-book ng Site Survey"}</h1>
                <p className="text-slate-400 mb-6">{locale === 'en' ? "Let our experts conduct a professional on-site assessment." : "Hayaan ang aming mga eksperto na magsagawa ng propesyonal na on-site assessment."}</p>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <Label htmlFor="name">{locale === 'en' ? "Full Name" : "Buong Pangalan"}</Label>
                        <Input id="name" name="name" type="text" placeholder="Juan Dela Cruz" required />
                    </div>

                    <div>
                        <Label>{locale === 'en' ? "Preferred Contact Method" : "Nais na Paraan ng Pakikipag-ugnayan"}</Label>
                        <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-900 p-1">
                            <button type="button" onClick={() => setContactMethod("whatsapp")} className={`rounded-md py-2 font-semibold ${contactMethod === "whatsapp" ? "bg-green-600" : "bg-slate-700"}`}>WhatsApp</button>
                            <button type="button" onClick={() => setContactMethod("phone")} className={`rounded-md py-2 font-semibold ${contactMethod === "phone" ? "bg-sky-600" : "bg-slate-700"}`}>Phone Call</button>
                            <button type="button" onClick={() => setContactMethod("viber")} className={`rounded-md py-2 font-semibold ${contactMethod === "viber" ? "bg-purple-600" : "bg-slate-700"}`}>Viber</button>
                        </div>
                    </div>
                    
                    <div>
                        <Label htmlFor="phoneNumber">{locale === 'en' ? "Phone Number" : "Numero ng Telepono"}</Label>
                        <Input id="phoneNumber" name="phoneNumber" type="tel" placeholder={`Your ${contactMethod} number`} required />
                    </div>

                    <div>
                         <Label htmlFor="address">{locale === 'en' ? "Installation Address" : "Address ng Pag-install"}</Label>
                         <div className="flex items-center gap-2">
                            <Input id="address" name="address" type="text" value={address} onChange={e => setAddress(e.target.value)} placeholder="Your full address" required />
                            <button type="button" onClick={handleMockMapSelection} className="bg-blue-600 text-nowrap px-4 py-3 rounded-lg font-semibold">{locale === 'en' ? "Use Map" : "Gamitin ang Mapa"}</button>
                         </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                             <Label htmlFor="date">{locale === 'en' ? "Preferred Date" : "Nais na Petsa"}</Label>
                             <Input id="date" name="date" type="date" required />
                        </div>
                         <div>
                             <Label htmlFor="time">{locale === 'en' ? "Preferred Time" : "Nais na Oras"}</Label>
                            <select name="time" id="time" className="w-full rounded-md border-slate-700 bg-slate-800 p-3 text-white">
                                <option>Morning (8am - 12pm)</option>
                                <option>Afternoon (1pm - 5pm)</option>
                            </select>
                        </div>
                    </div>

                    <button type="submit" className="w-full bg-orange-600 py-3 rounded-lg font-bold text-lg">{locale === 'en' ? "Request Free Survey" : "Humiling ng Libreng Survey"}</button>

                    <div className="text-center text-xs text-slate-500 pt-4">
                        <p>Our certified engineer will visit your site within 24-48 hours for a free assessment.</p>
                        <p>Ang aming inhinyero ay bibisita sa loob ng 24-48 oras para sa libre na pag-aaral.</p>
                        <p className="mt-4">After you approve the final proposal following the site survey, we will prepare your personalized contract for easy e-signature.</p>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default SurveyPage;
