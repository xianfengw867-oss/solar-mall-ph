import React from 'react';
import { CollectionConfig, Access, APIError, ValidationError } from 'payload';
import { ExportButton } from '../components/ExportButton';

const hasPermission = (permissionPath: string): Access => ({ req: { user } }) => {
    if (!user) return false;
    if (user.rootAdmin) return true;
    const userRoles = user.roles as any[];
    if (!userRoles || userRoles.length === 0) return false;
    return userRoles.some(role => {
        const parts = permissionPath.split('.');
        let current = role;
        for (const part of parts) { if (!current || current[part] === undefined) return false; current = current[part]; }
        return current === true;
    });
};

// @ts-ignore
const ExportPickingList: React.FC = () => (<ExportButton label="Export Picking List" fileName="Picking_List" arrayPath="items" color="#00897b" mappings={[{ header: 'Order#', path: 'orderNumber' }, { header: 'Mode', path: '_item.purchaseMode' }, { header: 'Product', path: '_item.productSnapshot' }, { header: 'Qty', path: '_item.quantity' }, { header: 'Shipped', path: '_item.shippedQuantity' }, { header: 'To Ship', path: '_item.pendingQuantity' }]} />);
// @ts-ignore
const ExportFinancialAudit: React.FC = () => (<ExportButton label="Export Financial Audit" fileName="Finance_Report" color="#3f51b5" mappings={[{ header: 'Order#', path: 'orderNumber' }, { header: 'Total', path: 'totalAmount' }, { header: 'Verified', path: 'paymentAudit.redZone.verifiedAmount' }]} />);
// @ts-ignore
const ExportLogisticsWaybill: React.FC = () => (<ExportButton label="Export Delivery Waybill" fileName="Logistics_Waybill" color="#f44336" mappings={[{ header: 'Order#', path: 'orderNumber' }, { header: 'Recipient', path: 'fullName' }, { header: 'Phone', path: 'phoneNumber' }, { header: 'Full Address', path: 'streetAddress' }]} />);
// @ts-ignore
const ExcelHeaderUI: React.FC = () => (<div style={{ display: 'flex', background: '#e0f2f1', padding: '10px 8px', fontWeight: 'bold', borderBottom: '2px solid #00897b', fontSize: '12px', color: '#00695c', marginBottom: '4px' }}> <div style={{ width: '12%' }}>Mode</div><div style={{ width: '12%' }}>Category</div><div style={{ width: '26%' }}>Product</div><div style={{ width: '12%' }}>Price</div><div style={{ width: '8%' }}>Qty</div><div style={{ width: '10%' }}>Shipped</div><div style={{ width: '10%' }}>To Ship</div><div style={{ width: '10%' }}>Brand</div> </div>);

