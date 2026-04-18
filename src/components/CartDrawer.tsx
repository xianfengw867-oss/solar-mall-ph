
'use client'

import React from 'react'
import { useCart } from '@/context/CartContext'
import { useRouter } from 'next/navigation'

/**
 * VERSION: V5.1 (The Interceptor)
 * 优化：
 * 1. 【核心】拦截 Proceed 按钮，强制通过 Context 的锁仓逻辑。
 * 2. 【交互】引入 isLocking 加载状态，防止重复提交。
 * 3. 【视觉】增加 "Limited Stock" 预警，当数量触达 ATS 上限时触发。
 */

export default function CartDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const {
        cart, wishlist, addToCart, updateQuantity, removeFromCart,
        totalDueNow, totalBalance, subtotal,
        isLocking, proceedToCheckout
    } = useCart()
    const router = useRouter()

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-[600] overflow-hidden">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in" onClick={onClose} />

            <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">

                {/* 1. Header (保持视觉一致性) */}
                <header className="px-5 py-3 pt-8 border-b border-slate-100 sticky top-0 bg-white z-20">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-2xl font-black text-[#ef4444] tracking-tighter italic">MY CART</h2>
                        <button onClick={onClose} className="w-9 h-9 flex items-center justify-center bg-slate-50 rounded-full border border-slate-200 text-slate-400 active:scale-90 transition-all">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 rounded-full border border-blue-100">
                            <div className="w-2 h-2 rounded-full bg-[#004098] animate-pulse" />
                            <span className="text-[11px] font-black text-[#004098] uppercase">1. Cart</span>
                        </div>
                        <div className="flex-1 h-[2px] bg-slate-100" />
                        <span className="text-[11px] font-bold text-slate-300 uppercase">2. Ship</span>
                        <div className="flex-1 h-[2px] bg-slate-100" />
                        <span className="text-[11px] font-bold text-slate-300 uppercase">3. Pay</span>
                    </div>
                </header>

                {/* 2. 商品区 */}
                <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50/10 no-scrollbar">
                    {cart.length === 0 ? (
                        <div className="py-20 text-center flex flex-col items-center">
                            <div className="text-5xl mb-4">☀️</div>
                            <p className="text-slate-400 font-black italic">Start Your Solar Journey!</p>
                        </div>
                    ) : (
                            ['READY_STOCK', 'SOURCING'].map((type) => {
                                const items = cart.filter(i => i.purchaseType === type)
                                if (items.length === 0) return null
                                const isReady = type === 'READY_STOCK'

                                return (
                                    <div key={type} className="space-y-2">
                                        <div className={`px-2 py-3 rounded-2xl border-l-[6px] bg-white shadow-sm border border-slate-100 ${isReady ? 'border-l-[#004098]' : 'border-l-[#ea580c]'}`}>
                                            <p className={`text-[10px] font-black uppercase tracking-[0.15em] mb-4 flex items-center gap-2 ${isReady ? 'text-[#004098]' : 'text-[#ea580c]'}`}>
                                                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                                {isReady ? 'Ready to Ship' : 'Sourcing Collection'}
                                            </p>
                                            {items.map((item) => {
                                                const isAtLimit = isReady && item.quantity >= item.ats_snapshot;
                                                return (
                                                    <div key={item.cartItemId} className="flex gap-4 mb-5 last:mb-0 relative">
                                                        <div className="w-16 h-16 bg-white rounded-xl border border-slate-50 p-1 flex-none shadow-sm flex items-center justify-center overflow-hidden">
                                                            {item.image ? (
                                                                <img src={item.image} alt={item.name} className="w-full h-full object-contain" />
                                                            ) : (
                                                                    <div className="w-full h-full bg-slate-50 flex flex-col items-center justify-center gap-1">
                                                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
                                                                        <span className="text-[8px] text-slate-300 font-bold uppercase">No Img</span>
                                                                    </div>
                                                                )}
                                                        </div>

                                                        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                                                            <div>
                                                                <h4 className="font-black text-slate-800 truncate text-[13px]">{item.name}</h4>
                                                                {isAtLimit && (
                                                                    <p className="text-[9px] text-red-500 font-black italic flex items-center gap-1 mt-0.5 animate-pulse">
                                                                        ⚠️ LIMITED STOCK ({item.ats_snapshot} MAX)
                                                                </p>
                                                                )}
                                                            </div>

                                                            <div className="flex items-center justify-between mt-2">
                                                                <div className="flex items-center border-2 border-slate-100 rounded-lg bg-white shadow-inner">
                                                                    <button onClick={() => updateQuantity(item.cartItemId, -1)} className="px-2 py-0.5 text-slate-400 font-black">-</button>
                                                                    <input
                                                                        type="number"
                                                                        value={item.quantity === 0 ? '' : item.quantity}
                                                                        onChange={(e) => updateQuantity(item.cartItemId, e.target.value)}
                                                                        onBlur={() => { if (item.quantity < 1) updateQuantity(item.cartItemId, 1) }}
                                                                        className="w-8 text-center text-xs font-black text-slate-900 bg-transparent border-none focus:ring-0 p-0"
                                                                    />
                                                                    <button
                                                                        onClick={() => updateQuantity(item.cartItemId, 1)}
                                                                        className={`px-2 py-0.5 font-black transition-colors ${isAtLimit ? 'text-slate-200 cursor-not-allowed' : 'text-slate-400'}`}
                                                                    >
                                                                        +
                                                                </button>
                                                                </div>
                                                                <div className="text-right">
                                                                    <div className={`font-black text-[14px] ${isReady ? 'text-[#004098]' : 'text-[#ea580c]'}`}>
                                                                        ₱{(item.price * (item.quantity || 0)).toLocaleString()}
                                                                    </div>
                                                                    {!isReady && (
                                                                        <div className="text-[#ea580c] text-[9px] font-black italic underline decoration-orange-200">DP: ₱{(item.price * (item.quantity || 0) * 0.3).toLocaleString()}</div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <button onClick={() => removeFromCart(item.cartItemId)} className="absolute -top-1 -right-1 text-slate-200 hover:text-red-500 transition-colors">
                                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4"><path d="M18 6L6 18M6 6l12 12" /></svg>
                                                        </button>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                )
                            })
                        )}

                    {/* 3. Wishlist 保持 (略，逻辑未变) */}
                    {wishlist.length > 0 && (
                        <div className="pt-2">
                            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3">Your Favorites ❤️</p>
                            <div className="flex gap-3 overflow-x-auto pb-4 no-scrollbar px-1">
                                {wishlist.map((prod) => {
                                    const prodImg = prod.images?.[0]?.image?.url || prod.images?.[0]?.url;
                                    return (
                                        <div key={prod.id} className="min-w-[130px] bg-white p-3 rounded-2xl border border-slate-100 shadow-sm active:scale-95 transition-transform">
                                            <div className="h-16 flex items-center justify-center mb-2 overflow-hidden">
                                                {prodImg ? (
                                                    <img src={prodImg} alt={prod.name} className="max-h-full object-contain" />
                                                ) : (
                                                        <div className="w-8 h-8 bg-slate-50 rounded flex items-center justify-center">
                                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /></svg>
                                                        </div>
                                                    )}
                                            </div>
                                            <p className="text-[10px] font-black text-slate-800 line-clamp-1 mb-2">{prod.displayName}</p>
                                            {/* 注意：此处 Quick Add 需传入该产品的 ats 以对齐 V4.1 Context */}
                                             <button onClick={() => addToCart(prod, 'READY_STOCK', 1)} className="w-full py-2 bg-slate-900 text-white text-[9px] font-black rounded-lg">QUICK ADD</button>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* 4. 底部结算区 (拦截点) */}
                <footer className="p-6 bg-white border-t border-slate-100 shadow-[0_-20px_50px_rgba(0,0,0,0.06)] z-20">
                    {cart.length > 0 && (
                        <div className="space-y-4">
                            <div className="flex justify-between items-end px-1 mb-2">
                                <span className="text-slate-500 font-black text-xs uppercase tracking-tight">Cart Total Value</span>
                                <span className="text-lg font-black text-slate-900 border-b-2 border-slate-100">₱{subtotal.toLocaleString()}</span>
                            </div>

                            {totalBalance > 0 && (
                                <div className="flex justify-between items-center bg-orange-50 px-4 py-2.5 rounded-2xl border border-orange-100 border-dashed">
                                    <span className="text-[#ea580c] font-black text-[10px] uppercase italic">Pay Balance on COD:</span>
                                    <span className="text-[#ea580c] font-black text-sm tracking-tight">₱{totalBalance.toLocaleString()}</span>
                                </div>
                            )}

                            <div className="bg-blue-50/50 p-4 rounded-3xl border border-blue-100 flex items-center justify-between">
                                <div>
                                    <p className="text-[#004098] font-black text-[10px] uppercase leading-none mb-1.5">Due Today</p>
                                    <p className="text-3xl font-black text-[#004098] tracking-tighter">₱{totalDueNow.toLocaleString()}</p>
                                </div>
                                <button
                                    onClick={() => proceedToCheckout()}
                                    disabled={isLocking}
                                    className={`h-14 px-8 bg-[#004098] text-white rounded-2xl font-black text-xs shadow-xl shadow-blue-200 flex items-center justify-center gap-2 transition-all uppercase tracking-widest ${isLocking ? 'opacity-70 cursor-wait' : 'active:scale-95 hover:bg-[#003078]'}`}
                                >
                                    {isLocking ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            <span>Locking...</span>
                                        </>
                                    ) : (
                                            <>
                                                <span>Proceed</span>
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
                                            </>
                                        )}
                                </button>
                            </div>
                        </div>
                    )}
                </footer>
            </div>
        </div>
    )
}
