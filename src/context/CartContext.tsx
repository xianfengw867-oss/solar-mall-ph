'use client'

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'

/**
 * VERSION: V4.1 (The Stateful Warden)
 * DESCRIPTION: 核心逻辑层。在 V587 的 Session ID 复用机制基础上，强行植入 ATS 边界拦截逻辑。
 * 变更点：
 * 1. 【宪法增强】CartItem 结构引入 `ats` 字段，作为前端 UX 确定性的硬核边界。
 * 2. 【代采隔离】遵循 V2.0.2 逻辑：SOURCING 模式的库存独立，前端不对其进行 ATS 拦截。
 * 3. 【无损拦截】在 addToCart 和 updateQuantity 实施 O(1) 拦截，触达 ATS 上限即截断。
 */

export type PurchaseType = 'READY_STOCK' | 'SOURCING'

export interface CartItem {
    id: string
    cartItemId: string
    name: string
    model?: string
    image?: string
    price: number
    quantity: number
    purchaseType: PurchaseType
    depositRate: number
    ats_snapshot: number // 🚀 [GSMP 新增]: 强锚定产品实时 ats_snapshot
}

interface CartContextType {
    cart: CartItem[]
    wishlist: any[]
    isLocking: boolean
    addToCart: (product: any, type: PurchaseType, qty: number) => void
    toggleWishlist: (product: any) => void
    removeFromCart: (cartItemId: string) => void
    updateQuantity: (cartItemId: string, val: number | string) => void
    clearCart: () => void
    proceedToCheckout: () => Promise<void>
    totalItems: number
    subtotal: number
    totalDueNow: number
    totalBalance: number
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function CartProvider({ children }: { children: React.ReactNode }) {
    const router = useRouter()
    const [cart, setCart] = useState<CartItem[]>([])
    const [wishlist, setWishlist] = useState<any[]>([])
    const [isLocking, setIsLocking] = useState(false)

    useEffect(() => {
        const savedCart = localStorage.getItem('solarmall_cart')
        const savedWish = localStorage.getItem('solarmall_wishlist')
        if (savedCart) { try { setCart(JSON.parse(savedCart)) } catch (e) { } }
        if (savedWish) { try { setWishlist(JSON.parse(savedWish)) } catch (e) { } }
    }, [])

    useEffect(() => {
        localStorage.setItem('solarmall_cart', JSON.stringify(cart))
        localStorage.setItem('solarmall_wishlist', JSON.stringify(wishlist))
    }, [cart, wishlist])

    // 🚀 [GSMP 重构]: 注入 ATS 感知与拦截 (V3.1 - 计算主权对齐)
    const addToCart = (product: any, type: PurchaseType, qty: number) => {
        const cartItemId = `${product.id}-${type}`;
        const price = type === 'READY_STOCK' ? (product.price || 0) : (product.priceSourcing || product.price || 0);
        const ats = product.ats_snapshot || 0;

        setCart(prev => {
            const existing = prev.find(item => item.cartItemId === cartItemId);

            if (existing) {
                const targetQty = existing.quantity + qty;
                // 【宪法级防御】始终以购物袋内物品自身的快照为准绳
                if (type === 'READY_STOCK' && targetQty > existing.ats_snapshot) {
                    alert(`⚠️ Reached maximum available stock (${existing.ats_snapshot}).`);
                    return prev.map(item => item.cartItemId === cartItemId ? { ...item, quantity: existing.ats_snapshot } : item);
                }
                return prev.map(item => item.cartItemId === cartItemId ? { ...item, quantity: targetQty } : item);
            }

            let cappedQty = qty;
            if (type === 'READY_STOCK' && qty > ats) {
                alert(`⚠️ Only ${ats} units available.`);
                cappedQty = ats;
            }

            if (cappedQty <= 0 && type === 'READY_STOCK') return prev; // Do not add if no stock

            return [...prev, {
                id: product.id,
                cartItemId,
                name: product.displayName || product.name || 'Solar Product',
                model: product.model || 'N/A',
                image: product.images?.[0]?.image?.url || product.images?.[0]?.url || '',
                price,
                quantity: cappedQty,
                purchaseType: type,
                depositRate: type === 'READY_STOCK' ? 1 : 0.3,
                ats_snapshot: ats, // 权威的快照值
            }];
        });
    }

    const toggleWishlist = (product: any) => {
        setWishlist(prev => {
            const exists = prev.find(i => i.id === product.id)
            if (exists) return prev.filter(i => i.id !== product.id)
            return [...prev, product]
        })
    }

    // 🚀 [GSMP 重构]: 强制执行边界熔断
    const updateQuantity = (cartItemId: string, val: number | string) => {
        setCart(prev => prev.map(item => {
            if (item.cartItemId === cartItemId) {
                let newQty = item.quantity
                if (typeof val === 'string') {
                    if (val === '') return { ...item, quantity: 0 }
                    const parsed = parseInt(val)
                    newQty = isNaN(parsed) ? 0 : Math.max(0, parsed)
                } else {
                    newQty = Math.max(1, item.quantity + val)
                }

                // 【宪法级防御】越界即切断
                if (newQty > item.ats_snapshot) {
                    alert(`⚠️ Reached maximum available stock (${item.ats_snapshot}).`)
                    newQty = item.ats_snapshot
                }

                return { ...item, quantity: newQty }
            }
            return item
        }))
    }

    const removeFromCart = (cartItemId: string) => setCart(prev => prev.filter(item => item.cartItemId !== cartItemId))
    const clearCart = () => setCart([])

    /**
     * V587/V4.1: Proceed 占位 (含 Session 复用逻辑与状态机接力起点)
     */
    const proceedToCheckout = async () => {
        if (cart.length === 0 || isLocking) return
        setIsLocking(true)

        try {
            const readyStockItems = cart.filter(i => i.purchaseType === 'READY_STOCK')

            if (readyStockItems.length > 0) {
                // --- Session 复用逻辑 ---
                const savedSession = sessionStorage.getItem('current_cart_session')
                const expiresAtStr = sessionStorage.getItem('occupancy_expires')
                const isExpired = expiresAtStr ? Date.now() > parseInt(expiresAtStr) : true

                const sessionID = (!isExpired && savedSession)
                    ? savedSession
                    : `CART-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

                const res = await fetch('/api/inventory/lock-occupancy', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        items: readyStockItems.map(i => ({ id: i.id, qty: i.quantity })),
                        cartSessionID: sessionID
                    })
                })

                const data = await res.json()
                if (!res.ok) {
                    throw new Error(data.message || 'Inventory lock failed - Stock may be insufficient.')
                }

                sessionStorage.setItem('current_cart_session', sessionID)
                sessionStorage.setItem('occupancy_expires', (Date.now() + 15 * 60 * 1000).toString())
            }

            router.push('/checkout')
        } catch (err: any) {
            alert(`⚠️ ${err.message}`)
        } finally {
            setIsLocking(false)
        }
    }

    const calculation = useMemo(() => {
        let totalItems = 0; let subtotal = 0; let totalDueNow = 0; let totalBalance = 0
        cart.forEach(item => {
            const qty = item.quantity || 0
            const itemTotal = item.price * qty
            totalItems += qty
            subtotal += itemTotal
            if (item.purchaseType === 'READY_STOCK') {
                totalDueNow += itemTotal
            } else {
                totalDueNow += itemTotal * item.depositRate
                totalBalance += itemTotal * (1 - item.depositRate)
            }
        })
        return { totalItems, subtotal, totalDueNow, totalBalance }
    }, [cart])

    return (
        <CartContext.Provider value={{
            cart, wishlist, isLocking, addToCart, toggleWishlist,
            removeFromCart, updateQuantity, clearCart, proceedToCheckout, ...calculation
        }}>
            {children}
        </CartContext.Provider>
    )
}

export const useCart = () => {
    const context = useContext(CartContext)
    if (!context) throw new Error('useCart error')
    return context
}