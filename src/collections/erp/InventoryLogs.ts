import { CollectionConfig } from 'payload';
import { COLLECTION_SLUG_INVENTORY_LOGS, COLLECTION_SLUG_PRODUCTS, COLLECTION_SLUG_WAREHOUSES, COLLECTION_SLUG_ORDERS, COLLECTION_SLUG_USERS } from '../../constants/slugs';

/**
 * COLLECTION: InventoryLogs
 * VERSION: V589 (ERP Constitution - Indexed & Occupancy Edition)
 * 核心变更：
 * 1. 保持 V585 物理库存同步逻辑。
 * 2. 【增强】为 product, warehouse, changeType, cartSessionID, expiresAt 注入索引。
 * 3. 极大幅度提升 ATS 计算（sum 查询）在高并发下的性能。
 */

const adjustProductSnapshots = async (payload: any, doc: any, operation: 'create' | 'delete') => {
    try {
        const productId = typeof doc.product === 'object' && doc.product !== null ? doc.product.id : doc.product;
        const product = await payload.findByID({ collection: COLLECTION_SLUG_PRODUCTS, id: productId, depth: 0 });
        if (!product) return;

        const qty = operation === 'delete' ? -doc.quantity : doc.quantity;
        let onhand_delta = 0;
        let ats_delta = 0;

        // --- Logic based on ERP Data Dictionary V1.1 ---
        switch (doc.changeType) {
            case 'INVENTORY_IN':
            case 'RETURN_RESTOCK':
            case 'ADJUSTMENT':
            case 'LOSS':
                onhand_delta = qty;
                ats_delta = qty;
                break;

            case 'SOURCING_IN': // Isolation Wall Principle
                onhand_delta = qty;
                ats_delta = 0; // Does not affect ATS
                break;

            case 'SHIPPED_OUT':
                onhand_delta = qty; // Qty is negative
                // Only ready stock shipments affect ATS. Sourcing shipments affect a different pool.
                if (doc.purchaseMode === 'READY_STOCK') {
                    ats_delta = qty;
                }
                break;

            case 'ORDER_LOCK':
            case 'ORDER_UNLOCK':
            case 'TEMP_OCCUPANCY':
            case 'TEMP_RELEASE':
                onhand_delta = 0; // These are not physical movements
                ats_delta = qty;
                break;
        }

        const newOnhand = (product.onhand_snapshot || 0) + onhand_delta;
        const newAts = (product.ats_snapshot || 0) + ats_delta;

        await payload.update({
            collection: COLLECTION_SLUG_PRODUCTS,
            id: productId,
            data: {
                onhand_snapshot: newOnhand,
                ats_snapshot: newAts,
            },
            overrideAccess: true,
            disableHooks: true,
        });
    } catch (err) { console.error(`[Snapshot-Engine-ERROR] Failed to sync snapshots for product ${doc.product}:`, err); }
};

export const InventoryLogs: CollectionConfig = {
    slug: COLLECTION_SLUG_INVENTORY_LOGS,
    admin: {
        useAsTitle: 'id',
        group: 'ERP Management',
        defaultColumns: ['createdAt', 'product', 'changeType', 'quantity', 'expiresAt', 'relatedOrder']
    },
    access: {
        read: () => true,
        create: ({ req: { user } }) => Boolean(user),
        update: () => false,
        delete: ({ req: { user } }) => Boolean(user)
    },
    hooks: {
        afterChange: [
            async ({ doc, req, operation }) => {
                if (operation === 'create' && doc.product) { // Defensive check
                    // Hand over to the new snapshot engine
                    await adjustProductSnapshots(req.payload, doc, 'create');
                }
            },
        ],
        afterDelete: [
            async ({ doc, req }) => {
                // Deleting a log means reversing its effect
                await adjustProductSnapshots(req.payload, doc, 'delete');
            },
        ],
    },
    fields: [
        {
            type: 'row',
            fields: [
                { name: 'product', type: 'relationship', relationTo: COLLECTION_SLUG_PRODUCTS, required: true, index: true, admin: { width: '50%' } },
                { name: 'warehouse', type: 'relationship', relationTo: COLLECTION_SLUG_WAREHOUSES, required: true, index: true, admin: { width: '50%' } }
            ]
        },
        {
            type: 'row',
            fields: [
                {
                    name: 'changeType',
                    type: 'select',
                    required: true,
                    index: true,
                    admin: { width: '40%' },
                    options: [
                        { label: 'Temp Occupancy (15min 临时占位)', value: 'TEMP_OCCUPANCY' },
                        { label: 'Temp Release (释放占位)', value: 'TEMP_RELEASE' },
                        { label: 'Temp Lock (临时锁)', value: 'TEMP_LOCK' },
                        { label: 'Temp Unlock (释放临时锁)', value: 'TEMP_UNLOCK' },
                        { label: 'Ready Stock In (现货入库)', value: 'INVENTORY_IN' },
                        { label: 'Sourcing In (代采入库)', value: 'SOURCING_IN' },
                        { label: 'Order Lock (订单锁仓)', value: 'ORDER_LOCK' },
                        { label: 'Order Unlock (释放锁仓)', value: 'ORDER_UNLOCK' },
                        { label: 'Shipped Out (正式发货)', value: 'SHIPPED_OUT' },
                        { label: 'Return Restock (退货回仓)', value: 'RETURN_RESTOCK' },
                        { label: 'Adjustment (调拨/盘点)', value: 'ADJUSTMENT' },
                        { label: 'Scrap (损耗)', value: 'LOSS' },
                    ]
                },
                { name: 'quantity', type: 'number', required: true, label: '数量 (增量值)', admin: { width: '30%' } },
                {
                    name: 'purchaseMode',
                    type: 'select',
                    required: true,
                    index: true,
                    defaultValue: 'READY_STOCK',
                    options: [
                        { label: 'Ready Stock (现货)', value: 'READY_STOCK' },
                        { label: 'Sourcing (代采/JIT)', value: 'SOURCING' },
                    ],
                    admin: { width: '30%' }
                }
            ],
        },
        {
            type: 'row',
            fields: [
                { name: 'relatedOrder', type: 'relationship', relationTo: COLLECTION_SLUG_ORDERS, label: '关联订单', index: true, admin: { width: '40%' } },
                { name: 'cartSessionID', type: 'text', label: '购物车会话ID', index: true, admin: { width: '30%' } },
                { name: 'orderItemID', type: 'text', label: '订单项关联ID', admin: { width: '30%' } },
            ]
        },
        {
            type: 'row',
            fields: [
                { name: 'expiresAt', type: 'date', label: '占位失效时间', index: true, admin: { width: '40%' } },
                { name: 'transferID', type: 'text', label: '调拨关联码', admin: { width: '30%' } },
                {
                    name: 'operator',
                    type: 'relationship',
                    relationTo: COLLECTION_SLUG_USERS,
                    required: true,
                    defaultValue: ({ user }: any) => user ?.id,
                    admin: { width: '30%' }
                },
            ]
        },
        { name: 'notes', type: 'textarea', label: '备注说明' },
    ],
};



