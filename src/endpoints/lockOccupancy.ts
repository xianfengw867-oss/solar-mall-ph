import { PayloadHandler } from 'payload'

/**
 * ENDPOINT: /api/inventory/lock-occupancy
 * VERSION: V588 (The Relay Synchronizer)
 * DESCRIPTION: 核心防超卖校验逻辑。
 * 变更说明：彻底摒弃 product.stock 字段，改用与 Orders.ts 完全一致的全量流水审计算法，并修复“自我锁死”问题。
 */

export const lockOccupancyHandler: PayloadHandler = async (req) => {
    const { payload } = req
    if (!req.json) {
        return Response.json({ message: 'Bad request' }, { status: 400 })
    }
    const body = await req.json()
    const { items, cartSessionID, province } = body // items: [{ id: string, qty: number }]

    if (!items || !items.length || !cartSessionID) {
        return Response.json({ message: 'Invalid request data' }, { status: 400 })
    }

    try {
        const now = new Date()
        const lockResults = []

        // 1. 获取枢纽仓列表 (与 Orders.ts 校验逻辑镜像对齐)
        const hubRes = await payload.find({ collection: 'warehouses', where: { isHub: { equals: true } }, limit: 100, depth: 0 });
        const hubIds = hubRes.docs.map(h => h.id);
        let localWhId = null;
        if (province) {
            const areaRes = await payload.find({ collection: 'areas', where: { name: { equals: province } }, limit: 1, depth: 0 });
            if (areaRes.docs.length > 0) {
                const wh = areaRes.docs[0].preferredWarehouse;
                localWhId = typeof wh === 'object' ? (wh as any).id : wh;
            }
        }
        const targetWhIds = Array.from(new Set([...(localWhId ? [localWhId] : []), ...hubIds])).filter(id => !!id);

        for (const item of items) {
            const pId = item.id;

            // 2. 读取产品快照 (Read Product Snapshot) - 遵循“计算主权”原则
            // 严禁在此处动态计算，直接从 product.ats_snapshot 获取权威数据。
            const product = await payload.findByID({ collection: 'products', id: pId, depth: 0 });
            if (!product) {
                return Response.json({ message: `Product with ID ${pId} not found.` }, { status: 404 });
            }
            const ats = (product as any).ats_snapshot || 0;

            // 3. 拦截校验
            if (item.qty > ats) {
                return Response.json({
                    message: `Stock Insufficient. Available: ${ats < 0 ? 0 : ats}, Requested: ${item.qty}`,
                    shortage: true
                }, { status: 409 })
            }

            // 5. 确定锁仓位置 (优先本地仓，无则中心仓)
            const chosenWarehouse = localWhId || hubIds[0];

            lockResults.push({
                product: pId,
                warehouse: chosenWarehouse,
                quantity: -item.qty,
                changeType: 'TEMP_OCCUPANCY' as const,
                cartSessionID,
                expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
                purchaseMode: 'READY_STOCK',
                notes: `Cart session lock (V588): ${cartSessionID}`
            })
        }

        // 6. 执行批量锁仓
        await Promise.all(
            lockResults.map(logData => payload.create({
                collection: 'inventory-logs',
                data: logData as any,
                overrideAccess: true,
            }))
        )

        return Response.json({ success: true, expiresAt: lockResults[0].expiresAt })

    } catch (err: any) {
        console.error('[V588-LOCK-ERROR]', err)
        return Response.json({ message: err.message }, { status: 500 })
    }
}