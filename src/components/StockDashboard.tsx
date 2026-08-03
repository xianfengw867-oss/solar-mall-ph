'use client';

import React, { useState, useEffect } from 'react';

interface WarehouseStat {
  name: string;
  physical: number;
  locked: number;
  ats: number;
}

interface DashboardData {
  sourcingShortage: number;
  warehouseStats: WarehouseStat[];
}

export const StockDashboard = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(`/api/stock-dashboard`);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const result: DashboardData = await response.json();
        setData(result);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  const headerStyle: React.CSSProperties = { background: '#f2f2f2', padding: '12px', borderBottom: '2px solid #dee2e6', textAlign: 'left', fontWeight: 'bold' };
  const cellStyle: React.CSSProperties = { padding: '12px', borderBottom: '1px solid #dee2e6', textAlign: 'left' };

  if (isLoading) return <p>Loading Dashboard...</p>;
  if (error) return <p>Error loading data: {error}</p>;
  if (!data) return <p>No data available.</p>;

  const totalPhysical = data.warehouseStats.reduce((sum, ws) => sum + ws.physical, 0);
  const totalLocked = data.warehouseStats.reduce((sum, ws) => sum + ws.locked, 0);
  const totalAts = data.warehouseStats.reduce((sum, ws) => sum + ws.ats, 0);

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      <div style={{ marginBottom: '25px', padding: '20px', background: '#dc3545', color: 'white', borderRadius: '8px', textAlign: 'center' }}>
        <h2 style={{ margin: 0, fontSize: '18px' }}>代采缺口 (Sourcing Shortage)</h2>
        <p style={{ margin: '5px 0 0', fontSize: '32px', fontWeight: 'bold' }}>{data.sourcingShortage.toLocaleString()}</p>
        <p style={{ margin: '5px 0 0', fontSize: '14px', opacity: 0.9 }}>当前已确认订单中，需要为客户代采的商品总数</p>
      </div>

      <h2 style={{ fontSize: '22px', marginBottom: '15px' }}>分仓库存矩阵</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
        <thead>
          <tr>
            <th style={headerStyle}>仓库 (Warehouse)</th>
            <th style={{...headerStyle, textAlign: 'right'}}>物理库存 (Physical)</th>
            <th style={{...headerStyle, textAlign: 'right'}}>已锁定 (Locked)</th>
            <th style={{...headerStyle, textAlign: 'right'}}>可用库存 (ATS)</th>
          </tr>
        </thead>
        <tbody>
          {data.warehouseStats.map(ws => (
            <tr key={ws.name}>
              <td style={cellStyle}>{ws.name}</td>
              <td style={{...cellStyle, textAlign: 'right', fontSize: '16px' }}>{ws.physical.toLocaleString()}</td>
              <td style={{...cellStyle, textAlign: 'right', fontSize: '16px', color: '#ffc107' }}>{ws.locked.toLocaleString()}</td>
              <td style={{...cellStyle, textAlign: 'right', fontSize: '16px', fontWeight: 'bold', color: '#28a745' }}>{ws.ats.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ background: '#f8f9fa', fontWeight: 'bold' }}>
            <td style={{...cellStyle, borderTop: '2px solid #dee2e6'}}>系统总计</td>
            <td style={{...cellStyle, borderTop: '2px solid #dee2e6', textAlign: 'right'}}>{totalPhysical.toLocaleString()}</td>
            <td style={{...cellStyle, borderTop: '2px solid #dee2e6', textAlign: 'right'}}>{totalLocked.toLocaleString()}</td>
            <td style={{...cellStyle, borderTop: '2px solid #dee2e6', textAlign: 'right'}}>{totalAts.toLocaleString()}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};
