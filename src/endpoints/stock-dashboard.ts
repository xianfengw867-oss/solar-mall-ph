import { Endpoint } from 'payload';
import { APIError } from 'payload';

// V2 Endpoint: Provides per-warehouse metrics and sourcing shortage.
export const stockDashboardEndpoint: Endpoint = {
  path: '/stock-dashboard',
  method: 'get',
  handler: async (req) => {
    if (!req.user) {
      throw new APIError('Unauthorized', 401);
    }

    try {
      const {"docs": warehouses} = await req.payload.find({
        collection: 'warehouses',
        limit: 100, // Assuming max 100 warehouses
        depth: 0,
        overrideAccess: true, // Admin-level data
      });

      const warehouseStats = [];

      for (const warehouse of warehouses) {
        // Note: This is computationally intensive.
        // In a production system, this would be handled by a dedicated reporting service or pre-aggregated tables.
        const logs = await req.payload.find({
          collection: 'inventory-logs',
          where: { warehouse: { equals: warehouse.id } },
          limit: 100000, // A large limit to get all logs for a warehouse
          depth: 0,
          overrideAccess: true,
        });

        let physical = 0;
        let ats = 0;

        for (const log of (logs.docs as any[])) {
            const qty = log.quantity;
            switch (log.changeType) {
                case 'INVENTORY_IN':
                case 'RETURN_RESTOCK':
                case 'ADJUSTMENT':
                case 'LOSS':
                    physical += qty;
                    ats += qty;
                    break;
                case 'SOURCING_IN':
                    physical += qty;
                    break;
                case 'SHIPPED_OUT':
                    physical += qty; // Negative value
                    if (log.purchaseMode === 'READY_STOCK') {
                        ats += qty;
                    }
                    break;
                case 'ORDER_LOCK':
                case 'ORDER_UNLOCK':
                case 'TEMP_OCCUPANCY':
                case 'TEMP_RELEASE':
                    ats += qty;
                    break;
            }
        }

        const locked = physical - ats;
        warehouseStats.push({ name: warehouse.name, physical, locked, ats });
      }

      // Calculate Sourcing Shortage
      const confirmedOrders = await req.payload.find({
        collection: 'orders',
        where: { status: { equals: 'confirmed' } },
        limit: 10000, // High limit for orders
        depth: 0,
        overrideAccess: true,
      });

      let sourcingShortage = 0;
      for (const order of confirmedOrders.docs) {
        for (const item of (order.items || [])) {
          if ((item as any).purchaseMode === 'SOURCING') {
            sourcingShortage += ((item as any).quantity || 0);
          }
        }
      }
      
      return Response.json({ sourcingShortage, warehouseStats });

    } catch (error) {
      console.error('Error in stock-dashboard endpoint V2:', error);
      throw new APIError('Error fetching dashboard data.', 500);
    }
  },
};
