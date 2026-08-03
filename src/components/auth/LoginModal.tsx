
// /src/components/auth/LoginModal.tsx
"use client";

import React, { useState } from "react";
import { useGeneratorStore } from "@/store/useGeneratorStore";
import type { GeneratorStore } from "@/types/generator";

interface LoginModalProps {
  onLogin: (email: string, pass: string) => void;
}

export const LoginModal = ({ onLogin }: LoginModalProps) => {
  const locale = useGeneratorStore((state: GeneratorStore) => state.locale)
  const [email, setEmail] = useState("test@user.com");
  const [password, setPassword] = useState("password");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(email, password);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-2xl font-bold text-white">{locale === 'en' ? "Login Required" : "Kailangan Mag-login"}</h2>
      <p className="text-sm text-slate-400">{locale === 'en' ? "To save your scheme, please log in or register." : "Para i-save ang iyong scheme, mag-login o mag-rehistro."}</p>
      <div>
        <label className="block text-sm font-medium text-slate-300">Email</label>
        <input 
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-md border-slate-700 bg-slate-900 p-2 text-white"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-300">Password</label>
        <input 
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-md border-slate-700 bg-slate-900 p-2 text-white"
          required
        />
      </div>
      <button type="submit" className="w-full rounded-md bg-orange-600 p-2 font-bold text-white">
        {locale === 'en' ? "Log In" : "Mag-login"}
      </button>
      <p className="text-center text-xs text-slate-400">{locale === 'en' ? "Don't have an account?" : "Wala ka pang account?"} <a href="/register" className="text-orange-400 hover:underline">{locale === 'en' ? "Register here" : "Mag-rehistro dito"}</a></p>
    </form>
  );
};
