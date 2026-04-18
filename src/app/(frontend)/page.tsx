'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useNav } from '@/context/NavContext'

/**
 * VERSION: V446 (Dual-Row Mobile Layout & Avatar Refinement)
 * 1. FIXED: Restored 2-row layout on Mobile for Search Bar.
 * 2. ENHANCED: Refined Avatar with solid icon and border.
 * 3. SYNCED: Logo casing (SolarMallPH) with NavDrawer.
 * 4. RETAINED: All search enhancements (clear-btn, focus effects, algorithms).
 */
export default function SolarMallV446() {
  const { openNav } = useNav()
  const [products, setProducts] = useState([])
  const [allCategories, setAllCategories] = useState<any[]>([])
  const [brands, setBrands] = useState<any[]>([])
  const [settings, setSettings] = useState<any>(null)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedBrand, setSelectedBrand] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [locale, setLocale] = useState('en')

  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null)
  const [expandedCats, setExpandedCats] = useState<string[]>([])

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const host = window.location.host
        const protocol = window.location.protocol
        const [prodRes, catRes, brandRes, settingsRes] = await Promise.all([
          fetch(`${protocol}//${host}/api/products?limit=100&depth=2&locale=${locale}`),
          fetch(`${protocol}//${host}/api/categories?limit=100&locale=${locale}`),
          fetch(`${protocol}//${host}/api/brands?limit=100&locale=${locale}`),
          fetch(`${protocol}//${host}/api/globals/settings?locale=${locale}`)
        ])
        const prodData = await prodRes.json()
        const catData = await catRes.json()
        const brandData = await brandRes.json()
        const settingsData = await settingsRes.json()

        setSettings(settingsData)

        let rawProducts = prodData.docs || []

        rawProducts.sort((a: any, b: any) => {
          const featuredIds = settingsData.homeFeaturedProducts ?.map((p: any) => typeof p === 'object' ? p.id : p) || []
          const indexA = featuredIds.indexOf(a.id)
          const indexB = featuredIds.indexOf(b.id)
          if (indexA !== -1 && indexB !== -1) return indexA - indexB
          if (indexA !== -1) return -1
          if (indexB !== -1) return 1
          const pA = parseInt(a.priority || '2')
          const pB = parseInt(b.priority || '2')
          if (pA !== pB) return pA - pB
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        })

        setProducts(rawProducts)
        setAllCategories(catData.docs || [])
        setBrands(brandData.docs || [])
      } catch (err) { console.error(err) } finally { setLoading(false) }
    }
    fetchData()
  }, [locale])

  const sortedRootCategories = (() => {
    const roots = allCategories.filter(cat => !cat.parent);
    const orderedIds = settings ?.orderedCategories ?.map((c: any) => typeof c === 'object' ? c.id : c) || [];
    return [...roots].sort((a, b) => {
      const ia = orderedIds.indexOf(a.id);
      const ib = orderedIds.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });
  })();

  const sortedBrands = (() => {
    const orderedIds = settings ?.orderedBrands ?.map((b: any) => typeof b === 'object' ? b.id : b) || [];
    return [...brands].sort((a, b) => {
      const ia = orderedIds.indexOf(a.id);
      const ib = orderedIds.indexOf(b.id);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });
  })();

  const filtered = products.filter((p: any) => {
    const productCatId = typeof p.category === 'object' ? p.category ?.id : p.category;
    const matchCat = selectedCategory === 'all' || productCatId === selectedCategory;
    const matchBrand = selectedBrand === 'all' || p.brand ?.id === selectedBrand;
    const searchTarget = `${p.model} ${p.brand ?.name || ''}`.toLowerCase();
    const matchSearch = searchTarget.includes(searchQuery.toLowerCase());
    return matchCat && matchBrand && matchSearch;
  })

  const displayHot = products.filter((p: any) => p.isHot).length > 0
    ? products.filter((p: any) => p.isHot).slice(0, 6)
    : products.slice(0, 4);

  const toggleExpand = (id: string) => setExpandedCats(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])

  if (loading) return <div style={{ padding: '100px', textAlign: 'center', fontWeight: 'bold', color: '#004098' }}>Loading...</div>

  return (
    <div className="wrapper">
      <style jsx>{`
        .wrapper { background: #f4f7fa; min-height: 100vh; font-family: 'Inter', sans-serif; }
        .navbar { background: #004098; color: #fff; padding: 15px 20px; position: sticky; top: 0; z-index: 1000; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .nav-content { max-width: 1400px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 20px; }
        
        .logo-group { display: flex; align-items: center; gap: 12px; }
        .menu-btn { cursor: pointer; width: 38px; height: 38px; border-radius: 8px; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
        .menu-btn:hover { background: rgba(255,255,255,0.1); }
        .logo { font-weight: 900; font-size: 24px; cursor: pointer; letter-spacing: -0.05em; line-height: 1; }
        .logo span { color: #fb923c; }

        .search-container { flex: 1; max-width: 600px; display: flex; border-radius: 8px; background: #fff; height: 44px; position: relative; border: 2px solid transparent; transition: 0.3s; overflow: hidden; }
        .search-container:focus-within { border-color: #fb923c; }
        .search-container input { flex: 1; padding: 0 45px 0 15px; border: none; outline: none; color: #000; font-size: 14px; }
        .clear-btn { position: absolute; right: 110px; top: 50%; transform: translateY(-50%); width: 20px; height: 20px; background: #cbd5e1; color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 12px; }
        .search-container button { padding: 0 25px; background: #ea580c; border: none; color: #fff; font-weight: 900; cursor: pointer; transition: 0.2s; }
        .search-container button:hover { background: #f97316; }

        .right-tools { display: flex; align-items: center; gap: 20px; }
        .avatar-box { 
            width: 38px; height: 38px; border-radius: 50%; 
            background: #00337a; border: 1.5px solid rgba(255,255,255,0.25);
            display: flex; align-items: center; justify-content: center;
            cursor: pointer; transition: 0.3s cubic-bezier(0.22, 1, 0.36, 1);
            color: #fff; overflow: hidden;
        }
        .avatar-box:hover { transform: scale(1.1); border-color: #fb923c; background: #fb923c; }

        .lang-switch { display: flex; gap: 8px; font-size: 11px; font-weight: 900; }
        .lang-btn { cursor: pointer; opacity: 0.4; }
        .lang-btn.active { opacity: 1; text-decoration: underline; text-underline-offset: 4px; }

        .main { max-width: 1400px; margin: 20px auto; display: flex; gap: 25px; padding: 0 20px; }
        .sidebar { width: 230px; flex-shrink: 0; }
        .sidebar-card { background: #fff; border-radius: 8px; border: 1px solid #e2e8f0; overflow: hidden; margin-bottom: 20px; }
        .sidebar-head { background: #004098; padding: 12px 15px; font-size: 12px; color: #ffffff; font-weight: 900; text-transform: uppercase; letter-spacing: 0.5px; }
        .cat-root-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 15px; font-size: 13px; font-weight: 600; color: #000000; cursor: pointer; background: #ffffff; border-bottom: 1px solid #f1f5f9; transition: all 0.2s ease; }
        .cat-root-row:hover { background: #f0f9ff; color: #004098; }
        .cat-root-row.active { background: #e0f2fe !important; color: #004098 !important; }
        .cat-child { display: block; padding: 8px 15px 8px 30px; font-size: 13px; font-weight: 600; color: #334155; cursor: pointer; border-bottom: 1px solid #f8fafc; transition: all 0.2s ease; }
        .cat-child:hover { background: #f0f9ff; color: #004098; padding-left: 32px; }
        .cat-child.active { background: #e0f2fe !important; color: #004098 !important; }

        .content-area { flex: 1; min-width: 0; }
        .hot-section { margin-bottom: 30px; padding: 20px; border-radius: 12px; border: 1px solid #fed7aa; background: linear-gradient(135deg, #fff 0%, #fffaf5 100%); }
        .hot-header { color: #ea580c; font-weight: 900; font-size: 15px; margin-bottom: 15px; display: flex; align-items: center; gap: 8px; }
        .hot-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; }
        .card { background: #fff; border-radius: 10px; border: 1px solid #e2e8f0; overflow: hidden; transition: 0.3s cubic-bezier(0.165, 0.84, 0.44, 1); display: flex; flex-direction: column; text-decoration: none; color: inherit; height: 100%; position: relative; }
        .card:hover { transform: translateY(-8px); border-color: #004098; box-shadow: 0 15px 35px rgba(0,64,152,0.1); }
        .img-box { width: 100%; aspect-ratio: 1/1; padding: 15px; display: flex; align-items: center; justify-content: center; background: #fff; overflow: hidden; position: relative; }
        .img-box img { max-width: 100%; max-height: 100%; object-fit: contain; transition: 0.5s ease; }
        
        .retail-badge { position: absolute; bottom: 0; left: 0; right: 0; background: rgba(234, 88, 12, 0.5); color: #fff; font-weight: 900; padding: 8px 5px; text-align: center; backdrop-filter: blur(5px); display: flex; flex-direction: row; line-height: 1.1; justify-content: center; gap: 12px; align-items: center; z-index: 5; text-shadow: 1px 1px 3px rgba(0,0,0,0.4); }
        .retail-price-label { font-size: 9px; opacity: 0.85; margin-right: 3px; }
        .retail-price-value { font-size: 14px; font-weight: 900; text-decoration: line-through; }
        .save-tag { background: #22c55e; color: #fff; font-size: 12px; font-weight: 900; padding: 3px 8px; border-radius: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.15); white-space: nowrap; }

        .model-text { font-weight: 800; font-size: 14px; color: #000; line-height: 1.4; height: 40px; overflow: hidden; margin: 5px 0; }
        .price-text { color: #b91c1c; font-size: 20px; font-weight: 900; }
        .product-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 16px; }

        /* 响应式对齐：回归双行布局 */
        @media (max-width: 768px) {
          .nav-content { flex-wrap: wrap; gap: 10px; }
          .logo-group { order: 1; }
          .right-tools { order: 2; }
          .search-container { order: 3; width: 100%; max-width: none; height: 40px; margin-top: 5px; }
          .clear-btn { right: 100px; }
          
          .sidebar { display: none; }
          .hot-grid { display: flex; overflow-x: auto; padding-bottom: 10px; }
          .hot-item-wrap { flex: 0 0 170px; }
          .product-grid { grid-template-columns: repeat(2, 1fr); gap: 10px; }
        }
      `}</style>

      <nav className="navbar">
        <div className="nav-content">
          <div className="logo-group">
            <div className="menu-btn" onClick={openNav}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </div>
            <div className="logo" onClick={() => window.location.reload()}>SolarMall<span>PH</span></div>
          </div>

          <div className="search-container">
            <input
              type="text"
              placeholder={locale === 'en' ? "Search model or brand..." : "Maghanap..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && <div className="clear-btn" onClick={() => setSearchQuery('')}>×</div>}
            <button>{locale === 'en' ? 'SEARCH' : 'MAGHANAP'}</button>
          </div>

          <div className="right-tools">
            <Link href="/login" className="avatar-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
            </Link>
            <div className="lang-switch">
              <span onClick={() => setLocale('en')} className={`lang-btn ${locale === 'en' ? 'active' : ''}`}>EN</span>
              <span onClick={() => setLocale('fil')} className={`lang-btn ${locale === 'fil' ? 'active' : ''}`}>PH</span>
            </div>
          </div>
        </div>
      </nav>

      <div className="main">
        <aside className="sidebar">
          <div className="sidebar-card">
            <div className="sidebar-head">DEPARTMENTS</div>
            <div className={`cat-root-row ${selectedCategory === 'all' ? 'active' : ''}`} onClick={() => setSelectedCategory('all')}>All Products</div>
            {sortedRootCategories.map(root => {
              const children = allCategories.filter(c => c.parent ?.id === root.id);
              const isOpen = expandedCats.includes(root.id);
              return (
                <div key={root.id}>
                  <div className={`cat-root-row ${selectedCategory === root.id ? 'active' : ''}`} onClick={() => { setSelectedCategory(root.id); toggleExpand(root.id) }}>
                    <span>{root.name}</span>
                    {children.length > 0 && <span style={{ fontSize: '8px' }}>{isOpen ? '▼' : '▶'}</span>}
                  </div>
                  {isOpen && children.map(child => (
                    <span key={child.id} className={`cat-child ${selectedCategory === child.id ? 'active' : ''}`} onClick={() => setSelectedCategory(child.id)}>{child.name}</span>
                  ))}
                </div>
              )
            })}
          </div>

          <div className="sidebar-card">
            <div className="sidebar-head">TOP BRANDS</div>
            <div className={`cat-root-row ${selectedBrand === 'all' ? 'active' : ''}`} onClick={() => setSelectedBrand('all')}>All Brands</div>
            {sortedBrands.map(b => (
              <span key={b.id} className={`cat-child ${selectedBrand === b.id ? 'active' : ''}`} style={{ paddingLeft: '15px' }} onClick={() => setSelectedBrand(b.id)}>{b.name}</span>
            ))}
          </div>
        </aside>

        <div className="content-area">
          {selectedCategory === 'all' && selectedBrand === 'all' && searchQuery === '' && (
            <section className="hot-section">
              <div className="hot-header">🔥 HOT RECOMMENDATIONS</div>
              <div className="hot-grid">
                {displayHot.map((p: any) => {
                  const isHover = hoveredProductId === `hot-${p.id}`;
                  const retail = p.retailPrice || 0;
                  const savings = (retail > p.price) ? retail - p.price : 0;
                  return (
                    <div key={p.id} className="hot-item-wrap">
                      <Link
                        href={`/products/${p.slug}`} className="card"
                        onMouseEnter={() => setHoveredProductId(`hot-${p.id}`)}
                        onMouseLeave={() => setHoveredProductId(null)}
                      >
                        <div className="img-box">
                          <img
                            src={isHover && p.images?.[1] ? p.images[1].image.url : p.images?.[0]?.image?.url}
                            alt={p.model}
                            style={{ transform: isHover ? 'scale(1.1)' : 'scale(1)' }}
                          />
                          {retail > 0 && (
                            <div className="retail-badge">
                              <div><span className="retail-price-label">RETAIL</span><span className="retail-price-value">₱{retail.toLocaleString()}</span></div>
                              <div className="save-tag">SAVE ₱{savings.toLocaleString()}</div>
                            </div>
                          )}
                        </div>
                        <div style={{ padding: '10px' }}>
                          <div className="model-text" style={{ fontSize: '12px', height: '32px' }}>{p.model}</div>
                          <div className="price-text" style={{ fontSize: '16px' }}>₱{p.price ?.toLocaleString()}</div>
                        </div>
                      </Link>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {filtered.length > 0 ? (
            <main className="product-grid">
              {filtered.map((p: any) => {
                const isHover = hoveredProductId === p.id;
                const retail = p.retailPrice || 0;
                const savings = (retail > p.price) ? retail - p.price : 0;
                return (
                  <Link
                    key={p.id} href={`/products/${p.slug}`} className="card"
                    onMouseEnter={() => setHoveredProductId(p.id)}
                    onMouseLeave={() => setHoveredProductId(null)}
                  >
                    <div className="img-box">
                      <img
                        src={isHover && p.images?.[1] ? p.images[1].image.url : p.images?.[0]?.image?.url}
                        alt={p.model}
                        style={{ transform: isHover ? 'scale(1.1)' : 'scale(1)' }}
                      />
                      {retail > 0 && (
                        <div className="retail-badge">
                          <div><span className="retail-price-label">RETAIL</span><span className="retail-price-value">₱{retail.toLocaleString()}</span></div>
                          <div className="save-tag">SAVE ₱{savings.toLocaleString()}</div>
                        </div>
                      )}
                    </div>
                    <div style={{ padding: '12px' }}>
                      <div style={{ fontSize: '10px', color: '#ea580c', fontWeight: '900' }}>{p.brand ?.name}</div>
                      <div className="model-text">{p.model}</div>
                      <div className="price-text">₱{p.price ?.toLocaleString()}</div>
                    </div>
                  </Link>
                )
              })}
            </main>
          ) : (
              <div className="empty-state" style={{ textAlign: 'center', padding: '100px 20px' }}>
                <div style={{ fontSize: '40px' }}>🔍</div>
                <h3 style={{ margin: '15px 0 10px', color: '#1e293b' }}>No products found</h3>
                <button
                  onClick={() => { setSearchQuery(''); setSelectedCategory('all'); setSelectedBrand('all'); }}
                  style={{ marginTop: '20px', padding: '10px 20px', background: '#004098', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                  Clear All Filters
              </button>
              </div>
            )}
        </div>
      </div>
    </div>
  )
}