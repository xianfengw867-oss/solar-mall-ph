import { Payload } from 'payload';

/**
 * Verifies a customer's points balance against their transaction logs and heals any discrepancy.
 * This function is the single source of truth for a user's asset balance.
 * @param customerId The ID of the customer to verify.
 * @param payload The Payload instance.
 * @returns An object indicating the status (ok, healed) and the correct, verified balance.
 */
export async function verifyAndHealUserAssets(customerId: string, payload: Payload) {
  
  // 1. Aggregate Logs: Get the true balance from the ledger.
  const { docs: allCreditLogs } = await payload.find({
    collection: 'credit-logs',
    where: {
      customer: { equals: customerId },
    },
    limit: 0, // Fetch all documents for this user
    pagination: false,
  });

  const logsTotal = allCreditLogs.reduce((total, log) => total + log.changeAmount, 0);

  // 2. Get Snapshot: Get the customer's currently stored balance.
  const customer = await payload.findByID({
    collection: 'customers',
    id: customerId,
    depth: 0,
  });

  const snapshot = customer.points_snapshot || 0;

  // 3. Compare
  if (logsTotal !== snapshot) {
    payload.logger.warn(
      `Discrepancy found for customer ${customerId}. Logs total: ${logsTotal}, Snapshot: ${snapshot}. Healing...`,
    );

    // 4. Heal
    const adjustmentAmount = logsTotal - snapshot;

    // Create a new log entry to document the correction.
    await payload.create({
      collection: 'credit-logs',
      data: {
        customer: customerId,
        changeAmount: adjustmentAmount,
        balanceAfter: logsTotal, // The new balance is the true total from logs
        changeType: 'ADJUSTMENT',
        reason: 'System asset self-healing reconciliation.',
        // operator would likely be a system user if available
      },
    });

    // Forcefully update the customer's snapshot to match the source of truth.
    await payload.update({
      collection: 'customers',
      id: customerId,
      data: { points_snapshot: logsTotal },
      context: { skipHooks: true }, // Prevent any potential afterChange loops
    });
    
    payload.logger.info(`Customer ${customerId} healed. New snapshot is ${logsTotal}`);
    return { status: 'healed', correctBalance: logsTotal };
  }

  // 5. If balances match, return the current snapshot.
  return { status: 'ok', correctBalance: snapshot };
}
