'use client'

import React, { useState, useRef } from 'react'

/**
 * VERSION: V446_BASE
 * DESCRIPTION: 这是一个通用的、支持移动端触摸滑动的图片轮播组件。
 * 功能：支持滑动切换、点击切换、页码显示（X/Y）。
 */

interface CarouselProps {
    images: { url: string }[]
}

export default function Carousel({ images }: CarouselProps) {
    const [currentIndex, setCurrentIndex] = useState(0)
    const scrollRef = useRef<HTMLDivElement>(null)

    const handleScroll = () => {
        if (scrollRef.current) {
            const width = scrollRef.current.offsetWidth
            const index = Math.round(scrollRef.current.scrollLeft / width)
            setCurrentIndex(index)
        }
    }

    if (!images || images.length === 0) {
        return (
            <div className="w-full aspect-square bg-slate-100 flex items-center justify-center">
                <span className="text-slate-400">No Image</span>
            </div>
        )
    }

    return (
        <div className="relative w-full aspect-square bg-white overflow-hidden group">
            {/* 滚动容器 */}
            <div
                ref={scrollRef}
                onScroll={handleScroll}
                className="flex w-full h-full overflow-x-auto scroll-snap-x-mandatory scrollbar-hide"
                style={{ scrollSnapType: 'x mandatory', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
                {images.map((img, idx) => (
                    <div key={idx} className="flex-none w-full h-full snap-start flex items-center justify-center p-2">
                        <img
                            src={img.url}
                            alt={`slide-${idx}`}
                            className="max-w-full max-h-full object-contain pointer-events-none"
                        />
                    </div>
                ))}
            </div>

            {/* 图片计数器 (复刻截图中的 3/9) */}
            <div className="absolute bottom-4 right-4 bg-black/50 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-bold z-10">
                {currentIndex + 1} / {images.length}
            </div>

            <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
        </div>
    )
}