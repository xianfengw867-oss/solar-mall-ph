'use client'

import React, { useState } from 'react'
import { useCart } from '@/context/CartContext'

/**
 * COMPONENT NAME: ProductDetailDesktop
 * VERSION: V466 (Sovereign View - Desktop)
 * DESCRIPTION: 清理前端职能越位。移除本地库存推演逻辑，全面对齐后端全量审计数据。
 * 变更点：
 * 1. 废除 physicalStock, availableStock, isHeld 等本地推导字段。
 * 2. 核心状态简化为 ATS (Available To Sell) 驱动。
 * 3. 完美保留 V464/V465 的所有视觉信任锚点与规格模块。
 */

interface ProductDetailDesktopProps {
    product: any
    carouselImages: { url: string }[]
    srp: number
    ourPrice: number
    sourcingPrice: number
    saveAmount: number
    sourcingSave: number
}

export default function ProductDetailDesktop({
    product,
    carouselImages,
    srp,
    ourPrice,
    sourcingPrice,
}: ProductDetailDesktopProps) {
    const [mainImage, setMainImage] = useState(carouselImages[0]?.url || '')
    const { addToCart } = useCart()
    const [addedType, setAddedType] = useState<string | null>(null)

    // 计算代采节省百分比
    const sourcingDiscount = ourPrice > 0 ? Math.round(((ourPrice - sourcingPrice) / ourPrice) * 100) : 0
    const deliveryCycle = product.sourcingCycle || "25-35 Days"

    // --- V466 简化库存逻辑：只读取，不计算 ---
    // ats 应当是后端通过 InventoryLogs 审计出的实时可用量
    const ats = Number(product.ats_snapshot) || 0
    const allowBackorder = product.allowBackorder || false
    const isBuyable = allowBackorder || ats > 0
    const stockStatusLabel = allowBackorder 
        ? 'Backorder Available' 
        : (ats > 0 ? 'In Stock - Ready to Ship' : 'Out of Stock')
    // ---------------------------------------

    const handleAddToCart = (type: 'READY_STOCK' | 'SOURCING') => {
        if (type === 'READY_STOCK' && !isBuyable) {
            window.alert("This item is currently out of stock.")
            return
        }
        addToCart(product, type, 1)
        setAddedType(type)
        setTimeout(() => setAddedType(null), 2000)
    }

    return (
        <div className="bg-[#f8fafc] min-h-screen py-10">
            <div className="max-w-7xl mx-auto px-6">
                <div className="flex flex-col lg:flex-row gap-10">

                    {/* 左侧：画廊区 */}
                    <div className="lg:w-3/5 space-y-4">
                        <div className="bg-white rounded-3xl overflow-hidden border border-slate-200 aspect-square flex items-center justify-center p-6 shadow-sm">
                            <img src={mainImage} alt={product.name} className="max-w-full max-h-full object-contain transition-all duration-300 hover:scale-105" />
                        </div>
                        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                            {carouselImages.map((img, idx) => (
                                <div
                                    key={idx}
                                    onMouseEnter={() => setMainImage(img.url)}
                                    className={`w-20 h-20 rounded-xl border-2 cursor-pointer flex-none bg-white p-1 transition-all ${mainImage === img.url ? 'border-[#ea580c]' : 'border-slate-200 opacity-70 hover:opacity-100'}`}
                                >
                                    <img src={img.url} className="w-full h-full object-contain" alt="thumbnail" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* 右侧：决策区 */}
                    <div className="lg:w-2/5 space-y-6">
                        <div className="sticky top-28 space-y-6">
                            <div className="space-y-2">
                                <div className="flex items-center gap-3">
                                    <span className="bg-[#004098] text-white px-3 py-1 rounded text-xs font-black tracking-widest uppercase">{product.brand?.name}</span>
                                    <span className="text-slate-400 text-sm font-bold tracking-tight">MODEL: {product.model}</span>
                                </div>
                                <h1 className="text-3xl font-black text-slate-900 leading-tight">{product.displayName}</h1>
                            </div>

                            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xl">
                                <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                                    <span className="text-slate-500 font-bold text-sm">Suggested Retail (SRP)</span>
                                    <span className="text-slate-400 line-through font-black">₱{srp.toLocaleString()}</span>
                                </div>

                                <div className="p-6 space-y-6">
                                    {/* Ready Stock Price */}
                                    <div className="flex items-center justify-between group">
                                        <div className="space-y-1">
                                            <div className="text-[#004098] font-black text-lg">Ready Stock Price</div>
                                            <div className="text-2xl font-black text-slate-900">₱{ourPrice.toLocaleString()}</div>
                                            <div className="flex flex-col gap-1 mt-2">
                                                <div className={`text-xs font-bold flex items-center gap-1 ${isBuyable ? 'text-[#22c55e]' : 'text-slate-400'}`}>
                                                    ● {stockStatusLabel}
                                                </div>
                                                <div className="text-[#004098] text-[11px] font-black bg-blue-50 px-2 py-0.5 rounded-md inline-flex items-center gap-1 w-fit border border-blue-100 mt-1">
                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                                                    Warranty: {product.warranty}
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleAddToCart('READY_STOCK')}
                                            className={`px-8 py-3 rounded-xl font-black transition-all min-w-[160px] ${isBuyable ? 'bg-[#004098] hover:bg-[#003380] text-white transform hover:-translate-y-1 shadow-lg shadow-blue-100' : 'bg-slate-200 text-slate-500 shadow-inner'}`}
                                        >
                                            {addedType === 'READY_STOCK' ? '✓ ADDED' : (!isBuyable ? 'OUT OF STOCK' : 'ADD TO CART')}
                                        </button>
                                    </div>

                                    <div className="h-px bg-slate-100 w-full" />

                                    {/* Sourcing Price */}
                                    <div className="relative bg-orange-50 border-2 border-orange-400 rounded-2xl p-5 space-y-4">
                                        <div className="absolute -top-3 right-6 bg-orange-500 text-white px-3 py-1 rounded-full text-xs font-black animate-bounce">BEST VALUE</div>
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-orange-600 font-black text-lg">Sourcing Price</div>
                                                <div className="flex items-baseline gap-2">
                                                    <span className="text-3xl font-black text-slate-900">₱{sourcingPrice.toLocaleString()}</span>
                                                    <span className="text-orange-600 font-black text-lg italic">{sourcingDiscount}% OFF</span>
                                                </div>
                                                <div className="text-slate-500 text-xs font-bold mt-1">Est. Delivery: <span className="text-orange-600 underline">{deliveryCycle}</span></div>
                                            </div>
                                            <button onClick={() => handleAddToCart('SOURCING')} className="bg-[#ea580c] hover:bg-[#d44d0b] text-white px-8 py-4 rounded-xl font-black shadow-lg shadow-orange-200 transition-all transform hover:-translate-y-1 min-w-[160px]">
                                                {addedType === 'SOURCING' ? '✓ ADDED' : 'PRE-ORDER'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-[#004098] rounded-3xl p-6 text-white">
                                <h3 className="text-lg font-black mb-4 flex items-center gap-2 text-orange-400">
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /></svg>
                                    Why SolarMall Sourcing?
                                </h3>
                                <div className="grid grid-cols-1 gap-4 text-sm opacity-90">
                                    <div className="flex gap-3"><div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs flex-none">1</div><p><span className="font-bold text-orange-300">Direct Factory:</span> No middleman markups.</p></div>
                                    <div className="flex gap-3"><div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs flex-none">2</div><p><span className="font-bold text-orange-300">Volume Power:</span> Wholesale prices for retail orders.</p></div>
                                    <div className="flex gap-3"><div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs flex-none">3</div><p><span className="font-bold text-orange-300">100% Savings:</span> Logistics efficiency passed to you.</p></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 下方：规格详情 */}
                <div className="mt-16 bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
                    <h2 className="text-2xl font-black text-slate-900 mb-8 flex items-center gap-3">
                        <div className="w-2 h-8 bg-orange-500 rounded-full" />
                        Technical Specifications
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-4">
                        {product.specs?.map((s: any) => (
                            <div key={s.id} className="flex justify-between items-center py-3 border-b border-slate-100 hover:bg-slate-50 transition-colors px-2 rounded-lg">
                                <span className="text-slate-500 font-bold">{s.specLabel?.name}</span>
                                <span className="text-slate-900 font-black">{s.value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}