'use client'

import React, { useState, useEffect } from 'react'

export default function TestProductPage() {
    const [product, setProduct] = useState<any>(null)
    const [mainImageIndex, setMainImageIndex] = useState(0)
    const [loading, setLoading] = useState(true)
    const [locale, setLocale] = useState('en')

    useEffect(() => {
        async function fetchProduct() {
            setLoading(true)
            try {
                const currentHost = window.location.host
                const protocol = window.location.protocol
                const apiUrl = `${protocol}//${currentHost}/api/products?limit=1&depth=3&locale=${locale}`
                const res = await fetch(apiUrl)
                const data = await res.json()
                setProduct(data.docs ?.[0] || null)
            } catch (err) {
                console.error("Fetch Error:", err)
            } finally {
                setLoading(false)
            }
        }
        fetchProduct()
    }, [locale])

    const getLabel = (data: any) => {
        if (!data) return ''
        if (typeof data === 'string') return data
        if (data.name) return typeof data.name === 'string' ? data.name : (data.name[locale] || data.name['en'] || '')
        return data[locale] || data['en'] || ''
    }

    if (loading) return <div style={{ padding: '50px', textAlign: 'center', color: '#333' }}>Updating...</div>
    if (!product) return <div style={{ padding: '50px', textAlign: 'center', color: '#333' }}>Product not found</div>

    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : ''
    const allImages = product.images || []

    const uiLabels: any = {
        en: { specs: 'Technical Specifications', order: 'Inquire on WhatsApp', model: 'Model No.', priceLabel: 'Price' },
        fil: { specs: 'Teknikal na Detalye', order: 'Mag-inquire sa WhatsApp', model: 'Model No.', priceLabel: 'Presyo' }
    }

    const whatsappNumber = "639000000000"
    const message = `Hi SolarMall PH, I am interested in: \nModel: ${product.model} \nProduct: ${getLabel(product.name)}`
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`

    return (
        <div className="container">
            <style jsx>{`
        /* 💡 强制设定全局文字颜色为深色，防止被系统暗色模式改白 */
        .container { background: #f4f7f6; min-height: 100vh; padding: 10px; font-family: sans-serif; color: #333; }
        .card { max-width: 1000px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .grid { display: grid; grid-template-columns: 1fr 1fr; }
        
        .thumb-scroll { width: 100%; overflow-x: auto; white-space: nowrap; padding: 10px 0; -webkit-overflow-scrolling: touch; }
        .thumb-item { display: inline-block; width: 65px; height: 65px; margin-right: 10px; border: 2px solid #eee; border-radius: 6px; overflow: hidden; cursor: pointer; }
        .thumb-item.active { border-color: #f97316; }

        .info-box h1 { color: #111 !important; font-size: 32px; margin: 5px 0; }
        .info-box p { color: #555 !important; }
        .spec-label { color: #666 !important; }
        .spec-value { color: #111 !important; font-weight: bold; }

        @media (max-width: 768px) { .grid { grid-template-columns: 1fr; } }
      `}</style>

            {/* 语言切换 */}
            <div style={{ maxWidth: '1000px', margin: '0 auto 10px auto', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button onClick={() => setLocale('en')} style={{ padding: '6px 12px', background: locale === 'en' ? '#333' : '#fff', color: locale === 'en' ? '#fff' : '#333', border: '1px solid #ddd', borderRadius: '4px' }}>EN</button>
                <button onClick={() => setLocale('fil')} style={{ padding: '6px 12px', background: locale === 'fil' ? '#333' : '#fff', color: locale === 'fil' ? '#fff' : '#333', border: '1px solid #ddd', borderRadius: '4px' }}>FIL</button>
            </div>

            <div className="card">
                <div className="grid">
                    <div style={{ padding: '20px', borderRight: '1px solid #f0f0f0' }}>
                        <div style={{ width: '100%', aspectRatio: '1/1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {allImages[mainImageIndex] ?.image ?.url && (
                                <img src={`${currentOrigin}${allImages[mainImageIndex].image.url}`} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                            )}
                        </div>
                        <div className="thumb-scroll">
                            {allImages.map((img: any, i: number) => (
                                <div key={i} onClick={() => setMainImageIndex(i)} className={`thumb-item ${mainImageIndex === i ? 'active' : ''}`}>
                                    <img src={`${currentOrigin}${img.image ?.url}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="info-box" style={{ padding: '40px' }}>
                        <div style={{ color: '#f97316', fontWeight: 'bold', fontSize: '13px' }}>{getLabel(product.brand)}</div>
                        <h1>{product.model}</h1>
                        <p style={{ fontSize: '18px', marginBottom: '25px' }}>{getLabel(product.name)}</p>

                        <div style={{ background: '#fff7f2', padding: '25px', borderRadius: '12px', marginBottom: '30px', border: '1px solid #ffedd5' }}>
                            <div style={{ fontSize: '12px', color: '#9a3412', marginBottom: '5px' }}>{uiLabels[locale].priceLabel}</div>
                            <div style={{ fontSize: '42px', color: '#ea580c', fontWeight: 'bold' }}>₱ {product.price ?.toLocaleString()}</div>
                        </div>

                        <a href={whatsappUrl} target="_blank" style={{ display: 'block', width: '100%', padding: '18px', background: '#16a34a', color: '#fff', textDecoration: 'none', textAlign: 'center', borderRadius: '10px', fontSize: '18px', fontWeight: 'bold' }}>
                            {uiLabels[locale].order}
                        </a>
                    </div>
                </div>

                <div style={{ padding: '30px', borderTop: '1px solid #f0f0f0', background: '#fafafa' }}>
                    <h2 style={{ fontSize: '18px', marginBottom: '20px', color: '#333' }}>{uiLabels[locale].specs}</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0 40px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #eee' }}>
                            <span className="spec-label">{uiLabels[locale].model}</span>
                            <span className="spec-value">{product.model}</span>
                        </div>
                        {product.specs ?.map((spec: any, i: number) => (
                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #eee' }}>
                                <span className="spec-label">{getLabel(spec.specLabel)}</span>
                                <span className="spec-value">{spec.value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}