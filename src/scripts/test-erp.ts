import dotenv from 'dotenv' 
dotenv.config({ path: 'd:/17 菲律宾/solar-mall-ph/solar-admin-v2/test.env' })

import { getPayload } from 'payload' 
import configPromise from '../payload.config.js' 

// Helper to check snapshot values 
async function checkSnapshot(payload: any, productId: string, expectedAts: number, expectedOnhand: number, context: string) { 
    const product = await payload.findByID({ collection: 'products', id: productId, depth: 0 });
    const ats = product.ats_snapshot;
    const onhand = product.onhand_snapshot;
    if (ats !== expectedAts || onhand !== expectedOnhand) { 
        throw new Error(`[${context}] FAILED: Expected ATS: ${expectedAts}, On-hand: ${expectedOnhand}. Got ATS: ${ats}, On-hand: ${onhand}`);
    }
    console.log(`  ✅ [${context}] PASSED: ATS: ${ats}, On-hand: ${onhand}`);
}

async function runERPTest() { 
    console.log('🚀 启动 ERP 全流程审计脚本...');
    let payload: any;
    let testProduct: any;
    let order: any;
    let adminUser: any;

    try {
        payload = await getPayload({ config: configPromise });

        console.log('\n--- [环境清理与准备] ---');
        await payload.delete({ collection: 'products', where: { model: { like: 'AUDIT-T-' } } });
        await payload.delete({ collection: 'orders', where: { orderNumber: { like: 'AUDIT-ORDER-' } } });
        console.log('  -> 清理旧测试数据...');

        const [brands, categories, warehouses, users] = await Promise.all([
            payload.find({ collection: 'brands', limit: 1 }),
            payload.find({ collection: 'categories', limit: 1 }),
            payload.find({ collection: 'warehouses', where: { type: { equals: 'OWN_INTERNAL' } }, limit: 1 }),
            payload.find({ collection: 'users', where: { rootAdmin: { equals: true } }, limit: 1 })
        ]);

        if (!brands.totalDocs || !categories.totalDocs || !warehouses.totalDocs || !users.totalDocs) {
            throw new Error('❌ 环境数据不足：请确保后台已有品牌、分类、OWN_INTERNAL 仓库和 rootAdmin 用户。');
        }

        const brandId = brands.docs[0].id;
        const catId = categories.docs[0].id;
        const mainWhId = warehouses.docs[0].id;
        adminUser = users.docs[0];
        console.log(`  -> 环境检查通过，使用仓库 [${warehouses.docs[0].name}] 和操作员 [${adminUser.email}]`);

        console.log('\n--- [场景 1: 现货下单 -> 锁仓 & 快照扣减] ---');
        testProduct = await payload.create({
            collection: 'products',
            data: { model: `AUDIT-T-${Date.now()}`, name: '全流程审计测试产品', brand: brandId, category: catId, status: 'published', price: 100 },
        });
        console.log(`  -> 创建测试产品 ID: ${testProduct.id}`);
        await checkSnapshot(payload, testProduct.id, 0, 0, 'S1.1: 初始状态');

        await payload.create({
            collection: 'inventory-logs',
            data: { product: testProduct.id, warehouse: mainWhId, changeType: 'ADJUSTMENT', quantity: 100, operator: adminUser.id },
        });
        console.log('  -> +100 库存 (ADJUSTMENT)');
        await checkSnapshot(payload, testProduct.id, 100, 100, 'S1.2: 入库后');

        order = await payload.create({
            collection: 'orders',
            user: adminUser,
            data: {
                status: 'confirmed',
                // @ts-ignore
                items: [{ product: testProduct.id, quantity: 10, purchaseMode: 'READY_STOCK' }],
                orderNumber: 'AUDIT-ORDER-1', totalAmount: 1000, customer: adminUser.id, fullName: 'Test', streetAddress: 'Test', phoneNumber: '123',
            },
        });
        console.log(`  -> 创建 Confirmed 状态订单 ID: ${order.id}`);
        await checkSnapshot(payload, testProduct.id, 90, 100, 'S1.3: 锁仓后');

        console.log('\n--- [场景 2: 订单取消 -> 解锁 & 快照回滚] ---');
        await payload.update({ collection: 'orders', id: order.id, data: { status: 'cancelled' }, user: adminUser });
        console.log('  -> 订单状态更新为 Cancelled');
        await checkSnapshot(payload, testProduct.id, 100, 100, 'S2.1: 解锁后');

        console.log('\n--- [场景 3: 售后回仓 -> 快照增加] ---');
        await payload.create({
            collection: 'inventory-logs',
            data: { product: testProduct.id, warehouse: mainWhId, changeType: 'RETURN_RESTOCK', quantity: 5, operator: adminUser.id },
        });
        console.log('  -> +5 库存 (RETURN_RESTOCK)');
        await checkSnapshot(payload, testProduct.id, 105, 105, 'S3.1: 退货入库后');

        console.log('\n--- [场景 4: 负库存拦截] ---');
        try {
            console.log('  -> 尝试创建超卖订单 (需110件，库存105件)...');
            await payload.create({
                collection: 'orders',
                user: adminUser,
                data: {
                    status: 'confirmed',
                    // @ts-ignore
                    items: [{ product: testProduct.id, quantity: 110, purchaseMode: 'READY_STOCK' }],
                    orderNumber: 'AUDIT-ORDER-2', totalAmount: 11000, customer: adminUser.id, fullName: 'Test', streetAddress: 'Test', phoneNumber: '123',
                },
            });
            throw new Error('[S4.1] FAILED: 超卖订单未被拦截！');
        } catch (error: any) {
            if (error.message.includes('[熔断器] 库存不足')) {
                console.log('  ✅ [S4.1] PASSED: 成功拦截超卖订单，并收到预期错误信息。');
            } else {
                throw error; // Re-throw unexpected errors
            }
        }
        await checkSnapshot(payload, testProduct.id, 105, 105, 'S4.2: 拦截后库存不变');

        console.log("\n--- [场景 5: 已确认订单增量修改拦截] ---");
        // At this point, stock is 105 ATS, 105 On-hand.
        // We re-use the order from Scene 1 & 2.
        await payload.update({ collection: 'orders', id: order.id, data: { status: 'confirmed' }, user: adminUser });
        console.log("  -> 重新确认订单 (原订单10件)...");
        await checkSnapshot(payload, testProduct.id, 95, 105, 'S5.1: 重新锁仓后 (105-10=95)');

        try {
            console.log('  -> 尝试为已确认订单增加超额库存 (95可用，从10件增到110件)...');
            await payload.update({
                collection: 'orders',
                id: order.id,
                user: adminUser,
                data: {
                    // @ts-ignore
                    items: [{ product: testProduct.id, quantity: 110, purchaseMode: 'READY_STOCK' }], // Original was 10, new is 110, delta is 100
                },
            });
            throw new Error('[S5.2] FAILED: 已确认订单的超额修改未被拦截！');
        } catch (error: any) {
            if (error.message.includes('[熔断器] 增加库存失败')) {
                console.log('  ✅ [S5.2] PASSED: 成功拦截已确认订单的增量超卖。');
            } else {
                throw error; // Re-throw unexpected errors
            }
        }
        await checkSnapshot(payload, testProduct.id, 95, 105, 'S5.3: 拦截后库存不变');

        console.log('  -> 尝试为已确认订单增加有效库存 (95可用，从10件增到15件)...');
        await payload.update({
            collection: 'orders',
            id: order.id,
            user: adminUser,
            data: {
                // @ts-ignore
                items: [{ product: testProduct.id, quantity: 15, purchaseMode: 'READY_STOCK' }], // Original was 10, new is 15, delta is 5
            },
        });
        await checkSnapshot(payload, testProduct.id, 90, 105, 'S5.4: 增量修改成功后 (95-5=90)');

        console.log("\n✨ [审计结论]：五项核心场景全部通过，逻辑闭环达成，账实相符。\n");

    } catch (error: any) {
        console.error('\n🔴 测试中断:', error.message);
        process.exit(1);
    } finally {
        console.log('--- [测试结束] ---');
        process.exit(0);
    }
}

runERPTest();
