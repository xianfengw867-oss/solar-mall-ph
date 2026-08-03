import { CollectionConfig } from 'payload';
import { ValidationError } from 'payload'; // 引入官方校验错误类
import { COLLECTION_SLUG_WAREHOUSE_TRANSFERS, COLLECTION_SLUG_WAREHOUSES, COLLECTION_SLUG_INVENTORY_LOGS, COLLECTION_SLUG_PRODUCTS, COLLECTION_SLUG_USERS } from '../../constants/slugs';

/**
 * COLLECTION: WarehouseTransfers
 * VERSION: V007 (Final Layout & Authority Edition)
 * 描述：仓库调拨单 - 第二阶段完结版。
 * 优化：状态栏右侧对齐，增强操作员直觉，完美闭环 rootAdmin 权限与身份透传。
 */

export const WarehouseTransfers: CollectionConfig = {
    slug: COLLECTION_SLUG_WAREHOUSE_TRANSFERS,
    admin: {
        useAsTitle: 'transferNumber',
        group: 'ERP Management',
        defaultColumns: ['transferNumber', 'fromWarehouse', 'toWarehouse', 'status', 'createdAt'],
    },
    hooks: {
        // 1. 身份注入
        beforeValidate: [
            async ({ data, req }) => {
                if (req.user) data.operator = req.user.id;
                return data;
            }
        ],
        // 2. 核心权限校验
        beforeChange: [
            async ({ data, req, operation }) => {
                // A. 自动单号
                if (operation === 'create' && !data.transferNumber) {
                    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
                    data.transferNumber = `TR-${dateStr}-${Math.floor(Math.random() * 900) + 100}`;
                }

                // B. 分级权限锁 (对齐 rootAdmin)
                if (data.status === 'completed') {
                    const fromWhId = typeof data.fromWarehouse === 'object' ? data.fromWarehouse.id : data.fromWarehouse;
                    const toWhId = typeof data.toWarehouse === 'object' ? data.toWarehouse.id : data.toWarehouse;

                    const [fromWh, toWh] = await Promise.all([
                        req.payload.findByID({ collection: COLLECTION_SLUG_WAREHOUSES, id: fromWhId, depth: 0 }),
                        req.payload.findByID({ collection: COLLECTION_SLUG_WAREHOUSES, id: toWhId, depth: 0 })
                    ]);

                    const isRelateVirtual = fromWh ?.type === 'VIRTUAL' || toWh ?.type === 'VIRTUAL';
                    const isRoot = req.user ?.rootAdmin === true;

                    if (isRelateVirtual && !isRoot) {
                        // 抛出 ValidationError，尝试在 UI 弹出具体红字
                        throw new ValidationError({
                            errors: [{
                                message: 'Call Figo to confirm',
                                path: 'status'
                            }]
                        });
                    }
                }
                return data;
            }
        ],
        // 3. 联动生成流水 (身份隧道透传)
        afterChange: [
            async ({ doc, previousDoc, req }) => {
                if (doc.status === 'completed' && previousDoc ?.status !== 'completed') {
                    try {
                        const fromWhId = typeof doc.fromWarehouse === 'object' ? doc.fromWarehouse.id : doc.fromWarehouse;
                        const toWhId = typeof doc.toWarehouse === 'object' ? doc.toWarehouse.id : doc.toWarehouse;

                         const fromWh = await req.payload.findByID({ collection: COLLECTION_SLUG_WAREHOUSES, id: fromWhId, depth: 0 });
                        const isFromVirtual = fromWh ?.type === 'VIRTUAL';

                        for (const item of doc.items) {
                            const productId = typeof item.product === 'object' ? item.product.id : item.product;
                            const qty = Number(item.quantity);

                            // A. 调出流水
                             await req.payload.create({
                                 collection: COLLECTION_SLUG_INVENTORY_LOGS,
                                data: {
                                    product: productId,
                                    warehouse: fromWhId,
                                     changeType: isFromVirtual ? 'SOURCING_IN' : 'ADJUSTMENT',
                                    quantity: -qty,
                                    transferID: doc.transferNumber,
                                    operator: doc.operator,
                                    notes: `OUT: ${isFromVirtual ? '(Virtual Sourcing)' : 'Physical'}`,
                                },
                            });

                            // B. 调入流水
                             await req.payload.create({
                                 collection: COLLECTION_SLUG_INVENTORY_LOGS,
                                data: {
                                    product: productId,
                                    warehouse: toWhId,
                                    changeType: 'ADJUSTMENT',
                                    quantity: qty,
                                    transferID: doc.transferNumber,
                                    operator: doc.operator,
                                    notes: `IN: From ${doc.transferNumber}`,
                                },
                            });
                        }
                    } catch (err: any) {
                        console.error("[V007-ERROR] Audit chain broken:", err.message);
                    }
                }
            }
        ]
    },
    fields: [
        {
            name: 'transferNumber',
            type: 'text',
            label: 'Transfer No.',
            admin: { readOnly: true },
        },
        {
            type: 'row',
            fields: [
                 { name: 'fromWarehouse', type: 'relationship', relationTo: COLLECTION_SLUG_WAREHOUSES, required: true, admin: { width: '50%' } },
                 { name: 'toWarehouse', type: 'relationship', relationTo: COLLECTION_SLUG_WAREHOUSES, required: true, admin: { width: '50%' } },
            ],
        },
        {
            name: 'items',
            type: 'array',
            label: 'Transfer Items',
            required: true,
            fields: [
                {
                    type: 'row',
                    fields: [
                         { name: 'product', type: 'relationship', relationTo: COLLECTION_SLUG_PRODUCTS, required: true, admin: { width: '70%' } },
                        { name: 'quantity', type: 'number', required: true, min: 1, admin: { width: '30%' } },
                    ],
                },
            ],
        },
        {
            name: 'remark',
            type: 'textarea',
            label: 'Notes / Reason',
        },
        // --- 侧边栏布局 ---
        {
            name: 'operator',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_USERS,
            admin: {
                position: 'sidebar',
                readOnly: true,
                description: 'Current Operator (Locked)',
            },
        },
        {
            name: 'status',
            type: 'select',
            defaultValue: 'draft',
            required: true,
            options: [
                { label: 'Draft', value: 'draft' },
                { label: 'Completed (Finalize)', value: 'completed' },
            ],
            admin: {
                position: 'sidebar',
                description: 'Finalize to update stock.',
            },
        },
    ],
};