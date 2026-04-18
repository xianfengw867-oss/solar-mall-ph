
import { getPayload } from 'payload';
import configPromise from '../payload.config.js';
import dotenv from 'dotenv';

dotenv.config();

/**
 * SCENARIO 1, STEP 1: SETUP
 * 1. Finds or creates a test product.
 * 2. Ensures it has at least 100 ATS.
 * 3. Logs the initial state for the audit report.
 */
async function setup() {
  console.log('--- 场景一，步骤一：初始化测试环境 ---');
  const payload = await getPayload({ config: configPromise });

  try {
    // 1. Get a warehouse
    const warehouses = await payload.find({
      collection: 'warehouses',
      where: { type: { equals: 'OWN_INTERNAL' } },
      limit: 1,
    });
    if (!warehouses.totalDocs) throw new Error('找不到 OWN_INTERNAL 类型的仓库。');
    const warehouseId = warehouses.docs[0].id;

    // 2. Find a suitable test product or create one
    let testProduct = (await payload.find({
        collection: 'products',
        where: { 
            ats_snapshot: { greater_than_equal: 100 },
            model: { not_like: 'AUTO-T-' } // Avoid using products from other tests
        } as any, // HACK: Bypass stale payload-types.ts
        limit: 1,
        depth: 0,
    })).docs[0];

    if (testProduct) {
        console.log(`[数据准备] 使用现有产品: ${testProduct.model} (ID: ${testProduct.id})`);
    } else {
        console.log('[数据准备] 未找到合适产品，正在创建新测试产品...');
        const brands = await payload.find({ collection: 'brands', limit: 1 });
        const categories = await payload.find({ collection: 'categories', limit: 1 });
        if (!brands.docs.length || !categories.docs.length) {
            throw new Error('需要至少一个品牌和分类用于创建产品');
        }

        testProduct = await payload.create({
            collection: 'products',
            data: {
                model: `AUDIT-S1-PRODUCT-${Date.now()}`,
                name: '审计场景一测试产品',
                price: 5000,
                brand: brands.docs[0].id,
                category: categories.docs[0].id,
                status: 'published',
            },
        });

        await payload.create({
            collection: 'inventory-logs',
            data: {
                product: testProduct.id,
                warehouse: warehouseId,
                changeType: 'INVENTORY_IN',
                quantity: 100,
                purchaseMode: 'READY_STOCK',
                notes: '审计场景1 - 初始库存',
            } as any, // HACK: Bypass stale payload-types.ts
        });
        
        // Refetch to get the updated snapshots
        testProduct = await payload.findByID({ collection: 'products', id: testProduct.id, depth: 0 });
        console.log(`[数据准备] 已创建新产品: ${testProduct.model} (ID: ${testProduct.id})`);
    }

    // 3. Log initial state
    console.log('\n--- [测试前数据] ---');
    console.log(`产品ID: ${testProduct.id}`);
    console.log(`产品型号: ${testProduct.model}`);
    console.log(`初始 ats_snapshot: ${testProduct.ats_snapshot}`);
    console.log(`初始 onhand_snapshot: ${testProduct.onhand_snapshot}`);
    console.log('--------------------\n');

  } catch (error) {
    console.error('审计脚本执行失败:', error);
  } finally {
    process.exit(0);
  }
}

setup();
