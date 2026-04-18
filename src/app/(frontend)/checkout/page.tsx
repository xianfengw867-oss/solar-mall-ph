'use client'

import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useCart } from '@/context/CartContext'

/**
 * PAGE: Checkout Page
 * VERSION: V581
 * 核心功能：防超卖闭环——同步 Session 倒计时，下单附带 cartSessionID，成功后自动清扫。
 */

const PH_LOCATIONS: Record<string, Record<string, string[]>> = {
    "Metro Manila": {
        "Manila": ["Binondo", "Quiapo", "Sampaloc", "Malate"],
        "Quezon City": ["Commonwealth", "Diliman", "Katipunan", "Cubao"],
        "Makati": ["Bel-Air", "Poblacion", "San Lorenzo", "Guadalupe"],
        "Taguig": ["BGC", "Fort Bonifacio", "Western Bicutan"]
    },
    "Central Luzon": {
        "Pampanga": ["Angeles City", "San Fernando", "Mabalacat"],
        "Bulacan": ["Malolos", "Meycayayan", "San Jose del Monte"]
    },
    "Cebu": {
        "Cebu City": ["Lahug", "Mabolo", "Guadalupe", "Banilad"],
        "Mandaue City": ["Bakilid", "Banilad", "Tipolo"],
        "Lapu-Lapu City": ["Marigondon", "Pajac", "Basak"]
    },
    "Iloilo": {
        "Iloilo City": ["Jaro", "Mandurriao", "Molo", "Lapuz"]
    },
    "Davao": {
        "Davao City": ["Buhangin", "Talomo", "Agdao", "Toril", "Poblacion"]
    }
}

const Icons = {
    Close: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12" /></svg>,
    Check: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>,
    Copy: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1-0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>,
    MapPin: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>,
    Upload: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>,
    Clock: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
    ChevronDown: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>,
    Spinner: () => <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
}

