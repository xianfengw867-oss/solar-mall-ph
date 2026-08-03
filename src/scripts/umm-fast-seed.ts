import { getPayload } from "payload";
import configPromise from "@payload-config";
import { fileURLToPath } from "url";
import path from "path";
import dotenv from "dotenv";

// Initialize dotenv to use the main .env file if available, or test.env
dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.env") });

const TEST_PREFIX = "SEED_";

const runSeed = async () => {
  console.log("--- Starting Fast Seed/Pressure Test ---");
  const payload = await getPayload({ config: configPromise });

  try {
    // Cleanup previous seed data
    console.log("--- Cleaning up previous seed data ---");
    await payload.delete({ collection: "customers", where: { email: { like: TEST_PREFIX } } });
    await payload.delete({ collection: "orders", where: { orderNumber: { like: TEST_PREFIX } } });
    await payload.delete({ collection: "commission-logs", where: { reason: { like: TEST_PREFIX } } });

    // 1. Create Sales Rep
    // console.log("--- Creating mock users ---");
    // const salesRep = await payload.create({
    //   collection: "customers",
    //   data: {
    //     email: `${TEST_PREFIX}sales@test.com`,
    //     password: "password",
    //     role: "SALES_REP",
    //     commission_rate: 10, // 10%
    //     accountStatus: "active",
    //   },
    // });

    // 2. Create Customers
    // const customerPromises = [];
    // for (let i = 0; i < 50; i++) {
    //   customerPromises.push(
    //     payload.create({
    //       collection: "customers",
    //       data: {
    //         email: `${TEST_PREFIX}customer${i}@test.com`,
    //         password: "password",
    //         role: "END_USER",
    //         accountStatus: "active",
    //       },
    //     })
    //   );
    // }
    // const customers = await Promise.all(customerPromises);
    // console.log(`Created ${customers.length} customers.`);

    // 3. Create Orders
    // console.log("--- Creating mock orders ---");
    // const orderPromises = [];
    // for (let i = 0; i < 100; i++) {
    //   const customer = customers[i % customers.length]; // Cycle through customers
    //   orderPromises.push(
    //     payload.create({
    //       collection: "orders",
    //       data: {
    //         customer: customer.id,
    //         sales_rep: salesRep.id,
    //         fullName: `Mock User ${i}`,
    //         phoneNumber: "09123456789",
    //         streetAddress: "123 Mock Street, Metro Manila",
    //         totalAmount: 1000 + Math.random() * 9000, // Random amount between 1000-10000
    //         status: "confirmed", // Set a consistent initial status
    //         orderNumber: `${TEST_PREFIX}${i}`,
    //       },
    //     })
    //   );
    // }
    // const orders = await Promise.all(orderPromises);
    // console.log(`Created ${orders.length} orders.`);

    // 4. Trigger Commission Hooks
    // console.log("--- Updating orders to trigger hooks ---");
    // for (const order of orders) {
    //   await payload.update({
    //     collection: "orders",
    //     id: order.id,
    //     data: { status: "delivered" },
    //   });
    // }
    // console.log(`Updated ${orders.length} orders to trigger commissions.`);

    // 5. Final Verification
    // console.log("--- Verification ---");
    // const finalSalesRep = await payload.findByID({
    //     collection: "customers",
    //     id: salesRep.id
    // });
    // console.log(`Final commission snapshot for ${finalSalesRep.email}: ${finalSalesRep.commission_snapshot}`);
    console.log("Seed script completed successfully.");

  } catch (error) {
    console.error("An error occurred during the seed script:", error);
  } finally {
    console.log("--- Seed script finished. Exiting. ---");
    process.exit(0);
  }
};

runSeed();
