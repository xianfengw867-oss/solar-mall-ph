
'use server';

import { getPayload } from 'payload';
import { cookies } from 'next/headers';
import { unstable_noStore as noStore } from 'next/cache';

async function getAuthenticatedUser(token: string | undefined) {
  if (!token) return null;
  const payload = await getPayload();
  const meResponse = await payload.find({ 
      collection: 'customers',
      // This is a placeholder for a real `me` operation which is secure.
      // In a real app, you would have a /api/customers/me that resolves the user from the token.
      // This is a simplified simulation for the server action context.
  });
  // This needs a proper implementation of getting user from token
  // For now, returning a mock user for demonstration
  const MOCK_SALES_REP = {
    id: 'mock_sales_rep_id',
    role: 'SALES_REP',
    client_list: [{ id: 'mock_client_1' }, { id: 'mock_client_2' }]
  };
  return MOCK_SALES_REP;
}

export async function getMyTeam() {
  noStore();
  const token = cookies().get('payload-token')?.value;
  const payload = await getPayload();

  const salesRep = await getAuthenticatedUser(token);

  if (salesRep?.role !== 'SALES_REP') {
    return { error: 'Unauthorized' };
  }

  const clientIds = salesRep.client_list.map((c: any) => c.id);

  if (!clientIds || clientIds.length === 0) {
    return { data: [] };
  }

  try {
    const { docs } = await payload.find({
      collection: 'customers',
      where: {
        id: {
          in: clientIds,
        },
      },
      depth: 1,
    });
    return { data: docs };
  } catch (error) {
    console.error('Error fetching team data:', error);
    return { error: 'Failed to fetch team data.' };
  }
}

export async function getCustomerDetail(customerId: string) {
  noStore();
  const token = cookies().get('payload-token')?.value;
  const payload = await getPayload();

  const salesRep = await getAuthenticatedUser(token);

  if (salesRep?.role !== 'SALES_REP') {
    return { error: 'Unauthorized' };
  }

  const clientIds = salesRep.client_list.map((c: any) => c.id);

  if (!clientIds.includes(customerId)) {
    return { error: 'Forbidden: You do not have access to this customer.' };
  }

  try {
    const customer = await payload.findByID({
      collection: 'customers',
      id: customerId,
      depth: 2, // Deeper depth for more details
    });

    const { docs: creditLogs } = await payload.find({
        collection: 'credit-logs',
        where: { customer: { equals: customerId } },
        limit: 5,
        sort: '-createdAt'
    });
    
    // This is a simplified aggregation. A real implementation might use the aggregation framework.
    const { docs: plants } = await payload.find({
        collection: 'active-plants',
        where: { customer: { equals: customerId } },
    });

    return { customer, creditLogs, plants };

  } catch (error) {
    console.error(`Error fetching customer detail for ${customerId}:`, error);
    return { error: 'Failed to fetch customer details.' };
  }
}