export default function CheckoutPage() {
    const router = useRouter()
    const { cart, totalDueNow, totalBalance, subtotal, clearCart } = useCart()
    const fileInputRef = useRef<HTMLInputElement>(null)

    const [mounted, setMounted] = useState(false)
    const [settings, setSettings] = useState<any>(null)
    const [activeMethod, setActiveMethod] = useState<string>('')
    const [copied, setCopied] = useState(false)
    const [receipt, setReceipt] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)

    const [timeLeft, setTimeLeft] = useState(900)
    const [isExpired, setIsExpired] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const [address, setAddress] = useState({
        name: '', phone: '', province: '', city: '', barangay: '', manualDetail: '',
        isManual: { province: false, city: false, barangay: false }
    })
    const [activePicker, setActivePicker] = useState<string | null>(null)

    useEffect(() => {
        setMounted(true)

        // 核心增强：同步 SessionID 与倒计时
        const sessionID = sessionStorage.getItem('current_cart_session')
        const expiresAt = sessionStorage.getItem('cart_session_expires')

        if (!sessionID || !expiresAt) {
            console.warn('No active session found, redirecting...')
            router.push('/?draw=cart')
            return
        }

        const remaining = Math.max(0, Math.floor((parseInt(expiresAt) - Date.now()) / 1000))
        if (remaining <= 0) {
            setIsExpired(true)
            setTimeLeft(0)
        } else {
            setTimeLeft(remaining)
        }

        async function fetchSettings() {
            try {
                const res = await fetch('/api/globals/settings')
                const data = await res.json()
                setSettings(data)
                if (data.paymentInfo ?.gcashEnabled) setActiveMethod('GCASH')
            } catch (e) { console.error(e) }
        }
        fetchSettings()

        const timer = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) { clearInterval(timer); setIsExpired(true); return 0 }
                return prev - 1
            })
        }, 1000)
        return () => clearInterval(timer)
    }, [router])

    useEffect(() => {
        if (!receipt) { setPreviewUrl(null); return }
        const objectUrl = URL.createObjectURL(receipt)
        setPreviewUrl(objectUrl)
        return () => URL.revokeObjectURL(objectUrl)
    }, [receipt])

    const getMethodTheme = (id: string) => {
        switch (id) {
            case 'GCASH': return { color: '#007DFE', label: 'GCash' }
            case 'MAYA': return { color: '#00BA51', label: 'Maya' }
            case 'ALIPAY': return { color: '#1677FF', label: 'Alipay' }
            default: return { color: '#1A1A1A', label: 'Bank Transfer' }
        }
    }

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    const isFormValid = useMemo(() => {
        const { name, phone, province, city, barangay, manualDetail } = address
        return (
            name.trim() !== '' &&
            phone.trim().length >= 9 &&
            province.trim() !== '' &&
            city.trim() !== '' &&
            barangay.trim() !== '' &&
            manualDetail.trim() !== '' &&
            activeMethod !== '' &&
            !!receipt &&
            !isSubmitting &&
            !isExpired
        )
    }, [address, activeMethod, receipt, isSubmitting, isExpired])

    const currentPay = useMemo(() => {
        const p = settings ?.paymentInfo
        if (!p) return null
        if (activeMethod === 'GCASH') return { name: p.gcashName, num: p.gcashNumber, qr: p.gcashQR ?.url }
        if (activeMethod === 'MAYA') return { name: p.mayaName, num: p.mayaNumber, qr: p.mayaQR ?.url }
        if (activeMethod === 'ALIPAY') return { name: p.alipayName, num: p.alipayAccount, qr: p.alipayQR ?.url }
        if (activeMethod === 'BANK') return {
            name: p.bankAccountName,
            num: p.bankAccountNumber,
            qr: p.bankQR ?.url,
            bank: p.bankName,
            branch: p.bankBranch,
            swift: p.bankSwiftCode
        }
        return null
    }, [activeMethod, settings])

    const handleSelect = (type: string, value: string) => {
        if (type === 'province') setAddress({ ...address, province: value, city: '', barangay: '' })
        else if (type === 'city') setAddress({ ...address, city: value, barangay: '' })
        else setAddress({ ...address, barangay: value })
        setActivePicker(null)
    }

    const handlePlaceOrder = async () => {
        if (!isFormValid || isSubmitting || !receipt) return
        if (isExpired) { alert("Session expired. Please re-add to cart."); return }

        setIsSubmitting(true)

        try {
            // 从 SessionStorage 捞取排队号码牌
            const cartSessionID = sessionStorage.getItem('current_cart_session')

            const mediaFormData = new FormData()
            mediaFormData.append('file', receipt)
            mediaFormData.append('alt', `Receipt-${address.name}`)

            const mediaRes = await fetch('/api/media', { method: 'POST', body: mediaFormData })
            const mediaData = await mediaRes.json()
            if (!mediaRes.ok) throw new Error('Upload receipt failed')

            const orderPayload = {
                items: cart.map(item => ({
                    product: item.id,
                    purchaseMode: item.purchaseType,
                    quantity: item.quantity,
                    priceAtPurchase: item.price
                })),
                totalAmount: subtotal,
                dueTodayAmount: totalDueNow,
                paymentProof: mediaData.doc.id,
                paymentChannel: activeMethod,
                fullName: address.name,
                phoneNumber: address.phone,
                region: "Philippines",
                province: address.province,
                city: address.city,
                barangay: address.barangay,
                streetAddress: address.manualDetail,
                // 核心闭环字段：
                cartSessionID: cartSessionID
            }

            const orderRes = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderPayload),
            })
            const orderData = await orderRes.json()

            if (orderRes.ok) {
                // 战后清扫：销毁号码牌
                sessionStorage.removeItem('current_cart_session')
                sessionStorage.removeItem('cart_session_expires')

                clearCart()
                router.push(`/checkout/success?orderId=${orderData.doc.orderNumber}&amount=${totalDueNow}&method=${activeMethod}`)
            } else {
                // 这里的 Error 可能包含“库存锁定已失效”的反馈
                throw new Error(orderData.errors ?.[0] ?.message || 'Order failed')
            }
        } catch (err: any) {
            alert(err.message)
            setIsSubmitting(false)
        }
    }

    if (!mounted) return null

    return (
        <div className="min-h-screen bg-[#F8F9FA] pb-24 font-sans text-black antialiased relative overflow-x-hidden">
            {isExpired && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-white/90 backdrop-blur-xl">
                    <div className="max-w-xs w-full p-8 text-center bg-white rounded-[40px] shadow-2xl">
                        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6"><Icons.Clock /></div>
                        <h3 className="text-xl font-black mb-2 uppercase tracking-tighter">Session Expired</h3>
                        <p className="text-[12px] text-gray-400 mb-6 font-bold uppercase tracking-tight">Stock reservation has ended. Please return to cart.</p>
                        <button onClick={() => router.push('/?draw=cart')} className="w-full h-14 bg-[#E31E24] text-white rounded-2xl font-black">BACK TO CART</button>
                    </div>
                </div>
            )}

            {activePicker && (
                <div className="fixed inset-0 z-[110] flex items-end justify-center">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setActivePicker(null)} />
                    <div className="relative w-full max-w-xl bg-white rounded-t-[40px] p-8 pb-12 shadow-2xl animate-in slide-in-from-bottom-full duration-400">
                        <div className="flex justify-between items-center mb-8">
                            <h4 className="text-[14px] font-black uppercase tracking-widest text-gray-400">Select {activePicker}</h4>
                            <button onClick={() => setActivePicker(null)} className="h-10 w-10 bg-gray-50 rounded-full flex items-center justify-center"><Icons.Close /></button>
                        </div>
                        <div className="max-h-[50vh] overflow-y-auto no-scrollbar space-y-2">
                            {(activePicker === 'province' ? Object.keys(PH_LOCATIONS) :
                                activePicker === 'city' ? Object.keys(PH_LOCATIONS[address.province] || {}) :
                                    PH_LOCATIONS[address.province] ?.[address.city] || []
                            ).map(opt => (
                                        <button key={opt} onClick={() => handleSelect(activePicker, opt)}
                                            className="w-full h-16 rounded-2xl bg-gray-50 px-6 text-left text-[14px] font-black hover:bg-blue-50 transition-all flex items-center justify-between group">
                                            <span>{opt}</span>
                                        </button>
                                    ))}
                        </div>
                    </div>
                </div>
            )}

            <header className="sticky top-0 z-50 border-b border-gray-100 bg-white pt-6 pb-2">
                <div className="mx-auto max-w-xl px-6">
                    <div className="flex items-center justify-between mb-4">
                        <h1 className="text-[28px] font-black italic tracking-tighter text-[#E31E24] uppercase">Checkout</h1>
                        <button onClick={() => router.push('/?draw=cart')} className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-50 active:scale-90"><Icons.Close /></button>
                    </div>
                    <div className="mb-4 flex items-center justify-center gap-2 rounded-xl bg-red-50 py-2.5 border border-red-100/50">
                        <div className="text-red-500 animate-pulse"><Icons.Clock /></div>
                        <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">Reserve Ends: <span className="font-mono text-[12px] ml-1">{formatTime(timeLeft)}</span></span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest pb-4 pt-2">
                        <button onClick={() => router.push('/?draw=cart')} className="flex items-center gap-2 text-[#007DFE]">
                            <Icons.Check /> <span>1. Cart</span>
                        </button>
                        <div className="h-[1px] flex-1 mx-4 bg-gray-100" />
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${!receipt ? 'bg-blue-50 text-[#007DFE]' : 'text-gray-300 opacity-60'}`}>
                            <div className={`h-1.5 w-1.5 rounded-full ${!receipt ? 'bg-[#007DFE]' : 'bg-gray-200'}`} /> <span>2. Ship</span>
                        </div>
                        <div className="h-[1px] flex-1 mx-4 bg-gray-100" />
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${receipt ? 'bg-blue-50 text-[#007DFE]' : 'text-gray-300 opacity-60'}`}>
                            <div className={`h-1.5 w-1.5 rounded-full ${receipt ? 'bg-[#007DFE]' : 'bg-gray-200'}`} /> <span>3. Pay</span>
                        </div>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-xl space-y-4 px-4 py-6">
                <section className="rounded-[32px] border border-gray-50 bg-white p-7 shadow-sm">
                    <div className="mb-8 flex items-center justify-between">
                        <h2 className="text-[18px] font-black tracking-tighter uppercase">Shipping</h2>
                        <button onClick={() => { if (navigator.geolocation) navigator.geolocation.getCurrentPosition(pos => setAddress(p => ({ ...p, manualDetail: `GPS: ${pos.coords.latitude}, ${pos.coords.longitude}` }))) }}
                            className="flex items-center gap-1.5 rounded-full bg-[#E31E24]/5 px-4 py-2 text-[10px] font-black text-[#E31E24] active:scale-95 transition-all uppercase">
                            <Icons.MapPin /> GPS
                        </button>
                    </div>
                    <div className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <input placeholder="Full Name *" value={address.name} onChange={e => setAddress({ ...address, name: e.target.value })} className="h-14 w-full rounded-2xl bg-gray-50 px-5 text-[14px] font-bold outline-none border-2 border-transparent focus:border-blue-100 transition-all placeholder:text-gray-300" />
                            <input placeholder="Phone (+63) *" value={address.phone} onChange={e => setAddress({ ...address, phone: e.target.value })} className="h-14 w-full rounded-2xl bg-gray-50 px-5 text-[14px] font-bold outline-none border-2 border-transparent focus:border-blue-100 transition-all placeholder:text-gray-300" />
                        </div>
                        {['province', 'city', 'barangay'].map((key) => {
                            const isManualMode = address.isManual[key as keyof typeof address.isManual];
                            const isDisabled = !isManualMode && ((key === 'city' && !address.province) || (key === 'barangay' && !address.city));
                            return (
                                <div key={key} className="space-y-2">
                                    <div className="flex justify-between items-center px-1">
                                        <label className="text-[10px] font-black text-gray-300 uppercase tracking-widest">{key}</label>
                                        <button onClick={() => setAddress({ ...address, isManual: { ...address.isManual, [key as keyof typeof address.isManual]: !isManualMode }, [key as keyof Omit<typeof address, 'isManual'>]: '' })}
                                            className="text-[10px] font-black text-[#E31E24] px-2 py-1 uppercase active:scale-90 transition-all">
                                            {isManualMode ? '[List]' : '[Manual]'}
                                        </button>
                                    </div>
                                    {!isManualMode ? (
                                        <div onClick={() => { if (!isDisabled) { (document.activeElement as HTMLElement) ?.blur(); setActivePicker(key); } }}
                                            className={`h-14 w-full rounded-2xl bg-gray-50 px-5 flex items-center justify-between transition-all border-2 border-transparent ${isDisabled ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer active:border-blue-100 hover:bg-gray-100/50'}`}>
                                            <span className={`text-[14px] font-bold ${!address[key as keyof Omit<typeof address, 'isManual'>] ? 'text-gray-300' : 'text-black'}`}>{address[key as keyof Omit<typeof address, 'isManual'>] || `Select ${key} *`}</span>
                                            <Icons.ChevronDown />
                                        </div>
                                    ) : (
                                            <input placeholder={`Type ${key} *`} className="h-14 w-full rounded-2xl bg-gray-50 px-5 text-[14px] font-bold outline-none border-2 border-transparent focus:border-blue-100" value={address[key as keyof Omit<typeof address, 'isManual'>] as string} onChange={e => setAddress({ ...address, [key as keyof Omit<typeof address, 'isManual'>]: e.target.value })} />
                                        )}
                                </div>
                            );
                        })}
                        <textarea placeholder="Street / House No. / Landmark *" className="min-h-[100px] w-full rounded-2xl bg-gray-50 p-5 text-[14px] font-bold outline-none resize-none border-2 border-transparent focus:border-blue-100 placeholder:text-gray-300" value={address.manualDetail} onChange={(e) => setAddress({ ...address, manualDetail: e.target.value })} />
                    </div>
                </section>

                <section className="rounded-[32px] border border-gray-50 bg-white p-7 shadow-sm">
                    <h2 className="mb-6 text-[18px] font-black tracking-tighter uppercase">Payment Method</h2>
                    <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-4">
                        {['GCASH', 'MAYA', 'ALIPAY', 'BANK'].map(id => {
                            const isActive = activeMethod === id;
                            const theme = getMethodTheme(id);
                            if (settings && !settings.paymentInfo ?.[`${id.toLowerCase()}Enabled`]) return null;
                            return (
                                <button key={id} onClick={() => setActiveMethod(id)}
                                    style={{ backgroundColor: isActive ? theme.color : '#F9FAFB', color: isActive ? 'white' : '#CBD5E1' }}
                                    className={`flex-shrink-0 rounded-2xl px-8 h-12 text-[11px] font-black transition-all active:scale-95 ${isActive ? 'shadow-lg shadow-black/10' : ''}`}>
                                    {id}
                                </button>
                            );
                        })}
                    </div>

                    {currentPay && (
                        <div className="mt-2 p-6 sm:p-8 relative overflow-hidden text-white transition-all duration-500 shadow-2xl"
                            style={{ backgroundColor: getMethodTheme(activeMethod).color, borderRadius: '32px' }}>
                            <div className="relative z-10 grid grid-cols-[1fr_auto] gap-4 sm:gap-6 items-start">
                                <div className="space-y-6 text-left">
                                    <div><p className="text-[10px] font-black uppercase opacity-60 tracking-widest mb-1">Beneficiary</p><p className="text-[18px] font-black leading-tight">{currentPay.name || 'SolarMall PH'}</p></div>
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-black uppercase opacity-60 tracking-widest">Account Number</p>
                                        <div className="flex items-center gap-3">
                                            <span className="text-[24px] font-black tracking-tighter leading-none">{currentPay.num}</span>
                                            <button onClick={() => { navigator.clipboard.writeText(currentPay.num || ''); setCopied(true); setTimeout(() => setCopied(false), 2000) }} className="p-2.5 rounded-xl bg-white/20 active:scale-90 transition-all relative">
                                                <Icons.Copy />
                                                {copied && <span className="absolute -top-10 left-1/2 -translate-x-1/2 rounded-lg bg-white px-2 py-1 text-[8px] font-black text-black">COPIED</span>}
                                            </button>
                                        </div>
                                    </div>
                                    {activeMethod === 'BANK' && (
                                        <div className="pt-4 border-t border-white/10 space-y-1">
                                            <p className="text-[10px] font-black opacity-60 uppercase">Bank: {currentPay.bank}</p>
                                            <p className="text-[10px] font-black opacity-60 uppercase">SWIFT: {currentPay.swift}</p>
                                        </div>
                                    )}
                                </div>
                                {currentPay.qr && (
                                    <div className="w-[100px] h-[100px] rounded-3xl bg-white p-2.5 shadow-inner border-4 border-white/20">
                                        <Image src={currentPay.qr} alt="QR" width={100} height={100} className="object-contain" />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </section>

                <section className={`rounded-[32px] border p-7 shadow-sm transition-all bg-white ${receipt ? 'border-green-100' : 'border-gray-50'}`}>
                    <h2 className="mb-4 text-[16px] font-black tracking-tighter uppercase">Payment Screenshot *</h2>
                    <div onClick={() => !isSubmitting && !isExpired && fileInputRef.current ?.click()}
                        className={`group relative flex min-h-[160px] flex-col items-center justify-center rounded-[28px] overflow-hidden bg-gray-50 border-2 border-dashed border-gray-100`}>
                        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => setReceipt(e.target.files ?.[0] || null)} />
                        {previewUrl && <div className="absolute inset-0 z-0"><Image src={previewUrl} alt="Preview" fill className="object-cover opacity-80" /></div>}
                        <div className="relative z-10">
                            {receipt ? <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-green-500 shadow-2xl border-4 border-green-50"><Icons.Check /></div> : <div className="text-center p-4"><Icons.Upload /><p className="text-[10px] font-black text-gray-400 uppercase">Tap to Upload</p></div>}
                        </div>
                    </div>
                </section>

                <section className="rounded-[32px] border border-gray-50 bg-white p-8 shadow-sm">
                    <div className="mb-8 space-y-4">
                        <div className="flex justify-between text-[13px] font-bold text-gray-400 uppercase"><span>Subtotal</span><span>₱ {subtotal.toLocaleString()}</span></div>
                        <div className="flex justify-between text-[13px] font-bold text-gray-400 uppercase"><span>Due on Delivery</span><span>₱ {totalBalance.toLocaleString()}</span></div>
                        <div className="pt-6 border-t border-gray-50">
                            <p className="text-[11px] font-black text-[#E31E24] mb-1 uppercase">Pay Today</p>
                            <p className="text-[38px] font-black leading-none tracking-tighter text-[#007DFE]">₱ {totalDueNow.toLocaleString()}</p>
                        </div>
                    </div>

                    <button
                        onClick={handlePlaceOrder}
                        disabled={!isFormValid || isSubmitting || isExpired}
                        className={`h-16 w-full rounded-2xl text-[18px] font-black text-white transition-all
                        ${isFormValid && !isSubmitting && !isExpired ? 'bg-[#E31E24] shadow-2xl animate-pulse-shadow' : 'bg-gray-200 opacity-60'}`}
                    >
                        {isSubmitting ? <Icons.Spinner /> : 'PLACE ORDER NOW →'}
                    </button>
                </section>
            </main>

            <style jsx global>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                @keyframes pulse-shadow {
                  0% { box-shadow: 0 0 0 0 rgba(227, 30, 36, 0.4); }
                  70% { box-shadow: 0 0 0 20px rgba(227, 30, 36, 0); }
                  100% { box-shadow: 0 0 0 0 rgba(227, 30, 36, 0); }
                }
                .animate-pulse-shadow { animation: pulse-shadow 2.5s infinite; }
            `}</style>
        </div>
    )
}