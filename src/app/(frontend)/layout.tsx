'use client'

import React, { Suspense, useState, useEffect } from 'react'
import { CartProvider } from '@/context/CartContext'
import { NavProvider, useNav } from '@/context/NavContext'
import CartDrawer from '@/components/CartDrawer'
import NavDrawer from '@/components/NavDrawer'
import SupportHub from '@/components/SupportHub'
import './globals.css'

/**
 * 内部组件：负责逻辑处理与 UI 渲染
 * 放在 RootLayout 内部以确保能够使用各种 Provider 的 Context
 */
function LayoutContent({ children }: { children: React.ReactNode }) {
  const { isNavOpen, closeNav } = useNav()
  const [menuItems, setMenuItems] = useState([])

  // 1. 从 Payload Settings 接口抓取动态菜单
  useEffect(() => {
    async function fetchMenu() {
      try {
        const host = window.location.host
        const protocol = window.location.protocol
        // 这里的路径必须与你后台 settings 的 slug 对齐
        const res = await fetch(`${protocol}//${host}/api/globals/settings`)
        const data = await res.json()
        setMenuItems(data.navMenuItems || [])
      } catch (err) {
        console.error("Layout Fetch Error:", err)
      }
    }
    fetchMenu()
  }, [])

  return (
    <>
      {/* 页面主内容 */}
      <main className="relative min-h-screen">
        {children}
      </main>

      {/* 全局公共组件 */}
      <SupportHub />

      {/* 导航抽屉：注入动态菜单数据 */}
      <NavDrawer
        isOpen={isNavOpen}
        onClose={closeNav}
        menuItems={menuItems}
      />

      {/* 购物车抽屉 (保持原有逻辑) */}
      <CartDrawer isOpen={false} onClose={() => { }} />
    </>
  )
}

/**
 * 根布局组件：Next.js 强制要求的 Default Export
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <NavProvider>
          <CartProvider>
            <Suspense fallback={<div className="flex h-screen items-center justify-center font-bold text-[#004098]">Loading...</div>}>
              <LayoutContent>
                {children}
              </LayoutContent>
            </Suspense>
          </CartProvider>
        </NavProvider>
      </body>
    </html>
  )
}