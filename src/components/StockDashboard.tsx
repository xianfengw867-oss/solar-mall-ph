'use client';

import React from 'react';
import { useFormFields } from '@payloadcms/ui';
/**
 * COMPONENT: StockDashboard
 * VERSION: V3.0 (Computational Sovereignty Compliant)
 * 核心逻辑：
 * 1. 彻底移除所有客户端计算逻辑，该组件不再拥有“数学大脑”。
 * 2. 仅作为真理的展示层，直接消费 Products Collection 中由服务端 afterRead 钩子注入的 `ats_snapshot` 和 `onhand_snapshot` 字段。
 * 3. 严格遵守“计算主权”原则，UI 只负责展示，不负责算账。
 */
export const StockDashboard = () => {
  // 依据“计算主权”原则，UI 组件严禁执行任何计算。
  // 它仅作为“真理”的展示层，直接读取由写入端生成的快照字段。
  const ats = useFormFields(([fields]) => fields.ats_snapshot?.value) as number;
  const onHand = useFormFields(([fields]) => fields.onhand_snapshot?.value) as number;

  const cellStyle = { padding: '12px', border: '1px solid #dee2e6', textAlign: 'center' as const };

  return (
    <div style={{ marginBottom: '30px', border: '1px solid #ced4da', borderRadius: '4px', overflow: 'hidden' }}>
      <div style={{ backgroundColor: '#00897b', color: '#fff', padding: '15px', textAlign: 'center', fontSize: '20px', fontWeight: 'bold' }}>
        📦 ERP 库存快照
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
        <thead>
          <tr>
            <th style={{ ...cellStyle, backgroundColor: '#f8f9fa', width: '50%' }}>全网可售 (ATS Snapshot)</th>
            <th style={{ ...cellStyle, backgroundColor: '#f8f9fa', width: '50%' }}>物理在库 (Onhand Snapshot)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ ...cellStyle, fontWeight: 'bold', fontSize: '18px', color: (ats ?? 0) > 0 ? '#e65100' : '#c62828' }}>
              {ats ?? 0}
            </td>
            <td style={{ ...cellStyle, fontWeight: 'bold', fontSize: '18px', color: '#2e7d32' }}>
              {onHand ?? 0}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};
