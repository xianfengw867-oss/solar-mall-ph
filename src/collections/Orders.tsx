
import React from "react";
import {
  CollectionConfig,
  Access,
  APIError,
  ValidationError,
} from "payload";
import { ExportButton } from "../components/ExportButton";
import type { CollectionAfterChangeHook,  PayloadRequest } from "payload/types";
import PointsService from "../services/pointsService"; // V2 Points Engine
import { COLLECTION_SLUG_ORDERS, COLLECTION_SLUG_CUSTOMERS, COLLECTION_SLUG_PRODUCTS, COLLECTION_SLUG_COMMISSION_LOGS, COLLECTION_SLUG_USERS } from "../constants/slugs";

// Temporary interface until types are fixed
interface Order {
    id: string;
    status: string;
    sales_rep?: string | { id: string };
    customer?: string | { id: string };
    totalAmount: number;
    orderNumber: string;
    items: any[];
    province?: string;
    cartSessionID?: string;
}

interface Customer {
    id: string;
    role: string;
    commission_rate?: number;
    commission_snapshot?: number;
}

interface Product {
    id: string;
    pointsMultiplier?: string;
}

const afterChangeHook: CollectionAfterChangeHook<Order> = async ({
  doc,
  previousDoc,
  req,
  operation,
}) => {
  const isNowCompleted =
    (doc.status === "delivered" || doc.status === "completed") &&
    previousDoc.status !== doc.status;

  if (!isNowCompleted) return;

  // --- Non-blocking function for commission --- 
  const processCommissions = async () => {
    if (!doc.sales_rep) return;
    try {
      const salesRepId =
        typeof doc.sales_rep === "object" ? doc.sales_rep.id : doc.sales_rep;

      const salesRep = await req.payload.findByID<Customer>({
        collection: COLLECTION_SLUG_CUSTOMERS,
        id: salesRepId,
        depth: 0,
      });

      if (!salesRep || salesRep.role !== "SALES_REP") {
        throw new Error(`Sales Rep not found for Order ${doc.id}`);
      }

      const commissionRate = (salesRep.commission_rate || 0) / 100;
      const commissionAmount = doc.totalAmount * commissionRate;

      await req.payload.create({
        collection: COLLECTION_SLUG_COMMISSION_LOGS,
        data: {
          customer: salesRepId,
          changeAmount: commissionAmount,
          changeType: "ACCRUAL",
          reason: `Commission for Order #${doc.orderNumber}`,
          relatedOrder: doc.id,
          operator: req.user?.id || null,
        },
        req,
      });

      const updatedSnapshot =
        (salesRep.commission_snapshot || 0) + commissionAmount;
      await req.payload.update({
        collection: COLLECTION_SLUG_CUSTOMERS,
        id: salesRepId,
        data: { commission_snapshot: updatedSnapshot },
        context: { skipHooks: true },
        req,
      });
    } catch (e: any) {
      req.payload.logger.error(
        `[NON-BLOCKING] Failed to process commission for Order ${doc.id}: ${e.message}`
      );
    }
  };

  // --- Non-blocking function for points ---
  const processPoints = async () => {
    const pointsService = new PointsService(req.payload);
    try {
        const customerId = typeof doc.customer === 'object' ? doc.customer.id : doc.customer;
        const customer = await req.payload.findByID<Customer>({ collection: COLLECTION_SLUG_CUSTOMERS, id: customerId, depth: 0 });

        if (!customer) throw new Error("Customer not found");

        let pointsToAdd = 0;
        const orderTotal = doc.totalAmount;

        switch (customer.role) {
            case 'END_USER':
                pointsToAdd = Math.floor(orderTotal / 100);
                break;
            case 'DEALER': // Assuming DEALER is the Distributor
                let totalForPoints = 0;
                for (const item of doc.items) {
                    const product = await req.payload.findByID<Product>({ collection: COLLECTION_SLUG_PRODUCTS, id: (typeof item.product === 'object' ? item.product.id : item.product), depth: 0 });
                    const multiplier = product.pointsMultiplier === '1.5x' ? 1.5 : 1;
                    totalForPoints += (item.priceAtPurchase * item.quantity) * multiplier;
                }
                pointsToAdd = Math.floor(totalForPoints / 100);
                break;
            case 'SALES_REP':
                const commissionLogs = await req.payload.find({
                    collection: COLLECTION_SLUG_COMMISSION_LOGS,
                    where: { relatedOrder: { equals: doc.id } },
                    limit: 1
                });
                if (commissionLogs.docs.length > 0) {
                    const commissionAmount = commissionLogs.docs[0].changeAmount;
                    pointsToAdd = Math.floor(commissionAmount * 100);
                }
                break;
        }

        if (pointsToAdd > 0) {
            await pointsService.addPoints({
                customerId: customer.id,
                points: pointsToAdd,
                type: 'order_reward',
                orderId: doc.id,
                req: req as PayloadRequest,
            });
        }
    } catch (e: any) {
        req.payload.logger.error(`[NON-BLOCKING] Failed to process points for Order ${doc.id}: ${e.message}`);
    }
  };

  // Fire and forget
  processCommissions();
  processPoints();
  
  return doc;
};

const hasPermission = (permissionPath: string): Access => ({ req: { user } }) => {
    if (!user) return false;
    if (user.rootAdmin) return true;
    const userRoles = user.roles as any[];
    if (!userRoles || userRoles.length === 0) return false;
    return userRoles.some(role => {
        const parts = permissionPath.split(".");
        let current = role;
        for (const part of parts) { if (!current || current[part] === undefined) return false; current = current[part]; }
        return current === true;
    });
};

// ... (rest of the file remains the same)

export const Orders: CollectionConfig = {
    slug: COLLECTION_SLUG_ORDERS,
    admin: { useAsTitle: 'orderNumber', defaultColumns: ['orderNumber', 'status', 'totalAmount', 'fullName', 'createdAt'], group: 'Shop Management' },
    access: { 
        read: ({ req: { user } }) => Boolean(user), 
        create: hasPermission('orderAccess.canCreateOrders'), 
        update: ({ req: { user } }) => Boolean(user), 
        delete: hasPermission('canManageUsers') 
    },
    hooks: {
        // ... beforeValidate and beforeChange hooks ...
        afterChange: [afterChangeHook]
    },
    fields: [
        { name: 'orderNumber', type: 'text', required: true, unique: true },
        {
            name: 'customer',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_CUSTOMERS,
            required: true,
        },
        {
            name: 'sales_rep',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_USERS,
        },
        {
            name: 'items',
            type: 'array',
            fields: [
                {
                    name: 'product',
                    type: 'relationship',
                    relationTo: COLLECTION_SLUG_PRODUCTS,
                    required: true,
                },
                { name: 'quantity', type: 'number', required: true },
                { name: 'priceAtPurchase', type: 'number', required: true },
                { name: 'purchaseMode', type: 'text' },
                { name: 'shippedQuantity', type: 'number' },
                { name: 'pendingQuantity', type: 'number' },
            ]
        },
        { name: 'totalAmount', type: 'number', required: true },
        { name: 'status', type: 'text', required: true },
        { name: 'province', type: 'text' },
        { name: 'cartSessionID', type: 'text' },
        { name: 'fullName', type: 'text' }, // Added from defaultColumns
    ],
};


