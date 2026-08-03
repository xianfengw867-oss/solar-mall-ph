import { getPayload } from 'payload';
import type { Payload } from 'payload';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import configPromise from '@payload-config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../test.env') });

let payload: Payload;

const TEST_PREFIX = 'TEST_UMM_';

const cleanup = async () => {
    console.log('--- Cleaning up test data ---');
    await payload.delete({ collection: 'customers', where: { email: { like: TEST_PREFIX } } });
    await payload.delete({ collection: 'products', where: { model: { like: TEST_PREFIX } } });
    await payload.delete({ collection: 'orders', where: { orderNumber: { like: TEST_PREFIX } } });
    await payload.delete({ collection: 'commission-logs', where: { reason: { like: TEST_PREFIX } } });
    console.log('--- Cleanup complete ---');
}

const runTest = async () => {
    try {
        payload = await getPayload({ config: configPromise });
        await cleanup();

        console.log('--- Starting UMM Pressure Test ---');

        // 1. Create Sales Rep
        const salesRep = await payload.create({
            collection: 'customers',
            data: {
                email: `${TEST_PREFIX}sales@test.com`,
                password: 'password',
                role: 'SALES_REP',
                commission_rate: 5, // 5% commission
            },
        });
        console.log(`Created Sales Rep: ${salesRep.email}`);

        // 2. Create End User Customers
        const customerEmails = ['customer1@test.com', 'customer2@test.com', 'customer3@test.com'];
        const customerIds = [];
        for (const email of customerEmails) {
            const customer = await payload.create({
                collection: 'customers',
                data: { email: `${TEST_PREFIX}${email}`, password: 'password', role: 'END_USER' },
            });
            customerIds.push(customer.id);
            console.log(`Created Customer: ${customer.email}`);
        }

        // 3. Link customers to sales rep
        await payload.update({
            collection: 'customers',
            id: salesRep.id,
            data: { client_list: customerIds },
        });
        console.log(`Linked ${customerIds.length} customers to Sales Rep.`);

        // 4. Create a test product
        const product = await payload.create({
            collection: 'products',
            data: {
                model: `${TEST_PREFIX}Panel-300W`,
                name: 'Test Solar Panel 300W',
                price: 10000,
            },
        });
        console.log(`Created Product: ${product.model}`);

        // 5. Create orders for each customer
        const orderIds = [];
        for (const customerId of customerIds) {
            for (let i = 0; i < 3; i++) { // 3 orders per customer
                const order = await payload.create({
                    collection: 'orders',
                    data: {
                        customer: customerId, // Assuming orders are linked to customers
                        sales_rep: salesRep.id,
                        totalAmount: 10000 * (i + 1),
                        status: 'confirmed',
                        items: [{ product: product.id, quantity: i + 1, pendingQuantity: 0 }],
                        orderNumber: `${TEST_PREFIX}ORDER_${customerId.slice(-4)}_${i}`
                    },
                });
                orderIds.push(order.id);
            }
        }
        console.log(`Created ${orderIds.length} total orders.`);

        // 6. Mark orders as completed to trigger commission hook
        console.log('--- Updating orders to trigger commission engine ---');
        for (const orderId of orderIds) {
            await payload.update({
                collection: 'orders',
                id: orderId,
                data: { status: 'delivered' },
            });
        }
        console.log('--- Order updates complete ---');

        // 7. Verification
        console.log('--- Verifying results ---');
        const finalSalesRep = await payload.findByID({
            collection: 'customers',
            id: salesRep.id,
        });

        const expectedCommission = (10000 * 1 + 10000 * 2 + 10000 * 3) * 3 * 0.05; // (1+2+3) * 10000 = 60000 per customer, x3 customers, x5%

        console.log(`Final Commission Snapshot: ${finalSalesRep.commission_snapshot}`);
        console.log(`Expected Commission: ${expectedCommission}`);

        if (finalSalesRep.commission_snapshot === expectedCommission) {
            console.log('✅ SUCCESS: Commission snapshot matches expected value.');
        } else {
            console.error('❌ FAILURE: Commission snapshot does not match expected value.');
        }

    } catch (e) {
        console.error("An error occurred during the test:", e);
    } finally {
        if (payload) {
            await cleanup();
        }
        process.exit(0);
    }
};

runTest();
