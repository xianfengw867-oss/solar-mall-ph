
'use server';

import { getPayload } from 'payload';
import { revalidatePath } from 'next/cache';

// In a real app, this would come from a secure, server-side context
async function getAuthenticatedUser() {
    return { id: 'mock_end_user_id', role: 'END_USER' };
}

export async function redeemPoints(pointsToRedeem: number) {
    const payload = await getPayload();
    const user = await getAuthenticatedUser();

    if (!user) {
        return { error: 'Authentication required.' };
    }

    if (pointsToRedeem <= 0) {
        return { error: 'Points to redeem must be positive.' };
    }

    try {
        // Get the latest customer data
        const customer = await payload.findByID({
            collection: 'customers',
            id: user.id,
            depth: 0,
        });

        const currentPoints = customer.points_snapshot || 0;

        if (currentPoints < pointsToRedeem) {
            return { error: 'Insufficient points balance.' };
        }

        // Create the redemption log entry
        await payload.create({
            collection: 'credit-logs',
            data: {
                customer: user.id,
                changeAmount: -pointsToRedeem, // Negative amount for redemption
                changeType: 'REDEMPTION',
                reason: `Redeemed ${pointsToRedeem} points.`,
            },
        });

        // Update the customer's snapshot
        const newSnapshot = currentPoints - pointsToRedeem;
        await payload.update({
            collection: 'customers',
            id: user.id,
            data: { points_snapshot: newSnapshot },
            context: { skipHooks: true },
        });

        // Revalidate the path to show the new balance on the dashboard
        revalidatePath('/user/end-user/dashboard');

        return { success: true, newBalance: newSnapshot };

    } catch (error: any) {
        console.error('Redeem Points Error:', error);
        return { error: error.message || 'An unexpected error occurred.' };
    }
}
