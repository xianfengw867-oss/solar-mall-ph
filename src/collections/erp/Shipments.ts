import { CollectionConfig } from 'payload';

import { COLLECTION_SLUG_SHIPMENTS, COLLECTION_SLUG_ORDERS, COLLECTION_SLUG_WAREHOUSES, COLLECTION_SLUG_PRODUCTS, COLLECTION_SLUG_INVENTORY_LOGS } from '../../constants/slugs';

/**
 * COLLECTION: Shipments
 * VERSION: V012-STABLE-PRO (Full Linkage Engine + Single Source of Truth)
 * 核心增强：
 * 1. 唯一发货核销中枢：彻底取代 Orders 中的发货钩子，防止双重扣款。
 * 2. 精确对冲：现货车道解锁采用正数的 `ORDER_UNLOCK` 流水。
 * 3. 自动反写：实时计算并回传更新 Orders 集合的 shippedQuantity、pendingQuantity 及 status。
 */

export const Shipments: CollectionConfig = {
    slug: COLLECTION_SLUG_SHIPMENTS,
    admin: {
        useAsTitle: 'shipmentNumber',
        defaultColumns: ['shipmentNumber', 'order', 'sourceWarehouse', 'createdAt'],
        group: 'ERP System',
    },
    access: { read: () => true, create: () => true },
    fields: [
        { name: 'shipmentNumber', type: 'text', unique: true, admin: { position: 'sidebar', description: 'Auto-generated if left blank' } },
        // { name: 'clientUI', type: 'ui', admin: { components: { Field: ShipmentItemsClient } } },
        { name: 'order', type: 'relationship', relationTo: COLLECTION_SLUG_ORDERS, required: true, admin: { readOnly: true } },
        { name: 'sourceWarehouse', type: 'relationship', relationTo: COLLECTION_SLUG_WAREHOUSES, required: true, admin: { readOnly: true } },
        {
            name: 'shippedItems', type: 'array', required: true, admin: { readOnly: true },
            fields: [
                { name: 'product', type: 'relationship', relationTo: COLLECTION_SLUG_PRODUCTS, required: true },
                { name: 'mode', type: 'select', options: [{ label: 'Ready Stock', value: 'READY_STOCK' }, { label: 'Sourcing', value: 'SOURCING' }] },
                { name: 'quantity', type: 'number', required: true },
            ],
        },
        { name: 'notes', type: 'textarea' },
    ],
    hooks: {
        beforeChange: [
            async ({ data, operation }) => {
                if (operation === 'create' && !data.shipmentNumber) {
                    const date = new Date();
                    const stamp = date.getTime().toString().slice(-6);
                    data.shipmentNumber = `SHP${date.getFullYear()}${(date.getMonth() + 1).toString().padStart(2, '0')}${stamp}`;
                }
                return data;
            },
        ],
        // --- 核心发货核销引擎 (Single Source of Truth) ---
        afterChange: [
            async ({ doc, req, operation }) => {
                if (operation === 'create' && doc.shippedItems && doc.shippedItems.length > 0) {
                    const operatorId = req.user ?.id;
                    const orderId = typeof doc.order === 'object' ? doc.order.id : doc.order;
                    const warehouseId = typeof doc.sourceWarehouse === 'object' ? doc.sourceWarehouse.id : doc.sourceWarehouse;

                    const orderRes = await req.payload.find({ collection: COLLECTION_SLUG_ORDERS, where: { id: { equals: orderId } }, limit: 1, depth: 0 });
                    if (orderRes.docs.length === 0) return;
                    const order = orderRes.docs[0];

                    let allFullyShipped = true;
                    const updatedItems = [];

                    for (const orderItem of order.items) {
                        const pId = typeof orderItem.product === 'object' ? orderItem.product.id : orderItem.product;
                        const shippedItem = doc.shippedItems.find((si: any) => {
                            const siPId = typeof si.product === 'object' ? si.product.id : si.product;
                            return String(siPId) === String(pId) && si.mode === orderItem.purchaseMode;
                        });

                        let currentShipped = Number(orderItem.shippedQuantity) || 0;
                        const totalQty = Number(orderItem.quantity) || 0;

                        if (shippedItem) {
                            const shipQty = Number(shippedItem.quantity) || 0;
                            currentShipped += shipQty;

                            // 1. 现货释放锁仓对冲逻辑 (代采无锁，完美豁免)
                            if (orderItem.purchaseMode === 'READY_STOCK') {
                                let remainingToUnlock = shipQty;
                                const locks = await req.payload.find({
                                    collection: COLLECTION_SLUG_INVENTORY_LOGS,
                                    where: { and: [{ relatedOrder: { equals: String(orderId) } }, { changeType: { equals: 'ORDER_LOCK' } }, { product: { equals: String(pId) } }, { quantity: { less_than: 0 } }] },
                                    limit: 100,
                                    depth: 0
                                });

                                for (const log of locks.docs) {
                                    if (remainingToUnlock <= 0) break;
                                    const unlockQty = Math.min(remainingToUnlock, Math.abs(Number(log.quantity) || 0));
                                    // ⚠️ 修复点：严格使用 ORDER_UNLOCK 正数记录，确保财务审计能对齐
                                     await req.payload.create({ collection: COLLECTION_SLUG_INVENTORY_LOGS, data: { product: pId, warehouse: typeof log.warehouse === 'object' ? log.warehouse.id : log.warehouse, changeType: 'ORDER_UNLOCK', quantity: unlockQty, purchaseMode: 'READY_STOCK', orderItemID: orderItem.id, relatedOrder: orderId, operator: operatorId, transferID: order.orderNumber, notes: `发货自动释放锁仓: ${doc.shipmentNumber}` } as any, overrideAccess: true });
                                     remainingToUnlock -= unlockQty;
                                }
                            }

                            // 2. 真实扣减实物大盘 (支持物理仓和虚拟仓)
                             await req.payload.create({ collection: COLLECTION_SLUG_INVENTORY_LOGS, data: { product: pId, warehouse: warehouseId, changeType: 'SHIPPED_OUT', quantity: -shipQty, purchaseMode: orderItem.purchaseMode, orderItemID: orderItem.id, relatedOrder: orderId, operator: operatorId, transferID: order.orderNumber, notes: `发货核减实物: ${doc.shipmentNumber}` } as any, overrideAccess: true });
                        }

                        if (currentShipped < totalQty) allFullyShipped = false;
                        updatedItems.push({ ...orderItem, shippedQuantity: currentShipped, pendingQuantity: Math.max(0, totalQty - currentShipped) });
                    }

                    // 3. 回写 Order 状态闭环
                    let newStatus: 'confirmed' | 'partially_shipped' | 'shipped' = order.status as any;
                    if (['confirmed', 'partially_shipped'].includes(order.status as any)) {
                        newStatus = allFullyShipped ? 'shipped' : 'partially_shipped';
                    }

                    await req.payload.update({ collection: COLLECTION_SLUG_ORDERS, id: orderId, data: { items: updatedItems, status: newStatus }, overrideAccess: true, disableHooks: false } as any);
                }
            }
        ]
    },
};



