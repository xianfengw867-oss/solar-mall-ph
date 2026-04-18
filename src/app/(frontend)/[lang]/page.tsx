'use client'

import React, { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const [product, setProduct] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchProduct() {
      try {
        const host = window.location.host
        const protocol = window.location.protocol
        // 动态获取产品详情，包含分类和品牌深度信息
        const res = await fetch(`${protocol}//${host}/api/products?where[slug][equals]=${slug}&depth=2`)
        const data = await res.json()
        if (data.docs && data.docs.length > 0) {
          setProduct(data.docs[0])
        }
      } catch (err) {
        console.error('Fetch error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchProduct()
  }, [slug])

  if (loading) return <div style={{ padding: '100px', textAlign: 'center', color: '#004098' }}>Loading Product Details...</div>
  if (!product) return <div style={{ padding: '100px', textAlign: 'center' }}>Product not found.</div>

  return (
    <div className="detail-wrapper">
      <style jsx>{`
        .detail-wrapper { background: #f4f6f8; min-height: 100vh; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        .container { max-width: 1200px; margin: 0 auto; }
        
        /* ✨ 面包屑导航样式 */
        .breadcrumbs { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #64748b; margin-bottom: 20px; }
        .breadcrumbs a { color: #004098; text-decoration: none; font-weight: 500; }
        .breadcrumbs a:hover { text-decoration: underline; }

        .product-card { background: #fff; border-radius: 12px; border: 1px solid #e2e8f0; display: flex; gap: 40px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
        
        .image-section { flex: 1; display: flex; align-items: center; justify-content: center; background: #fff; border-radius: 8px; border: 1px solid #f1f5f9; padding: 20px; position: relative; }
        .image-section img { max-width: 100%; height: auto; object-fit: contain; }
        
        .info-section { flex: 1; display: flex; flex-direction: column; }
        .brand-name { color: #ea580c; font-weight: 800; text-transform: uppercase; font-size: 14px; margin-bottom: 8px; letter-spacing: 1px; }
        .model-name { font-size: 32px; font-weight: 900; color: #1e293b; margin-bottom: 15px; line-height: 1.1; }
        
        .price-container { background: #fff7ed; border: 1px dashed #fdba74; padding: 20px; border-radius: 8px; margin-bottom: 25px; }
        .price-label { font-size: 14px; color: #9a3412; font-weight: 700; margin-bottom: 5px; }
        .price-value { font-size: 42px; font-weight: 900; color: #b91c1c; }

        .spec-grid { border-top: 1px solid #f1f5f9; margin-top: 10px; }
        .spec-row { display: flex; padding: 12px 0; border-bottom: 1px solid #f1f5f9; font-size: 15px; }
        .spec-label { width: 140px; color: #64748b; font-weight: 600; }
        .spec-value { color: #1e293b; font-weight: 500; }

        .messenger-btn { 
          display: flex; 
          align-items: center; 
          justify-content: center; 
          gap: 10px; 
          background: #0084ff; 
          color: #fff; 
          padding: 18px; 
          border-radius: 8px; 
          text-decoration: none; 
          font-weight: 800; 
          font-size: 18px; 
          margin-top: auto; 
          transition: transform 0.2s, background 0.2s; 
        }
        .messenger-btn:hover { background: #0073e6; transform: translateY(-2px); }

        @media (max-width: 900px) {
          .product-card { flex-direction: column; padding: 20px; gap: 25px; }
          .model-name { font-size: 24px; }
          .price-value { font-size: 32px; }
          .detail-wrapper { padding: 10px; }
        }
      `}</style>

      <div className="container">
        {/* 面包屑导航 */}
        <nav className="breadcrumbs">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/">{product.category ?.name || 'Solar Products'}</Link>
          <span>/</span>
          <span style={{ color: '#1e293b', fontWeight: 'bold' }}>{product.model}</span>
        </nav>

        <div className="product-card">
          {/* 左侧：产品图片 */}
          <div className="image-section">
            {product.images ?.[0] ?.image ?.url ? (
              <img
                src={`${window.location.origin}${product.images[0].image.url}`}
                alt={product.model}
              />
            ) : (
                <div style={{ color: '#cbd5e1' }}>No Image Available</div>
              )}
          </div>

          {/* 右侧：产品信息 */}
          <div className="info-section">
            <div className="brand-name">{product.brand ?.name || 'Generic'}</div>
            <h1 className="model-name">{product.model}</h1>

            <div className="price-container">
              <div className="price-label">Suggested Retail Price (SRP)</div>
              <div className="price-value">₱{product.price ?.toLocaleString() || 'Contact for Price'}</div>
            </div>

            <div className="spec-grid">
              <div className="spec-row">
                <span className="spec-label">Category</span>
                <span className="spec-value">{product.category ?.name}</span>
              </div>
              <div className="spec-row">
                <span className="spec-label">Warranty</span>
                <span className="spec-value">{product.warranty || '5 Years'} (Standard)</span>
              </div>
              <div className="spec-row">
                <span className="spec-label">Availability</span>
                <span className="spec-value" style={{ color: '#16a34a' }}>● In Stock (Cebu/Manila)</span>
              </div>
            </div>

            {/* 菲律宾市场必备：Facebook Messenger 快速联系按钮 */}
            <a
              href="https://m.me/your_fb_page_id"
              target="_blank"
              rel="noopener noreferrer"
              className="messenger-btn"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 6.145 2 11.258c0 2.908 1.462 5.497 3.746 7.214.195.147.311.374.311.617v2.466c0 .54.556.907 1.045.676l2.805-1.326a.75.75 0 01.595-.039c.475.153.973.232 1.498.232 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2zm1.25 12.5l-2.5-2.67-4.8 2.67 5.25-5.58 2.5 2.67 4.8-2.67-5.25 5.58z" /></svg>
              INQUIRE ON MESSENGER
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}