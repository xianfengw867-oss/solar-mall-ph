import dotenv from 'dotenv';
import path from 'path';
import { getPayload } from 'payload';
import configPromise from '../payload.config.js';
import assert from 'assert';

// Initialize environment variables
dotenv.config({ path: path.resolve(__dirname, '../../test.env') });

/**
 * Full-Chain Ignition Test for Stock Dashboard V2
 * 
 * This script verifies the absolute isolation of 'Ready Stock' and 'Sourcing' logic
 * across the entire data pipeline, from order creation to the final dashboard aggregation.
 * It follows the logic defined in 《ERP 重构阶段最高逻辑 V2.0.2》.
 */

// Helper to fetch dashboard data
const getDashboardData = async (): Promise<{ sourcingShortage: number; warehouseStats: any[] }> => {
  // This simulates a frontend call to the API endpoint
  const response = await fetch(`${process.env.PAYLOAD_PUBLIC_SERVER_URL}/api/stock-dashboard`, {
    headers: {
      // NOTE: In a real test suite, we'd log in a test user and pass the JWT.
      // For this script, we can assume the endpoint is accessible in a test context.
    },
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch dashboard data: ${response.statusText} - ${errorText}`);
  }
  return response.json();
};

const runTest = async () => {
  const payload = await getPayload({ config: configPromise });

  console.log('--- STARTING DASHBOARD FIRE TEST ---');

  // ====================================
  // 1. SETUP: Create a clean state
  // ====================================
  console.log('\n[Phase 1] Setting up clean test environment...');

  // Clean up previous test data
  await payload.delete({ collection: 'orders', where: { orderNumber: { like: 'FTEST-' } }, overrideAccess: true });
  await payload.delete({ collection: 'products', where: { model: { equals: 'FIRE-TEST-SKU' } }, overrideAccess: true });
  await payload.delete({ collection: 'warehouses', where: { name: { equals: 'FireTest-WH' } }, overrideAccess: true });
  await payload.delete({ collection: 'inventory-logs', where: { notes: { like: '[FireTest]' } }, overrideAccess: true });

  // Create test entities
  const adminUser = (await payload.find({ collection: 'users', where: { email: { equals: 'dev@payloadcms.com' } }, limit: 1 })).docs[0];
  if (!adminUser) throw new Error('Admin user not found. Please ensure `dev@payloadcms.com` exists.');

  const warehouse = await payload.create({
    collection: 'warehouses',
    data: { name: 'FireTest-WH', isHub: false } as any,
    overrideAccess: true,
  });

  const product = await payload.create({
    collection: 'products',
    data: { model: 'FIRE-TEST-SKU', name: 'Fire Test Product' } as any,
    overrideAccess: true,
  });

  console.log('Test entities created.');

  // ====================================
  // SCENARIO 1: Parallel Start
  // ====================================
  console.log('\n[Scenario 1] Verifying parallel display of Ready Stock and Sourcing Shortage...');

  // 1a. Create 100 units of physical ready stock
  await payload.create({
    collection: 'inventory-logs',
    data: {
      product: product.id,
      warehouse: warehouse.id,
      changeType: 'INVENTORY_IN',
      quantity: 100,
      purchaseMode: 'READY_STOCK',
      operator: adminUser.id,
      notes: '[FireTest] Initial ready stock',
    } as any,
    overrideAccess: true,
  });
  console.log('Created 100 units of INVENTORY_IN log.');

  // 1b. Create a 20-unit sourcing shortage via a confirmed order
  await payload.create({
    collection: 'orders',
    data: {
      orderNumber: 'FTEST-SOURCING-01',
      status: 'confirmed',
      items: [{ product: product.id, purchaseMode: 'SOURCING', quantity: 20 }],
      // Required fields for order to be valid
      fullName: 'Test User',
      phoneNumber: '123456',
      streetAddress: 'Test Address',
    } as any,
    overrideAccess: true,
  });
  console.log('Created a confirmed sourcing order for 20 units.');

  // 1c. Verification
  const dashboard1 = await getDashboardData();
  const wh1_stats = dashboard1.warehouseStats.find((w: any) => w.name === 'FireTest-WH');

  console.log('Dashboard data after initial setup:', JSON.stringify(dashboard1, null, 2));

  assert.strictEqual(dashboard1.sourcingShortage, 20, 'SCENARIO 1 FAILED: Sourcing shortage should be 20.');
  assert.ok(wh1_stats, 'SCENARIO 1 FAILED: FireTest-WH not found in dashboard stats.');
  assert.strictEqual(wh1_stats.physical, 100, 'SCENARIO 1 FAILED: Warehouse physical stock should be 100.');
  assert.strictEqual(wh1_stats.ats, 100, 'SCENARIO 1 FAILED: Warehouse ATS should be 100.');
  assert.strictEqual(wh1_stats.locked, 0, 'SCENARIO 1 FAILED: Warehouse locked stock should be 0.');

  console.log('✅ SCENARIO 1 PASSED: Dashboard correctly displays parallel data.');

  // ====================================
  // SCENARIO 2: Circuit-Breaker Pressure Test
  // ====================================
  console.log('\n[Scenario 2] Verifying circuit-breaker and absolute isolation...');

  // 2a. Create a ready-stock order that consumes most of the stock
  await payload.create({
    collection: 'orders',
    data: {
      orderNumber: 'FTEST-READY-01',
      status: 'confirmed',
      items: [{ product: product.id, purchaseMode: 'READY_STOCK', quantity: 90 }],
      fullName: 'Test User',
      phoneNumber: '123456',
      streetAddress: 'Test Address',
    } as any,
    overrideAccess: true, // This will trigger the afterChange hook to create ORDER_LOCK
  });
  console.log('Created a confirmed ready-stock order for 90 units.');

  // 2b. Verification after locking
  const dashboard2 = await getDashboardData();
  const wh2_stats = dashboard2.warehouseStats.find((w: any) => w.name === 'FireTest-WH');
  
  console.log('Dashboard data after 90-unit lock:', JSON.stringify(dashboard2, null, 2));
  
  assert.strictEqual(dashboard2.sourcingShortage, 20, 'SCENARIO 2a FAILED: Sourcing shortage should remain 20.');
  assert.strictEqual(wh2_stats.physical, 100, 'SCENARIO 2a FAILED: Physical stock should remain 100.');
  assert.strictEqual(wh2_stats.ats, 10, 'SCENARIO 2a FAILED: ATS should be 10 (100 - 90).');
  assert.strictEqual(wh2_stats.locked, 90, 'SCENARIO 2a FAILED: Locked stock should be 90.');
  console.log('✅ SCENARIO 2a PASSED: State correctly updated after locking.');

  // 2c. Attempt to breach the circuit-breaker
  console.log('Attempting to create an order for 11 units (ATS is 10). This should fail.');
  try {
    await payload.create({
        collection: 'orders',
        data: {
            orderNumber: 'FTEST-BREACH-01',
            status: 'confirmed',
            items: [{ product: product.id, purchaseMode: 'READY_STOCK', quantity: 11 }],
            fullName: 'Test User',
            phoneNumber: '123456',
            streetAddress: 'Test Address',
        } as any,
        // We pass `user` and set `overrideAccess: false` to ensure hooks run with user context and access control is enforced
        overrideAccess: false,
        user: adminUser,
    });
    assert.fail('SCENARIO 2b FAILED: Order creation should have failed due to insufficient stock but it succeeded.');
  } catch (error: any) {
    assert.ok(error.message.includes('[熔断器] 库存不足'), 'SCENARIO 2b FAILED: Expected an insufficient stock error from the circuit-breaker.');
    console.log(`Caught expected error: ${error.message}`);
  }

  // 2d. Final state verification to ensure no side-effects
  const dashboard3 = await getDashboardData();
  const wh3_stats = dashboard3.warehouseStats.find((w: any) => w.name === 'FireTest-WH');
  assert.deepStrictEqual(wh3_stats, wh2_stats, 'SCENARIO 2c FAILED: Dashboard state changed after a failed order.');
  
  // Explicitly check no new ORDER_LOCK was created for the failed order
  const locks = await payload.find({ collection: 'inventory-logs', where: { changeType: { equals: 'ORDER_LOCK' } } });
  const lockTotal = locks.docs.reduce((sum, doc) => sum + Math.abs(doc.quantity), 0);
  assert.strictEqual(lockTotal, 90, 'SCENARIO 2d FAILED: An ORDER_LOCK log was created for a failed transaction.');

  console.log('✅ SCENARIO 2 PASSED: Circuit-breaker held and stock was not misappropriated.');

  // ====================================
  // SCENARIO 3: Shortage Accuracy
  // ====================================
  console.log('\n[Scenario 3] Verifying sourcing shortage accuracy...');

  // 3a. Create another sourcing order
  await payload.create({
    collection: 'orders',
    data: {
      orderNumber: 'FTEST-SOURCING-02',
      status: 'confirmed',
      items: [{ product: product.id, purchaseMode: 'SOURCING', quantity: 5 }],
      fullName: 'Test User',
      phoneNumber: '123456',
      streetAddress: 'Test Address',
    } as any,
    overrideAccess: true,
  });
  console.log('Created a second sourcing order for 5 units.');

  // 3b. Verification
  const dashboard4 = await getDashboardData();
  const wh4_stats = dashboard4.warehouseStats.find((w: any) => w.name === 'FireTest-WH');
  assert.strictEqual(dashboard4.sourcingShortage, 25, 'SCENARIO 3 FAILED: Sourcing shortage should be 25 (20 + 5).');
  assert.deepStrictEqual(wh4_stats, wh3_stats, 'SCENARIO 3 FAILED: Ready stock stats should not change after a sourcing order.');
  
  console.log('✅ SCENARIO 3 PASSED: Sourcing shortage is driven only by sourcing orders.');

  // ====================================
  // Final Cleanup
  // ====================================
  console.log('\n[Phase 2] Cleaning up test data...');
  await payload.delete({ collection: 'orders', where: { orderNumber: { like: 'FTEST-' } }, overrideAccess: true });
  await payload.delete({ collection: 'products', where: { id: { equals: product.id } }, overrideAccess: true });
  await payload.delete({ collection: 'warehouses', where: { id: { equals: warehouse.id } }, overrideAccess: true });
  await payload.delete({ collection: 'inventory-logs', where: { notes: { like: '[FireTest]' } }, overrideAccess: true });
  console.log('Cleanup complete.');


  console.log('\n--- ALL DASHBOARD FIRE TESTS PASSED ---');
};

// Run the test
runTest().catch(err => {
  console.error('\n--- TEST FAILED ---');
  console.error(err);
  process.exit(1);
});
