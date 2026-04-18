'use client'
import React, { useState } from 'react'
import Link from 'next/link'

interface SubItem {
    label: string
    link: string
}

interface NavItem {
    label: string
    link: string
    icon?: string
    description?: string
    isHighLight?: boolean
    isExternal?: boolean
    subItems?: SubItem[]
}

export default function NavDrawer({
    isOpen,
    onClose,
    menuItems = []
}: {
    isOpen: boolean;
    onClose: () => void;
    menuItems?: NavItem[];
}) {
    const [openSubIndex, setOpenSubIndex] = useState<number | null>(null);

    if (!isOpen) return null;

    const toggleSubMenu = (index: number) => {
        setOpenSubIndex(openSubIndex === index ? null : index);
    };

    return (
        <div className="fixed inset-0 z-[2000] overflow-hidden">
            <style jsx>{`
                @keyframes slideFadeIn {
                    from { opacity: 0; transform: translateX(-30px); }
                    to { opacity: 1; transform: translateX(0); }
                }
                .stagger-item { 
                    opacity: 0; 
                    animation: slideFadeIn 0.8s cubic-bezier(0.22, 1, 0.36, 1) forwards; 
                }
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>

            <div
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-700"
                onClick={onClose}
            />

            <div className="absolute inset-y-0 left-0 w-full max-w-[320px] bg-white shadow-2xl flex flex-col animate-in slide-in-from-left duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">

                {/* 1. Logo 1:1 对齐搜索栏设计 */}
                <header className="px-6 py-6 border-b border-slate-50 flex items-center justify-between">
                    <div className="font-black text-24px tracking-[-0.05em] text-[#004098]">
                        SolarMall<span className="text-[#fb923c]">PH</span>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full transition-all active:scale-90"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5">
                            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </header>

                <div className="flex-1 overflow-y-auto no-scrollbar p-6">
                    <nav className="space-y-1">
                        <p className="px-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 stagger-item" style={{ animationDelay: '100ms' }}>
                            Main Navigation
                        </p>

                        {menuItems.length > 0 ? (
                            menuItems.map((item, idx) => {
                                const hasSubItems = item.subItems && item.subItems.length > 0;
                                const isOrange = item.isHighLight;
                                const isSubOpen = openSubIndex === idx;

                                return (
                                    <div
                                        key={idx}
                                        className="stagger-item"
                                        style={{ animationDelay: `${150 + idx * 40}ms` }}
                                    >
                                        <div
                                            onClick={() => {
                                                if (hasSubItems) {
                                                    toggleSubMenu(idx);
                                                }
                                            }}
                                            className="relative"
                                        >
                                            <Link
                                                href={hasSubItems ? '#' : item.link}
                                                onClick={(e) => {
                                                    if (hasSubItems) e.preventDefault();
                                                    else onClose();
                                                }}
                                                target={item.isExternal ? "_blank" : "_self"}
                                                className={`
                                                    group flex items-center justify-between p-3.5 rounded-xl transition-all duration-300
                                                    ${isOrange
                                                        ? "bg-orange-500 text-white shadow-lg shadow-orange-100 hover:bg-orange-600 mb-4"
                                                        : "text-slate-800 hover:bg-slate-50 font-bold"}
                                                `}
                                            >
                                                <div className="flex items-center gap-4">
                                                    <span className="text-xl leading-none">{item.icon || '🔹'}</span>
                                                    <div>
                                                        <span className="text-[14px] block">{item.label}</span>
                                                        {isOrange && item.description && (
                                                            <p className="text-[10px] font-medium opacity-90 mt-0.5">{item.description}</p>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* 2. 回归 +/- 旋转逻辑 */}
                                                {hasSubItems && (
                                                    <div className={`transition-transform duration-500 transform ${isSubOpen ? 'rotate-45' : 'rotate-0'}`}>
                                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                                            <line x1="12" y1="5" x2="12" y2="19" />
                                                            <line x1="5" y1="12" x2="19" y2="12" />
                                                        </svg>
                                                    </div>
                                                )}
                                            </Link>
                                        </div>

                                        {hasSubItems && (
                                            <div className={`
                                                overflow-hidden transition-all duration-500 ease-in-out
                                                ${isSubOpen ? 'max-h-[500px] opacity-100 mt-1 mb-4' : 'max-h-0 opacity-0'}
                                            `}>
                                                <div className="pl-12 space-y-1 py-1 border-l-2 border-slate-50 ml-6">
                                                    {item.subItems ?.map((sub, sIdx) => (
                                                        <Link
                                                            key={sIdx}
                                                            href={sub.link}
                                                            onClick={onClose}
                                                            className="block py-2.5 text-[13px] text-slate-500 hover:text-[#004098] font-bold transition-colors"
                                                        >
                                                            {sub.label}
                                                        </Link>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        ) : (
                                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                                    <p className="text-slate-400 text-[11px] italic font-bold">Configuring...</p>
                                </div>
                            )}
                    </nav>
                </div>

                <div className="p-6 bg-slate-50/50">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                        <span>V4.4.6-PRO</span>
                        <span>© 2026 GSMP</span>
                    </div>
                </div>
            </div>
        </div>
    )
}