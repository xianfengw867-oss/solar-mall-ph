'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from '@payloadcms/ui';

/**
 * COMPONENT: ShipmentItemsClient
 * VERSION: V018-FINAL (SOP Compliant Edition)
 * 核心逻辑：
 * 1. 严格遵守 SOP 铁律：不再以仓库类型限制货权，改由流水账本的 purchaseMode 决定。
 * 2. 彻底对齐 V2026.1 架构：使用 OWN_INTERNAL / THIRD_PARTY 枚举。
 * 3. 精准核销：区分同一仓库下 Ready Stock 和 Sourcing 的并行流水。
 */

interface Order { id: string; orderNumber: string; createdAt: string; items: any[]; }
interface Warehouse { id: string; name: string; type: 'OWN_INTERNAL' | 'THIRD_PARTY'; }
interface PendingStockMap { [warehouseId: string]: { [productId: string]: { [mode: string]: number; } } }
interface TableRow { productId: string; productName: string; mode: string; orderTotal: number; shippedTotal: number; pendingInWarehouse: number; inputQty: number; selected: boolean; disabled: boolean; disableReason?: string; }

export const ShipmentItemsClient: React.FC = () => {
    const { dispatchFields } = useForm();
    const [orders, setOrders] = useState<Order[]>([]);
    const [selectedOrderId, setSelectedOrderId] = useState<string>('');
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [validWarehouseIds, setValidWarehouseIds] = useState<string[]>([]);
    const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('');
    const [tableRows, setTableRows] = useState<TableRow[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [stockMap, setStockMap] = useState<PendingStockMap>({});

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [oRes, wRes] = await Promise.all([
                    fetch('/api/orders?where[status][in]=confirmed,partially_shipped&depth=1&limit=500'),
                    fetch('/api/warehouses?limit=100')
                ]);
                const oData = await oRes.json();
                const wData = await wRes.json();
                if (oData ?.docs) setOrders(oData.docs.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
                if (wData ?.docs) setWarehouses(wData.docs);
            } catch (err) { console.error('[ShipmentUI] Init failed:', err); } finally { setLoading(false); }
        };
        fetchData();
    }, []);

    useEffect(() => {
        if (!selectedOrderId || warehouses.length === 0) { setValidWarehouseIds([]); setSelectedWarehouseId(''); return; }
        const fetchLogsAndCalculate = async () => {
            setLoading(true);
            try {
                // 获取当前订单的所有流水进行精准对冲
                const res = await fetch(`/api/inventory-logs?where[relatedOrder][equals]=${selectedOrderId}&depth=0&limit=5000`);
                const data = await res.json();
                const newStockMap: PendingStockMap = {};
                const validWhSet = new Set<string>();

                if (data ?.docs) {
                    data.docs.forEach((log: any) => {
                        const whId = typeof log.warehouse === 'object' ? log.warehouse.id : log.warehouse;
                        const pId = typeof log.product === 'object' ? log.product.id : log.product;
                        const qty = Number(log.quantity) || 0;

                        // 【关键修正】：直接使用账本基因中的 purchaseMode，不再根据仓库类型猜测
                        const mode = log.purchaseMode;
                        if (!mode) return;

                        if (!newStockMap[whId]) newStockMap[whId] = {};
                        if (!newStockMap[whId][pId]) newStockMap[whId][pId] = {};
                        if (!newStockMap[whId][pId][mode]) newStockMap[whId][pId][mode] = 0;

                        // 聚合算法：现货看锁仓对冲，代采看入库对冲
                        if (mode === 'READY_STOCK') {
                            if (log.changeType === 'ORDER_LOCK') newStockMap[whId][pId][mode] += Math.abs(qty);
                            if (log.changeType === 'ORDER_UNLOCK') newStockMap[whId][pId][mode] -= Math.abs(qty);
                        } else if (mode === 'SOURCING') {
                            if (['SOURCING_IN', 'RETURN_RESTOCK'].includes(log.changeType)) {
                                newStockMap[whId][pId][mode] += Math.abs(qty);
                            }
                            if (log.changeType === 'SHIPPED_OUT') {
                                newStockMap[whId][pId][mode] -= Math.abs(qty);
                            }
                        }
                    });
                }
                // 筛选出在该订单下确实有待发货余额的仓库
                Object.keys(newStockMap).forEach(whId => {
                    if (Object.values(newStockMap[whId]).some(p => Object.values(p).some(q => q > 0))) validWhSet.add(whId);
                });
                setStockMap(newStockMap);
                setValidWarehouseIds(Array.from(validWhSet));
            } catch (err) { console.error('[ShipmentUI] Calc failed:', err); } finally { setLoading(false); }
        };
        fetchLogsAndCalculate();
        dispatchFields({ type: 'UPDATE', path: 'order', value: selectedOrderId });
    }, [selectedOrderId, warehouses, dispatchFields]);

    useEffect(() => {
        if (!selectedOrderId || !selectedWarehouseId) { setTableRows([]); return; }
        const currentOrder = orders.find(o => o.id === selectedOrderId);
        if (!currentOrder) return;

        const generatedRows: TableRow[] = currentOrder.items.map(item => {
            const pId = typeof item.product === 'object' ? item.product.id : item.product;
            const pName = typeof item.product === 'object' ? (item.product.model || item.product.name) : 'Unknown';

            // 直接根据 item.purchaseMode 去匹配 stockMap 中该仓对应的余额
            const pendingInWh = stockMap[selectedWarehouseId] ?.[pId] ?.[item.purchaseMode] || 0;

            let disabled = false; let disableReason = '';

            // 唯一拦截标准：余额不足。不再进行仓库类型的物理拦截
            if (pendingInWh <= 0) {
                disabled = true;
                disableReason = 'No pending stock in this warehouse.';
            }

            return {
                productId: pId,
                productName: pName,
                mode: item.purchaseMode,
                orderTotal: Number(item.quantity) || 0,
                shippedTotal: Number(item.shippedQuantity) || 0,
                pendingInWarehouse: pendingInWh,
                inputQty: disabled ? 0 : pendingInWh,
                selected: !disabled && pendingInWh > 0,
                disabled,
                disableReason
            };
        });
        setTableRows(generatedRows);
        dispatchFields({ type: 'UPDATE', path: 'sourceWarehouse', value: selectedWarehouseId });
    }, [selectedOrderId, selectedWarehouseId, stockMap, orders, dispatchFields]);

    useEffect(() => {
        const payloadItems = tableRows
            .filter(row => row.selected && row.inputQty > 0)
            .map(row => ({ product: row.productId, mode: row.mode, quantity: row.inputQty }));
        dispatchFields({ type: 'UPDATE', path: 'shippedItems', value: payloadItems });
    }, [tableRows, dispatchFields]);

    const handleToggleRow = (index: number) => {
        const newRows = [...tableRows];
        if (!newRows[index].disabled) {
            newRows[index].selected = !newRows[index].selected;
            setTableRows(newRows);
        }
    };

    const handleQtyChange = (index: number, val: number) => {
        const newRows = [...tableRows];
        const safeVal = Math.min(Math.max(0, val), newRows[index].pendingInWarehouse);
        newRows[index].inputQty = safeVal;
        if (safeVal === 0) newRows[index].selected = false;
        setTableRows(newRows);
    };

    return (
        <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px', backgroundColor: '#fafafa', marginBottom: '20px' }}>
            <h3 style={{ marginTop: 0, color: '#333', borderBottom: '2px solid #00897b', paddingBottom: '10px' }}>📦 Smart Fulfillment Routing</h3>
            <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', marginTop: '20px' }}>
                <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px', fontSize: '12px' }}>1. Select Order</label>
                    <select value={selectedOrderId} onChange={(e) => setSelectedOrderId(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} disabled={loading}>
                        <option value="">-- Choose Order --</option>
                        {orders.map(o => <option key={o.id} value={o.id}>{o.orderNumber}</option>)}
                    </select>
                </div>
                <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px', fontSize: '12px' }}>2. Dispatch Warehouse</label>
                    <select value={selectedWarehouseId} onChange={(e) => setSelectedWarehouseId(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} disabled={!selectedOrderId || loading}>
                        <option value="">-- Choose Warehouse --</option>
                        {warehouses.filter(w => validWarehouseIds.includes(w.id)).map(w => (
                            <option key={w.id} value={w.id}>{w.name} [{w.type}]</option>
                        ))}
                    </select>
                </div>
            </div>
            {tableRows.length > 0 && (
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', fontSize: '13px' }}>
                        <thead style={{ backgroundColor: '#f5f5f5' }}>
                            <tr>
                                <th style={{ padding: '10px', border: '1px solid #eee' }}>Select</th>
                                <th style={{ padding: '10px', border: '1px solid #eee' }}>Mode</th>
                                <th style={{ padding: '10px', border: '1px solid #eee' }}>Product</th>
                                <th style={{ padding: '10px', border: '1px solid #eee' }}>Pending</th>
                                <th style={{ padding: '10px', border: '1px solid #eee', width: '100px' }}>Ship Qty</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tableRows.map((row, idx) => (
                                <tr key={idx} style={{ backgroundColor: row.disabled ? '#fcfcfc' : '#fff' }}>
                                    <td style={{ padding: '8px', border: '1px solid #eee', textAlign: 'center' }}>
                                        <input type="checkbox" checked={row.selected} onChange={() => handleToggleRow(idx)} disabled={row.disabled} />
                                    </td>
                                    <td style={{ padding: '8px', border: '1px solid #eee' }}>{row.mode}</td>
                                    <td style={{ padding: '8px', border: '1px solid #eee' }}>
                                        <div style={{ fontWeight: 'bold' }}>{row.productName}</div>
                                        {row.disabled && <div style={{ fontSize: '10px', color: '#d32f2f' }}>⚠ {row.disableReason}</div>}
                                    </td>
                                    <td style={{ padding: '8px', border: '1px solid #eee', textAlign: 'center', fontWeight: 'bold' }}>{row.pendingInWarehouse}</td>
                                    <td style={{ padding: '8px', border: '1px solid #eee' }}>
                                        <input type="number" value={row.inputQty} onChange={(e) => handleQtyChange(idx, parseInt(e.target.value) || 0)} disabled={row.disabled} style={{ width: '100%', textAlign: 'center', border: row.disabled ? 'none' : '1px solid #ccc' }} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};