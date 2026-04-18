'use client'

import React, { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Carousel from '@/components/Carousel'
import ProductDetailDesktop from '@/components/ProductDetailDesktop'
import RelatedProducts from '@/components/RelatedProducts'
import { useCart } from '@/context/CartContext'

/**
 * VERSION: V502 (Sovereign View Edition)
 * DESCRIPTION: 清理前端职能越位。前端不再“推算”库存状态，只负责“读取”后端真理源。
 * 变更点：
 * 1. 移除了复杂的 isHeld, physicalStock 逻辑推演。
 * 2. 核心状态简化为 ATS (Available To Sell) 驱动。
 * 3. 完整继承 V476 的极致移动端交互体验。
 */

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = use(params)
    const router = useRouter()
    const { addToCart } = useCart()

    const [product, setProduct] = useState<any>(null)
    const [relatedProducts, setRelatedProducts] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [isMobile, setIsMobile] = useState(true)

    const [isWhyOpen, setIsWhyOpen] = useState(false)
    const [showStickyFooter, setShowStickyFooter] = useState(false)
    const [isScrolled, setIsScrolled] = useState(false)
    const [isWishlisted, setIsWishlisted] = useState(false)

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 1024)
        const handleScroll = () => {
            const scrollPos = window.scrollY
            setIsScrolled(scrollPos > 60)
            setShowStickyFooter(scrollPos > 500)
            document.documentElement.style.setProperty('--hub-offset', scrollPos > 500 ? '90px' : '0px')
        }

        handleResize()
        window.addEventListener('resize', handleResize)
        window.addEventListener('scroll', handleScroll)

        async function fetchData() {
            try {
                setLoading(true)
                const host = window.location.host
                const protocol = window.location.protocol
                // 此处请求将包含后端审计后的 ats 字段
                const res = await fetch(`${protocol}//${host}/api/products?where[slug][equals]=${slug}`)
                const data = await res.json()

                if (data.docs ?.[0]) {
                    const mainProduct = data.docs[0]
                    setProduct(mainProduct)
                    if (mainProduct.category ?.id) {
                        const relRes = await fetch(`${protocol}//${host}/api/products?where[category][equals]=${mainProduct.category.id}&where[id][not_equals]=${mainProduct.id}&limit=6`)
                        const relData = await relRes.json()
                        setRelatedProducts(relData.docs || [])
                    }
                }
            } catch (err) { console.error(err) } finally { setLoading(false) }
        }

        fetchData()
        return () => {
            window.removeEventListener('resize', handleResize)
            window.removeEventListener('scroll', handleScroll)
            document.documentElement.style.setProperty('--hub-offset', '0px')
        }
    }, [slug])

    if (loading) return <div className="p-20 text-center font-black text-[#004098] animate-pulse italic">REFINING STOCK TRUTH...</div>
    if (!product) return <div className="p-20 text-center">Product Not Found</div>

    // 价格与参数解析
    const srp = product.retailPrice || 0
    const readyPrice = product.price || 0
    const sourcingPrice = product.priceSourcing || 0
    const discountPercent = readyPrice > 0 ? Math.round(((readyPrice - sourcingPrice) / readyPrice) * 100) : 0
    const warranty = product.warranty || '5 Years'
    const cycle = product.sourcingCycle || '25-35 Days'
    const carouselImages = product.images ?.map((img: any) => img.image) || []

    // --- V502 简化库存逻辑：只读取，不计算 ---
    // ats 应由后端在获取 Product 时动态审计 InventoryLogs 得出
    const ats = Number(product.ats_snapshot) || 0
    const allowBackorder = product.allowBackorder || false
    const isBuyable = allowBackorder || ats > 0
    const stockStatusLabel = allowBackorder ? 'BACKORDER' : (ats > 0 ? 'IN STOCK' : 'OUT OF STOCK')
    // ---------------------------------------

    if (!isMobile) {
        return <ProductDetailDesktop product={product} carouselImages={carouselImages} srp={srp} ourPrice={readyPrice} sourcingPrice={sourcingPrice} saveAmount={srp - readyPrice} sourcingSave={readyPrice - sourcingPrice} />
    }

    return (
        <div className="mobile-ux-v502 pb-36 bg-[#f8fafc]">
            <style jsx global>{`
                .fixed.bottom-8, .fixed.bottom-32 { transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1) !important; transform: translateY(calc(-1 * var(--hub-offset, 0px))); }
                .sticky-header { position: fixed; top: 0; left: 0; right: 0; height: 50px; background: #004098; display: flex; align-items: center; justify-content: center; z-index: 110; transform: translateY(${isScrolled ? '0' : '-100%'}); transition: transform 0.3s ease; }
                .nav-logo { height: 18px; filter: brightness(0) invert(1); }
                .back-trigger { position: fixed; top: 12px; left: 16px; z-index: 120; color: white; }
                .price-stack { background: white; border-radius: 24px; padding: 20px; margin: 12px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); border: 1px solid #f1f5f9; }
                .heart-pop { animation: heartPop 0.3s cubic-bezier(0.17, 0.89, 0.32, 1.49); }
                @keyframes heartPop { 0% { transform: scale(1); } 50% { transform: scale(1.4); } 100% { transform: scale(1); } }
            `}</style>

            <header className="sticky-header">
                <img src="/logo.png" alt="SolarMallPH" className="nav-logo" />
            </header>

            <button className={`back-trigger ${!isScrolled ? 'bg-black/20 rounded-full p-1.5 backdrop-blur-sm' : ''}`} onClick={() => router.back()}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M15 18l-6-6 6-6" /></svg>
            </button>

            <section className="bg-white"><Carousel images={carouselImages} /></section>

            <section className="px-6 pt-6">
                <div className="flex items-center gap-2 mb-3">
                    <span className="text-[#004098] bg-blue-50 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">{product.brand ?.name}</span>
                    <span className="text-slate-300 text-[10px] font-bold">MODEL: {product.model}</span>
                </div>
                <h1 className="text-2xl font-black text-slate-900 leading-tight mb-2">{product.displayName}</h1>
            </section>

            <section className="price-stack">
                <div className="flex justify-between items-center mb-5 px-1 border-b border-slate-50 pb-3">
                    <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Suggested Retail (SRP)</span>
                    <span className="text-slate-400 font-bold line-through italic">₱{srp.toLocaleString()}</span>
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mb-3 flex justify-between items-center">
                    <div>
                        <div className="flex items-center gap-1.5 mb-1">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">Ready Stock Price</p>
                            <span className={`w-1.5 h-1.5 rounded-full ${isBuyable ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></span>
                        </div>
                        <p className={`text-2xl font-black ${isBuyable ? 'text-[#004098]' : 'text-slate-400'}`}>₱{readyPrice.toLocaleString()}</p>
                        <p className={`text-[9px] font-bold mt-1 ${isBuyable ? 'text-green-600' : 'text-slate-400'}`}>{stockStatusLabel}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-[9px] font-bold text-slate-400 uppercase">Warranty</p>
                        <p className="text-xs font-black text-blue-600 underline underline-offset-4 decoration-blue-200">🛡️ {warranty}</p>
                    </div>
                </div>

                <div className="bg-orange-50/50 border border-orange-100 rounded-2xl p-4 flex justify-between items-center relative overflow-hidden">
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-1">
                            <p className="text-[10px] font-black text-[#ea580c] uppercase tracking-tighter">Sourcing Price</p>
                            {discountPercent > 0 && <span className="bg-[#ea580c] text-white text-[9px] font-black px-1.5 py-0.5 rounded italic shadow-sm">{discountPercent}% OFF</span>}
                        </div>
                        <p className="text-2xl font-black text-[#ea580c]">₱{sourcingPrice.toLocaleString()}</p>
                    </div>
                    <div className="text-right relative z-10">
                        <p className="text-[9px] font-bold text-slate-400 uppercase">Lead Time</p>
                        <p className="text-xs font-black text-[#ea580c]">🕒 {cycle}</p>
                    </div>
                </div>
            </section>

            <section className="mx-3 mb-6">
                <div onClick={() => setIsWhyOpen(!isWhyOpen)} className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-4 flex items-center justify-between cursor-pointer shadow-lg shadow-orange-100 active:scale-[0.98] transition-all">
                    <div className="flex items-center gap-3"><div className="bg-white/20 p-2 rounded-xl">✨</div><span className="text-sm font-black text-white">Why SolarMall Sourcing?</span></div>
                    <div className="bg-white px-3 py-1.5 rounded-xl text-[10px] font-black text-orange-600 flex items-center gap-2 shadow-inner">View Benefits <span>{isWhyOpen ? '↑' : '↓'}</span></div>
                </div>
                <div className={`transition-all duration-500 ease-in-out ${isWhyOpen ? 'max-h-[500px] opacity-100 p-5 mt-[-10px] pt-7' : 'max-h-0 opacity-0'} bg-white border-x border-b border-orange-100 rounded-b-2xl overflow-hidden`}>
                    <div className="space-y-5">
                        <div className="flex gap-4"><span className="text-orange-500 font-black italic">01</span><p className="text-xs font-bold text-slate-600 leading-relaxed">Direct Factory Pricing: Skip middleman markups.</p></div>
                        <div className="flex gap-4"><span className="text-orange-500 font-black italic">02</span><p className="text-xs font-bold text-slate-600 leading-relaxed">Bulk Volume Leverage: Secure the lowest container rates.</p></div>
                        <div className="flex gap-4"><span className="text-orange-500 font-black italic">03</span><p className="text-xs font-bold text-slate-600 leading-relaxed">Official Warranty: 100% genuine brand support.</p></div>
                    </div>
                </div>
            </section>

            <section className="px-6 mb-10">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Technical Specs</h3>
                <div className="space-y-4">
                    {product.specs ?.map((s: any) => (
                        <div key={s.id} className="flex justify-between items-end border-b border-slate-100 pb-2">
                            <span className="text-xs text-slate-500 font-bold">{s.specLabel ?.name}</span>
                            <span className="text-xs text-slate-900 font-black">{s.value}</span>
                        </div>
                    ))}
                </div>
            </section>

            <RelatedProducts products={relatedProducts} />

            <footer className={`fixed bottom-0 left-0 right-0 h-[85px] bg-white border-t border-slate-100 px-4 flex items-center gap-3 z-[100] transition-transform duration-500 ease-out ${showStickyFooter ? 'translate-y-0' : 'translate-y-full'}`}>
                <button onClick={() => setIsWishlisted(!isWishlisted)} className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${isWishlisted ? 'bg-red-50 text-red-500' : 'bg-slate-50 text-slate-400 border border-slate-100'}`}>
                    <svg className={isWishlisted ? 'heart-pop' : ''} width="28" height="28" viewBox="0 0 24 24" fill={isWishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l8.84-8.84 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>
                </button>

                <div className="flex-1 flex gap-2">
                    <button
                        onClick={() => {
                            if (!isBuyable) {
                                window.alert("Sorry, this item is currently unavailable.")
                                return
                            }
                            addToCart(product, 'READY_STOCK', 1)
                        }}
                        className={`flex-1 h-14 rounded-2xl flex flex-col items-center justify-center transition-all ${isBuyable ? 'bg-[#004098] text-white active:scale-95 shadow-lg shadow-blue-100' : 'bg-slate-200 text-slate-500'}`}
                    >
                        <span className="text-[12px] font-black uppercase tracking-tighter">{isBuyable ? 'Ready Price' : 'Sold Out'}</span>
                        <span className="text-[10px] font-bold opacity-60">₱{readyPrice.toLocaleString()}</span>
                    </button>

                    <button onClick={() => addToCart(product, 'SOURCING', 1)} className="flex-1 h-14 bg-[#ea580c] rounded-2xl text-white flex flex-col items-center justify-center shadow-lg shadow-orange-100 active:scale-95 transition-all">
                        <span className="text-[12px] font-black uppercase tracking-tighter">Sourcing</span>
                        <span className="text-[10px] font-bold opacity-60">₱{sourcingPrice.toLocaleString()}</span>
                    </button>
                </div>
            </footer>
        </div>
    )
}