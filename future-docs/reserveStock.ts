
import { Endpoint } from 'payload';
import { APIError } from 'payload/errors';

// Pseudo-code for a stock reservation endpoint
export const reserveStockEndpoint: Endpoint = {
  path: '/inventory/reserve',
  method: 'post',
  handler: async (req, res) => {
    const { cartId, items } = req.body; // Expect cart ID and items to reserve

    if (!cartId || !items || !Array.isArray(items)) {
      return res.status(400).json({ error: 'Missing or invalid cartId or items' });
    }

    try {
      // 1. Check current stock for all items
      for (const item of items) {
        const product = await req.payload.findByID({
          collection: 'products',
          id: item.productId,
          depth: 0,
        });

        if (product.ats_snapshot < item.quantity) {
          throw new APIError(`Not enough stock for ${product.model}.`, 409);
        }
      }

      // 2. Create TEMP_LOCK inventory logs for each item
      const fifteenMinutesFromNow = new Date(Date.now() + 15 * 60 * 1000);
      for (const item of items) {
        await req.payload.create({
          collection: 'inventory-logs',
          data: {
            product: item.productId,
            warehouse: 'VIRTUAL_WAREHOUSE_ID', // Or determine warehouse via logic
            changeType: 'TEMP_LOCK',
            quantity: -item.quantity,
            cartSessionID: cartId,
            expiresAt: fifteenMinutesFromNow.toISOString(),
            operator: req.user?.id || 'ANONYMOUS',
          },
        });
      }

      return res.status(200).json({ success: true, message: 'Stock reserved for 15 minutes.' });

    } catch (error) {
      console.error('Stock reservation error:', error);
      if (error instanceof APIError) {
        return res.status(error.status).json({ error: error.message });
      }
      return res.status(500).json({ error: 'An internal error occurred.' });
    }
  },
};
