
'use client'

import React, { Suspense, useState, useEffect, useMemo } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'

/**
 * PAGE: Success Page
 * VERSION: 590 (GSMP Self-Healing Edition)
 * DESCRIPTION: 
 * 1. 标题优化为 Order Received，支持支付方式动态配色。
 * 2. 【核心增强】注入 Scavenger 机制：自动触发后端过期占位清理。
 */

function SuccessContent() {
    const searchParams = useSearchParams()
    const router = useRouter()

    const [orderData, setOrderData] = useState({
        orderId: '---',
        amount: '0',
        method: 'Verification Required'
    })
    const [whatsappNumber, setWhatsappNumber] = useState('639000000000')
    const [showTooltip, setShowTooltip] = useState(false)

    useEffect(() => {
        const urlOrderId = searchParams.get('orderId')
        const urlAmount = searchParams.get('amount')
        const urlMethod = searchParams.get('method')

        if (urlOrderId) {
            const newData = {
                orderId: urlOrderId,
                amount: urlAmount || '0',
                method: urlMethod || 'Digital Payment'
            }
            setOrderData(newData)
            sessionStorage.setItem('last_order', JSON.stringify(newData))
        } else {
            const cached = sessionStorage.getItem('last_order')
            if (cached) setOrderData(JSON.parse(cached))
        }

        // --- GSMP 增强逻辑开始 ---
        /**
         * 自动触发清道夫 (The Scavenger)
         * 逻辑：每当有订单成功跳转，静默触发后端清理已过期的 TEMP_OCCUPANCY 日志。
         * 这是一个“顺手牵羊”的维护动作，确保 inventory-logs 永远轻量。
         */
        async function triggerScavenger() {
            try {
                await fetch('/api/inventory/clean-expired-occupancy')
                console.log('[GSMP-SYSTEM] Expired occupancy cleaned successfully.')
            } catch (e) {
                // 静默失败，不干扰用户体验
                console.warn("[GSMP-SYSTEM] Scavenger failed but it's okay.", e)
            }
        }
        triggerScavenger()
        // --- GSMP 增强逻辑结束 ---

        async function fetchSettings() {
            try {
                const res = await fetch('/api/globals/settings')
                const data = await res.json()
                if (data.whatsapp) {
                    setWhatsappNumber(data.whatsapp.replace(/\D/g, ''))
                }
            } catch (e) { console.error("Settings load failed", e) }
        }
        fetchSettings()
    }, [searchParams])

    // 支付方式配色逻辑
    const methodColor = useMemo(() => {
        const m = orderData.method.toUpperCase()
        if (m.includes('GCASH')) return 'text-[#007DFE]' // GCash Blue
        if (m.includes('MAYA')) return 'text-[#24D164]'  // Maya Green
        if (m.includes('BANK')) return 'text-slate-900'  // Standard Black
        return 'text-orange-500' // Pending/Other
    }, [orderData.method])

    const waLink = useMemo(() => {
        const msg = `Hi SolarMall, I just paid ₱${Number(orderData.amount).toLocaleString()} via ${orderData.method} for Order #${orderData.orderId}. Please verify my payment receipt.`
        return `https://api.whatsapp.com/send?phone=${whatsappNumber}&text=${encodeURIComponent(msg)}`
    }, [orderData, whatsappNumber])

    const handlePrint = () => {
        const originalTitle = document.title
        document.title = `SolarMall_Order_#${orderData.orderId}`
        window.print()
        document.title = originalTitle
    }

    return (
        <div className="bg-[#f8fafc] min-h-screen py-10 sm:py-20 px-4 sm:px-6 font-sans antialiased">
            <div className="max-w-2xl mx-auto text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">

                {/* 成功图标 */}
                <div className="flex justify-center">
                    <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-white shadow-xl shadow-green-200 animate-bounce">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                        </svg>
                    </div>
                </div>

                <div className="space-y-2">
                    <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tighter uppercase italic">Order Received!</h1>
                    <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px]">Reference: <span className="text-[#007DFE]">#{orderData.orderId}</span></p>
                </div>

                {/* 核心收据卡片 */}
                <div className="bg-white rounded-[40px] border-2 border-dashed border-slate-200 shadow-2xl shadow-slate-200/50 text-left relative overflow-hidden print:border-solid print:shadow-none">
                    {/* Header Section */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 sm:p-10 border-b border-slate-50 gap-6">
                        <div className="flex items-center gap-4">
                            <div className="bg-slate-900 text-white w-12 h-12 flex items-center justify-center rounded-2xl font-black text-xs tracking-tighter shrink-0">SM-PH</div>
                            <div>
                                <p className="font-black text-slate-900 text-base leading-tight">SolarMall Philippines Inc.</p>
                                <p className="text-slate-400 text-[10px] font-bold tracking-widest uppercase mt-1">Manila Distribution Center</p>
                            </div>
                        </div>
                        <div className="bg-[#007DFE] text-white px-6 py-2 rounded-2xl font-black text-[10px] tracking-[0.15em] uppercase self-center sm:self-center print:bg-slate-100 print:text-black shrink-0 shadow-lg shadow-blue-100 print:shadow-none">
                            Official Receipt
                        </div>
                    </div>

                    {/* Content Section */}
                    <div className="p-6 sm:p-10 pt-4 space-y-8">
                        <div className="grid grid-cols-2 gap-y-8 gap-x-4">
                            <div className="relative">
                                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-wider mb-2">Audit Status</p>
                                <div
                                    className="flex items-center gap-2 cursor-help w-fit group"
                                    onMouseEnter={() => setShowTooltip(true)}
                                    onMouseLeave={() => setShowTooltip(false)}
                                    onClick={() => setShowTooltip(!showTooltip)}
                                >
                                    <p className="font-black text-orange-500 italic uppercase flex items-center gap-1.5 text-[13px] sm:text-sm">
                                        <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                                        Pending
                                    </p>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="3"><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                                    {showTooltip && (
                                        <div className="absolute top-full left-0 mt-2 w-56 bg-slate-900 text-white text-[10px] p-3 rounded-xl font-bold leading-relaxed z-30 shadow-xl animate-in fade-in zoom-in duration-200">
                                            Our finance team typically verifies payments within 30 minutes during business hours.
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div>
                                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-wider mb-2">Payment Method</p>
                                <p className={`font-black text-[13px] sm:text-sm uppercase tracking-tight ${methodColor}`}>{orderData.method}</p>
                            </div>

                            <div>
                                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-wider mb-2">Date Issued</p>
                                <p className="font-black text-slate-900 text-[13px] sm:text-sm">
                                    {new Date().toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })}
                                </p>
                            </div>

                            <div className="col-span-2 pt-4 border-t border-slate-50">
                                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-wider mb-2">Total Paid Amount</p>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-xl sm:text-2xl font-black text-slate-900">₱</span>
                                    <span className="text-4xl sm:text-5xl font-black text-[#007DFE] tracking-tighter">
                                        {Number(orderData.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* WhatsApp Guide */}
                        <div className="pt-8 border-t border-slate-50 flex items-end justify-between">
                            <div className="bg-[#25D366]/5 rounded-2xl p-4 border border-[#25D366]/10 flex items-start gap-4 flex-1 mr-4 print:hidden">
                                <div className="bg-[#25D366] p-2 rounded-full text-white shadow-lg shadow-green-200 shrink-0">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
                                </div>
                                <p className="text-[10px] font-bold text-green-700/80 leading-snug uppercase tracking-tight">
                                    Notify support to expedite your order verification.
                                </p>
                            </div>
                            <div className="hidden sm:flex flex-col items-center gap-2 flex-none print:hidden">
                                <div className="w-16 h-16 border-2 border-slate-100 rounded-xl p-1 bg-white flex items-center justify-center">
                                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-slate-300">
                                        <path d="M3 3h4v4H3zM17 3h4v4h-4zM3 17h4v4H3zM9 3h2v2H9zM13 3h2v2h-2zM9 9h2v2H9zM13 9h2v2h-2zM3 9h2v2H3zM3 13h2v2H3zM9 13h2v2H9zM13 13h2v2h-2zM17 9h2v2h-2zM17 13h2v2h-2zM21 9h2v2h-2zM21 13h2v2h-2zM9 17h2v2H9zM13 17h2v2h-2zM17 17h4v4h-4z" />
                                    </svg>
                                </div>
                                <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest leading-none">QR Verify</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 px-2">
                    <button
                        onClick={handlePrint}
                        className="flex-1 bg-white border-2 border-slate-200 py-4 rounded-2xl font-black text-slate-500 hover:bg-slate-50 hover:text-slate-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group print:hidden text-xs sm:text-sm"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z" /></svg>
                        SAVE AS PDF
                    </button>
                    <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-[1.5] bg-[#25D366] hover:bg-[#20bd5c] text-white py-4 rounded-2xl font-black shadow-xl shadow-green-200 active:scale-[0.98] transition-all flex items-center justify-center gap-3 group animate-pulse-shadow print:hidden text-xs sm:text-sm"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
                        NOTIFY SALES
                    </a>
                </div>

                <button
                    onClick={() => router.push('/')}
                    className="text-slate-400 font-bold hover:text-[#007DFE] transition-colors text-[10px] uppercase tracking-[0.2em] pt-4 print:hidden"
                >
                    ← Back to Homepage
                </button>
            </div>

            <style jsx global>{`
                @keyframes pulse-.shadow {
                    0% { box-shadow: 0 0 0 0 rgba(37, 211, 102, 0.4); }
                    70% { box-shadow: 0 0 0 15px rgba(37, 211, 102, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(37, 211, 102, 0); }
                }
                .animate-pulse-shadow { animation: pulse-shadow 2.5s infinite; }
                
                @media print {
                    .print\:hidden { display: none !important; }
                    body { background: white !important; }
                    .max-w-2xl { max-width: 100% !important; margin: 0 !important; }
                    .bg-white { border: 2px solid #f1f5f9 !important; box-shadow: none !important; }
                    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                }
            `}</style>
        </div>
    )
}

export default function SuccessPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
                <div className="w-10 h-10 border-4 border-[#007DFE] border-t-transparent rounded-full animate-spin" />
            </div>
        }>
            <SuccessContent />
        </Suspense>
    )
}