export const Orders: CollectionConfig = {
    slug: 'orders',
    admin: { useAsTitle: 'orderNumber', defaultColumns: ['orderNumber', 'status', 'totalAmount', 'fullName', 'createdAt'], group: 'Shop Management' },
    // 🛡️ 顶层权限保持严谨
    access: { 
        read: ({ req: { user } }) => Boolean(user), 
        create: hasPermission('orderAccess.canCreateOrders'), 
        update: ({ req: { user } }) => Boolean(user), 
        delete: hasPermission('canManageUsers') 
    },
    hooks: {
        beforeValidate: [
            async ({ data, req, operation }) => {
                return data;
            }
        ],
        beforeChange: [
            async ({ data, req, operation, originalDoc }) => {
                const isBecomingConfirmed = data.status === 'confirmed' && originalDoc?.status !== 'confirmed';
                const isAlreadyConfirmed = originalDoc?.status === 'confirmed' && data.status === 'confirmed';

                // 增量熔断器 (V2): 支持已确认订单的增量修改校验
                if ((isBecomingConfirmed || isAlreadyConfirmed) && data.items) {
                    const originalQuantities = new Map<string, number>();
                    if (originalDoc?.items) {
                        for (const item of originalDoc.items) {
                            if (item.product) {
                                const pId = typeof item.product === 'object' ? item.product.id : item.product;
                                originalQuantities.set(`${pId}-${item.purchaseMode}`, Number(item.quantity) || 0);
                            }
                        }
                    }

                    for (const item of data.items) {
                        if (item.purchaseMode === 'READY_STOCK' && item.product) {
                            const pId = typeof item.product === 'object' ? item.product.id : item.product;
                            const key = `${pId}-${item.purchaseMode}`;
                            const originalQty = originalQuantities.get(key) || 0;
                            const newQty = Number(item.quantity) || 0;

                            if (newQty > originalQty) {
                                // For already confirmed orders, check only the increment. For new confirmations, check the full amount.
                                const requiredQty = isAlreadyConfirmed ? (newQty - originalQty) : newQty;

                                if (requiredQty > 0) {
                                    const product = await req.payload.findByID({ collection: 'products', id: pId, depth: 0 });
                                    const availableStock = product.ats_snapshot || 0;

                                    if (availableStock < requiredQty) {
                                        const errorMsg = isAlreadyConfirmed
                                            ? `[熔断器] 增加库存失败! 产品 ${product.model} 想增加 ${requiredQty}, 但可用库存 (ATS) 仅剩 ${availableStock}。`
                                            : `[熔断器] 库存不足! 产品 ${product.model} 需要 ${requiredQty}, 但可用库存 (ATS) 仅剩 ${availableStock}。`;
                                        throw new APIError(errorMsg, 400);
                                    }
                                }
                            }
                        }
                    }
                }

                if (operation === 'update' && originalDoc) {
                    const isNewCancelled = originalDoc.status !== 'cancelled' && data.status === 'cancelled';
                    if (isNewCancelled) {
                        const hasShipped = originalDoc.items?.some((item: any) => (Number(item.shippedQuantity) || 0) > 0);
                        if (hasShipped) throw new ValidationError({ errors: [{ message: '⚠️ 拦截：该订单已产生发货记录，无法直接取消。请使用『Returned』退货状态处理回仓。', path: 'status' }] });
                    }
                    if (isNewCancelled && originalDoc.status === 'confirmed' && !req.user?.rootAdmin) { throw new ValidationError({ errors: [{ message: 'Access Denied: Only Super Admin can cancel a confirmed order.', path: 'status' }] }); }
                }
                if (operation === 'create') {
                    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let randomPart = '';
                    for (let i = 0; i < 7; i++) { randomPart += chars.charAt(Math.floor(Math.random() * chars.length)); }
                    data.orderNumber = `SM-${randomPart}`;
                    if (!data.status) data.status = 'pending';
                }
                if (data.items) {
                    for (const item of data.items) {
                        if (item.product) {
                            const pId = typeof item.product === 'object' ? item.product.id : item.product;
                            const prodDoc = await req.payload.findByID({ collection: 'products', id: pId, depth: 1 });
                            if (prodDoc) { item.productSnapshot = prodDoc.model || prodDoc.name || '-'; if (prodDoc.category) item.categorySnapshot = (prodDoc.category as any).name || '-'; if (prodDoc.brand) item.brandSnapshot = (prodDoc.brand as any).name || '-'; }
                        }
                        item.pendingQuantity = Math.max(0, (Number(item.quantity) || 0) - (Number(item.shippedQuantity) || 0));
                    }
                }

                // A. 数据固化 (Data Solidification)
                const total = Number(data.totalAmount) || 0;
                const dueToday = Number(data.dueTodayAmount) || 0;
                data.balanceDueAmount = total - dueToday;

                if (data.isBlueSame) data.blueActualReceived = dueToday;
                if (!data.paymentAudit) data.paymentAudit = { orangeZone: {}, redZone: {} };
                if (data.paymentAudit.orangeZone?.isSameAsBalance) data.paymentAudit.orangeZone.actualReceived = data.balanceDueAmount;
                
                const blue = Number(data.blueActualReceived) || 0; 
                const orange = Number(data.paymentAudit?.orangeZone?.actualReceived) || 0;
                const verified = blue + orange;

                data.paymentAudit.redZone = { verifiedAmount: verified, pendingAmount: Math.max(0, total - verified), auditResult: verified >= total && total > 0 ? 'matched' : (verified > 0 ? 'partially_paid' : 'pending') };

                if (data.paymentAudit.redZone.auditResult === 'matched') {
                    const currentStatus = data.status || (originalDoc?.status || 'pending');
                    if (currentStatus === 'pending') {
                        data.status = 'confirmed';
                    }
                }

                return data;
            }
        ],
        afterChange: [
            async ({ doc, previousDoc, req, operation }) => {
                const isConfirming = doc.status === 'confirmed' && (operation === 'create' || previousDoc?.status !== 'confirmed');
                const isUnlocking = doc.status === 'cancelled' && (operation === 'create' || previousDoc?.status !== 'cancelled');
                const isReturning = doc.status === 'returned' && (operation === 'create' || previousDoc?.status !== 'returned');
                const operatorId = req.user?.id || null;

                if (isConfirming) {
                    const hubRes = await req.payload.find({ collection: 'warehouses', where: { isHub: { equals: true } }, limit: 100, depth: 0 });
                    let localWhId = null;
                    if (doc.province) {
                        const areaRes = await req.payload.find({ collection: 'areas', where: { name: { equals: doc.province } }, limit: 1, depth: 0 });
                        if (areaRes.docs.length > 0) { const wh = areaRes.docs[0].preferredWarehouse; localWhId = typeof wh === 'object' ? (wh as any).id : wh; }
                    }

                    let sessionLogs: any[] = [];
                    const usedSessionLogIds: string[] = [];
                    if (doc.cartSessionID) {
                        const slRes = await req.payload.find({
                            collection: 'inventory-logs',
                            where: { and: [{ cartSessionID: { equals: doc.cartSessionID } }, { changeType: { equals: 'TEMP_OCCUPANCY' } }] },
                            limit: 1000, depth: 0
                        });
                        sessionLogs = slRes.docs;
                    }

                    for (const item of doc.items) {
                        const pId = typeof item.product === 'object' ? item.product.id : item.product;
                        let rem = Number(item.quantity) || 0;

                        if (item.purchaseMode === 'READY_STOCK' && item.product) {
                            if (sessionLogs.length > 0 && rem > 0) {
                                const matchedLogs = sessionLogs.filter(l => {
                                    const lpId = typeof l.product === 'object' ? l.product.id : l.product;
                                    return lpId === pId && !usedSessionLogIds.includes(l.id);
                                });

                                for (const sLog of matchedLogs) {
                                    if (rem <= 0) break;
                                    const logQty = Math.abs(Number(sLog.quantity) || 0);
                                    const consumeQty = Math.min(rem, logQty);

                                    if (consumeQty === logQty) {
                                        await req.payload.update({
                                            collection: 'inventory-logs', id: sLog.id, overrideAccess: true,
                                            data: { changeType: 'ORDER_LOCK', orderItemID: item.id, relatedOrder: doc.id, expiresAt: null, notes: `Relayed from session: ${doc.cartSessionID}` } as any
                                        });
                                        usedSessionLogIds.push(sLog.id);
                                    } else {
                                        await req.payload.update({
                                            collection: 'inventory-logs', id: sLog.id, overrideAccess: true,
                                            data: { quantity: -(logQty - consumeQty) } as any
                                        });
                                         await req.payload.create({
                                             collection: 'inventory-logs', overrideAccess: true,
                                             data: { product: pId, warehouse: typeof sLog.warehouse === 'object' ? sLog.warehouse.id : sLog.warehouse, changeType: 'ORDER_LOCK', quantity: -consumeQty, purchaseMode: 'READY_STOCK', orderItemID: item.id, relatedOrder: doc.id, operator: operatorId, transferID: doc.orderNumber, notes: `Split & Relayed from session: ${doc.cartSessionID}` } as any
                                         });
                                    }
                                    rem -= consumeQty;
                                }
                            }

                            if (localWhId && rem > 0) {
                                const lgs = await req.payload.find({ collection: 'inventory-logs', where: { and: [{ product: { equals: pId } }, { warehouse: { equals: localWhId } }, { changeType: { in: ['INVENTORY_IN', 'ADJUSTMENT', 'RETURN_RESTOCK', 'ORDER_LOCK', 'ORDER_UNLOCK', 'SHIPPED_OUT'] } }, { purchaseMode: { not_equals: 'SOURCING' } }] } });
                                const stk = lgs.docs.reduce((s, l) => s + (Number(l.quantity) || 0), 0);
                                const lk = Math.min(rem, stk);
                                if (lk > 0) {
                                     await req.payload.create({ collection: 'inventory-logs', data: { product: pId, warehouse: localWhId, changeType: 'ORDER_LOCK', quantity: -lk, purchaseMode: 'READY_STOCK', orderItemID: item.id, relatedOrder: doc.id, operator: operatorId, transferID: doc.orderNumber, notes: `Lock(Local fallback): ${doc.orderNumber}` } as any, overrideAccess: true });
                                    rem -= lk;
                                }
                            }
                            if (rem > 0) {
                                const hList = [];
                                for (const h of hubRes.docs) {
                                    const lgs = await req.payload.find({ collection: 'inventory-logs', where: { and: [{ product: { equals: pId } }, { warehouse: { equals: h.id } }, { changeType: { in: ['INVENTORY_IN', 'ADJUSTMENT', 'RETURN_RESTOCK', 'ORDER_LOCK', 'ORDER_UNLOCK', 'SHIPPED_OUT'] } }, { purchaseMode: { not_equals: 'SOURCING' } }] } });
                                    hList.push({ id: h.id, stock: lgs.docs.reduce((s, l) => s + (Number(l.quantity) || 0), 0) });
                                }
                                hList.sort((a, b) => b.stock - a.stock);
                                for (const t of hList) {
                                    if (rem <= 0) break;
                                    const lk = Math.min(rem, t.stock);
                                     if (lk > 0) {
                                          await req.payload.create({ collection: 'inventory-logs', data: { product: pId, warehouse: t.id, changeType: 'ORDER_LOCK', quantity: -lk, purchaseMode: 'READY_STOCK', orderItemID: item.id, relatedOrder: doc.id, operator: operatorId, transferID: doc.orderNumber, notes: `Lock(Hub fallback): ${doc.orderNumber}` } as any, overrideAccess: true });
                                          rem -= lk;
                                     }
                                }
                            }
                        }
                    }
                }

                if (isUnlocking) {
                    const lockedLogs = await req.payload.find({ collection: 'inventory-logs', where: { and: [{ relatedOrder: { equals: doc.id } }, { changeType: { equals: 'ORDER_LOCK' } }] }, limit: 1000, depth: 0 });
                    for (const log of lockedLogs.docs) {
                        const originalWhId = typeof log.warehouse === 'object' ? log.warehouse.id : log.warehouse;
                        const pId = typeof log.product === 'object' ? log.product.id : log.product;
                        await req.payload.create({ collection: 'inventory-logs', data: { product: pId, warehouse: originalWhId, changeType: 'ORDER_UNLOCK', quantity: Math.abs(Number(log.quantity)), purchaseMode: (log as any).purchaseMode, orderItemID: (log as any).orderItemID, relatedOrder: doc.id, operator: operatorId, notes: `Unlock(Cancelled): ${doc.orderNumber}` } as any, overrideAccess: true });
                    }
                }

                if (isReturning) {
                    const shippedLogs = await req.payload.find({ collection: 'inventory-logs', where: { and: [{ relatedOrder: { equals: String(doc.id) } }, { changeType: { equals: 'SHIPPED_OUT' } }] }, depth: 0, limit: 1000 });
                    for (const log of shippedLogs.docs) {
                        const originalWhId = typeof log.warehouse === 'object' ? log.warehouse.id : log.warehouse;
                        const pId = typeof log.product === 'object' ? log.product.id : log.product;
                        await req.payload.create({ collection: 'inventory-logs', data: { product: pId, warehouse: originalWhId, changeType: 'RETURN_RESTOCK', quantity: Math.abs(Number(log.quantity)), purchaseMode: (log as any).purchaseMode, orderItemID: (log as any).orderItemID, relatedOrder: doc.id, operator: operatorId, notes: `Return Restock: ${doc.orderNumber}` } as any, overrideAccess: true });
                    }
                }
            }
        ]
    },
    fields: [
        { type: 'row', fields: [{ name: 'orderNumber', type: 'text', label: 'Reference ID', admin: { readOnly: true, width: '50%' } }, { name: 'status', type: 'select', defaultValue: 'pending', options: [{ label: '🕒 Pending', value: 'pending' }, { label: '✅ Confirmed', value: 'confirmed' }, { label: '📦 Partially Shipped', value: 'partially_shipped' }, { label: '🚚 Shipped', value: 'shipped' }, { label: '🎉 Delivered', value: 'delivered' }, { label: '❌ Cancelled', value: 'cancelled' }, { label: '🔙 Returned', value: 'returned' }], admin: { width: '50%' } }] },
        {
            type: 'tabs',
            tabs: [
                {
                    label: '🛒 Product Items',
                    fields: [
                        { name: 'exportProducts', type: 'ui', admin: { components: { Field: ExportPickingList } } },
                        // @ts-ignore
                        { name: 'excelHeader', type: 'ui', admin: { components: { Field: ExcelHeaderUI } } },
                        { name: 'items', type: 'array', label: false, admin: { className: 'erp-compact-rows' }, fields: [{ type: 'row', fields: [{ name: 'purchaseMode', type: 'select', options: [{ label: 'Ready', value: 'READY_STOCK' }, { label: 'Sourcing', value: 'SOURCING' }], admin: { width: '12%' } }, { name: 'categorySnapshot', type: 'text', admin: { width: '12%', readOnly: true } }, { name: 'product', type: 'relationship', relationTo: 'products', admin: { width: '26%' } }, { name: 'priceAtPurchase', type: 'number', label: 'Price', admin: { width: '12%' } }, { name: 'quantity', type: 'number', label: 'Qty', admin: { width: '8%' } }, { name: 'shippedQuantity', type: 'number', label: 'Shipped', defaultValue: 0, admin: { width: '10%' } }, { name: 'pendingQuantity', type: 'number', label: 'To Ship', admin: { width: '10%', readOnly: true } }, { name: 'brandSnapshot', type: 'text', admin: { width: '10%', readOnly: true } }] }] },
                        { name: 'itemsNote', type: 'textarea', label: 'Product Items Note' },
                        { type: 'row', fields: [
                            { name: 'totalAmount', type: 'number', label: 'Order Total (₱)', admin: { width: '33.3%' } }, 
                            { name: 'dueTodayAmount', type: 'number', label: 'Due Today (₱)', admin: { width: '33.3%' } },
                            { name: 'balanceDueAmount', type: 'number', label: 'Balance Due (₱)', admin: { width: '33.3%', readOnly: true } },
                        ] },
                        // @ts-ignore
{ name: 'inventoryAuditRadar', type: 'ui', admin: { components: { Field: '/components/InventoryRadar' } } },
                    ],
                },
                {
                    label: '💸 Payment & Audit',
                    fields: [
                        // @ts-ignore
                        { name: 'exportFinance', type: 'ui', admin: { components: { Field: ExportFinancialAudit } } },
                        // @ts-ignore
                        { name: 'blueZoneUI', type: 'ui', admin: { components: { Field: () => <div style={{ color: '#2196f3', fontWeight: 'bold', marginBottom: '10px' }}>🔵 DUE TODAY Verification</div> } } },
{ type: 'row', admin: { style: { border: '2px solid #2196f3', borderBottom: 'none', padding: '15px', borderRadius: '8px 8px 0 0', backgroundColor: '#f0f7ff' } }, fields: [{ name: 'dueTodayDisplay', type: 'number', label: 'DUE TODAY (₱)', hooks: { afterRead: [({data}) => data?.dueTodayAmount] }, admin: { width: '40%', readOnly: true } }, { name: 'blueActualReceived', type: 'number', label: 'Actual Received (₱)', admin: { width: '40%' } }, { name: 'isBlueSame', type: 'checkbox', label: 'same as', admin: { width: '20%', className: 'chk-align' } }] },
                        { type: 'row', admin: { style: { border: '2px solid #2196f3', borderTop: 'none', padding: '15px', borderRadius: '0 0 8px 8px', marginBottom: '20px', backgroundColor: '#f0f7ff' } }, fields: [{ name: 'paymentChannel', type: 'text', admin: { width: '50%' } }, { name: 'paymentProof', type: 'upload', relationTo: 'media', admin: { width: '50%' } }] },
                        { name: 'paymentAudit', type: 'group', label: false, fields: [{ name: 'orangeZone', type: 'group', label: '🟠 PAY BALANCE on COD (₱)', admin: { style: { border: '2px solid #ff9800', padding: '15px', borderRadius: '8px', marginBottom: '20px' } }, fields: [{ type: 'row', fields: [{ name: 'balanceDueAmount', type: 'number', label: 'PAY BALANCE (₱)', admin: { width: '40%', readOnly: true } }, { name: 'actualReceived', type: 'number', label: 'Actual Received (₱)', admin: { width: '40%' } }, { name: 'isSameAsBalance', type: 'checkbox', label: 'same as', admin: { width: '20%' } }] }, { type: 'row', fields: [{ name: 'channel', type: 'text', admin: { width: '50%' } }, { name: 'paymentProof', type: 'upload', relationTo: 'media', admin: { width: '50%' } }] }] }, { name: 'redZone', type: 'group', label: '🔴 TOTAL AUDIT STATUS', admin: { style: { border: '2px solid #f44336', padding: '15px', borderRadius: '8px' } }, fields: [{ type: 'row', fields: [{ name: 'verifiedAmount', type: 'number', label: '已核实收款额', admin: { width: '33%', readOnly: true } }, { name: 'pendingAmount', type: 'number', label: '待收款金额', admin: { width: '33%', readOnly: true } }, { name: 'auditResult', type: 'select', options: [{ label: '⌛ Waiting Review', value: 'pending' }, { label: '🤝 Payment Matched', value: 'matched' }, { label: '📦 Partially Paid', value: 'partially_paid' }, { label: '⚠️ Amount Mismatch', value: 'error' }], admin: { width: '34%' } }] }, { name: 'auditNotes', type: 'textarea', label: 'Financial Audit Notes' }] }] },
                    ],
                },
                {
                    label: '📍 Shipping Info',
                    fields: [
                        // @ts-ignore
                        { name: 'exportLogistics', type: 'ui', admin: { components: { Field: ExportLogisticsWaybill } } },
                        { type: 'row', fields: [{ name: 'fullName', type: 'text', required: true, admin: { width: '50%' } }, { name: 'phoneNumber', type: 'text', required: true, admin: { width: '50%' } }] },
                        { type: 'row', fields: [{ name: 'region', type: 'text', admin: { width: '25%' } }, { name: 'province', type: 'text', admin: { width: '25%' } }, { name: 'city', type: 'text', admin: { width: '25%' } }, { name: 'barangay', type: 'text', admin: { width: '25%' } }] },
                        { name: 'streetAddress', type: 'textarea', required: true },
                        { name: 'cartSessionID', type: 'text', label: 'Cart Session ID (Occupancy Relay)', admin: { readOnly: true } },
                        { name: 'orderInternalNotes', type: 'textarea', label: 'Internal Administrative Notes' }
                    ],
                },
            ],
        },
    ],
};