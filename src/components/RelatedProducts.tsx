
'use client'

import React from 'react'
import { useRouter } from 'next/navigation'

/**
 * COMPONENT NAME: RelatedProducts_FinalFix
 * VERSION: V456_SCREENSHOT_ALIGNED
 * DESCRIPTION: 修复了截图中的背景变黑问题，并重塑了手机端卡片比例。
 */

interface RelatedProductsProps {
    products: any[]
}

export default function RelatedProducts({ products }: RelatedProductsProps) {
    const router = useRouter()

    if (!products || products.length === 0) return null

    return (
        // 强制指定浅色背景，防止透出底层黑色，并增加圆角容器感
        <section className="py-6 px-4 lg:px-0 bg-[#f8fafc] rounded-t-[32px] -mt-8 relative z-10 lg:mt-10 lg:bg-transparent">
            <h2 className="text-lg lg:text-xl font-black text-slate-900 mb-4 flex items-center gap-2 tracking-tight">
                <div className="w-1.5 h-5 bg-[#ea580c] rounded-full" />
                Related Products
      </h2>

            {/* 横向滚动容器 */}
            <div className="flex overflow-x-auto gap-3 pb-4 scrollbar-hide snap-x">
                {products.map((item) => {
                    const srp = item.retailPrice || 0
                    const ourPrice = item.price || 0
                    const mainImg = item.images?.[0]?.image?.url || null

          return (
                        <div
                            key={item.id}
                            onClick={() => router.push(`/products/${item.slug}`)}
                            className="flex-none w-[145px] lg:w-[185px] bg-white rounded-2xl border border-slate-100 overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all snap-start flex flex-col"
                        >
                            {/* 图片区 - 缩减高度比例，防止过于瘦长 */}
                            <div className="aspect-square bg-white flex items-center justify-center p-3 flex-none">
                                {mainImg ? (
                                    <img src={mainImg} alt={item.name} className="max-w-full max-h-full object-contain" />
                                ) : (
                                        <div className="flex flex-col items-center gap-1 opacity-20">
                                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
                                            <span className="text-[9px] font-bold">No Image</span>
                                        </div>
                                    )}
                            </div>

                            {/* 橙色 SRP 区域 (紧凑复刻) */}
                            <div className="bg-[#fff7ed] px-2.5 py-1.5 border-y border-orange-50">
                                <div className="text-[8px] text-orange-600 font-bold uppercase tracking-widest">SRP Price</div>
                                <div className="text-xs font-black text-orange-900 line-through">
                                    ₱{srp.toLocaleString()}
                                </div>
                            </div>

                            {/* 信息区 (压缩垂直间距) */}
                            <div className="p-2.5 flex-grow flex flex-col justify-between bg-white">
                                <div className="mb-2">
                                    <div className="text-[9px] font-extrabold text-[#004098] uppercase truncate mb-0.5">
                                        {item.brand?.name || 'GENERIC'}
                                    </div>
                                    {/* 强制标题高度，确保横向对齐 */}
                                    <div className="text-[11px] font-bold text-slate-800 line-clamp-2 h-7 leading-[1.25]">
                                        {item.displayName}
                                    </div>
                                </div>

                                {/* 价格区 */}
                                <div className="pt-1.5 border-t border-slate-50">
                                    <div className="text-[8px] text-slate-400 font-bold italic uppercase">Our Price</div>
                                    <div className="text-[14px] font-black text-[#b91c1c] leading-none">
                                        ₱{ourPrice.toLocaleString()}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
        </section>
    )
}
