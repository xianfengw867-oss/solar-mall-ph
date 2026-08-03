'use client'

import React, { useState, useEffect } from 'react'

/**
 * COMPONENT: SupportHub
 * VERSION: 471
 * DESCRIPTION: 菲律宾客服中心。实现方案 B：点击后激活慢速呼吸灯。
 */

interface SupportHubProps {
    productName?: string;
    productModel?: string;
    module?: 'mall' | 'generator';
}

export default function SupportHub({ productName = "Solar Energy Systems", productModel = "", module = 'mall' }: SupportHubProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [hasContacted, setHasContacted] = useState(false)

    const contacts = {
        mall: {
            whatsapp: '639171234567',
            viber: '639171234567',
            messenger: 'SolarMallPH.Sales',
        },
        generator: {
            whatsapp: '639177654321',
            viber: '639177654321',
            messenger: 'SolarMallPH.Installations',
        }
    }

    const config = contacts[module];

    const shareText = encodeURIComponent(`Hi SolarMall! I'm interested in: ${productName} ${productModel ? `(Model: ${productModel})` : ''}. Can you help me?`)

    const handleChannelClick = (link: string) => {
        setHasContacted(true) // 方案 B 核心：激活联系状态
        window.open(link, '_blank')
    }

    const channels = [
        {
            name: 'Messenger',
            color: 'bg-[#0084FF]',
            icon: <path d="M12 2C6.477 2 2 6.145 2 11.258c0 2.908 1.462 5.503 3.746 7.225v2.901a.71.71 0 0 0 1.055.626l3.225-1.782c.633.176 1.298.271 1.974.271 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2zm1.03 12.01l-2.584-2.754-5.045 2.754 5.548-5.894 2.584 2.754 5.045-2.754-5.548 5.894z" />,
            link: `https://m.me/${config.messenger}`,
        },
        {
            name: 'WhatsApp',
            color: 'bg-[#25D366]',
            icon: <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />,
            link: `https://wa.me/${config.whatsapp}?text=${shareText}`,
        },
        {
            name: 'Viber',
            color: 'bg-[#7360f2]',
            icon: <path d="M18.14 16.77c-.55-.41-1.12-.8-1.67-1.19a1.54 1.54 0 0 0-2.14.23 4.41 4.41 0 0 1-.82.78c-.28.18-.58.11-1-.07a10.45 10.45 0 0 1-4.08-3.4c-.27-.37-.36-.72-.17-1a5 5 0 0 1 .74-.83 1.55 1.55 0 0 0 .23-2.13c-.39-.56-.78-1.13-1.19-1.67a1.54 1.54 0 0 0-2.13-.23 4.86 4.86 0 0 1-.89.65 3.32 3.32 0 0 0-1.17 1.83 8.35 8.35 0 0 0 .53 4.54 14.73 14.73 0 0 0 3.73 5.37 14.54 14.54 0 0 0 5.4 3.72 8.31 8.31 0 0 0 4.54.53 3.32 3.32 0 0 0 1.83-1.17 4.86 4.86 0 0 1 .65-.89 1.54 1.54 0 0 0-.23-2.13zM14.65 8.35A3.67 3.67 0 0 1 18.3 12m-5.3-7A7 7 0 0 1 20 12m-8.6-8.6A10.3 10.3 0 0 1 21.6 12" />,
            link: `viber://chat?number=${config.viber}`,
        }
    ]

    return (
        <div className="fixed bottom-32 right-6 z-[90] flex flex-col items-center gap-4">
            {/* 展开菜单 */}
            <div className={`flex flex-col gap-3 transition-all duration-300 ${isOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-50 translate-y-10 pointer-events-none'}`}>
                {channels.map((ch) => (
                    <button
                        key={ch.name}
                        onClick={() => handleChannelClick(ch.link)}
                        className={`${ch.color} w-12 h-12 rounded-full shadow-lg flex items-center justify-center text-white hover:scale-110 transition-transform group relative`}
                    >
                        <svg width="24" height="24" fill="currentColor" viewBox="0 0 24 24">{ch.icon}</svg>
                        <span className="absolute right-16 bg-white text-slate-900 px-3 py-1 rounded-lg text-[10px] font-black shadow-sm border border-slate-100 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                            {ch.name}
                        </span>
                    </button>
                ))}
            </div>

            {/* 主按钮 */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`w-14 h-14 rounded-full shadow-xl flex items-center justify-center text-white transition-all duration-500 relative ${isOpen ? 'bg-slate-800 rotate-180' : 'bg-[#004098]'} ${(!isOpen && hasContacted) ? 'animate-pulse ring-4 ring-blue-100' : ''}`}
            >
                {isOpen ? (
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                ) : (
                        <div className="relative">
                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
                            {/* 方案 B：初始静态，只有未咨询时显示小红点（非闪烁），咨询后红点消失改为按钮呼吸 */}
                            {!hasContacted && (
                                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-[#004098]" />
                            )}
                        </div>
                    )}
            </button>
        </div>
    )
}