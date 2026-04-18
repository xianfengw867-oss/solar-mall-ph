
'use client'

import React, { useState, useEffect } from 'react';

const InventoryRadar = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [auditData, setAuditData] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        // In a real component, you would fetch data here using the order ID
        // Forcing an error for demonstration purposes
        if (Math.random() > 0.8) {
          throw new Error('网络波动，审计失败，请稍后重试。');
        }
        setAuditData('已锁定仓库 A 的 10 件现货'); // Example data
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  let content;
  if (loading) {
    content = (
      <div style={{ display: 'flex', alignItems: 'center', color: '#666' }}>
        <div className="spinner" />
        <span style={{ marginLeft: '10px' }}>审计中...</span>
      </div>
    );
  } else if (error) {
    content = <div style={{ color: '#c0392b' }}>{`⚠️ ${error}`}</div>;
  } else {
    content = <div style={{ color: '#27ae60' }}>{`✅ ${auditData}`}</div>;
  }

  return (
    <div style={{ padding: '15px', border: '1px solid #e0e0e0', borderRadius: '5px', backgroundColor: '#fdfdfd', marginTop: '10px' }}>
      <h4 style={{ margin: 0, marginBottom: '12px', fontSize: '14px', color: '#333' }}>库存占用实况雷达</h4>
      {content}
      <style>{`
        .spinner {
          border: 3px solid rgba(0, 0, 0, 0.1);
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border-left-color: #3498db;
          animation: spin 1s ease infinite;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default InventoryRadar;
