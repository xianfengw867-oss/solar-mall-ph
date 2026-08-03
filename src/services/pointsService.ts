import { Payload } from 'payload';
import type { Customer, CreditLog, Order } from '@/payload-types';
import type { PayloadRequest } from 'payload/types';

/**
 * V2 Points Engine Service
 *
 * This service encapsulates all business logic related to customer points management.
 * It ensures that all points transactions are atomic and logged correctly.
 */
class PointsService {
  private payload: Payload;

  constructor(payload: Payload) {
    this.payload = payload;
  }

  async addPoints(args: {
    customerId: string;
    points: number;
    type: CreditLog['pointsType'];
    orderId?: string;
    req: PayloadRequest; // For transaction and access control
  }): Promise<void> {
    const { customerId, points, type, orderId, req } = args;

    const customer = await this.payload.findByID({
      collection: 'customers',
      id: customerId,
      depth: 0,
      req,
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    const newTotalPoints = (customer.currentPoints || 0) + points;
    const newTotalEarnedPoints = (customer.totalEarnedPoints || 0) + points;

    // Create a credit log entry
    await this.payload.create({
      collection: 'credit-logs',
      data: {
        customer: customerId,
        changeAmount: points,
        balanceAfter: newTotalPoints,
        pointsType: type,
        orderId: orderId,
      },
      req,
    });

    // Update customer's points
    await this.payload.update({
      collection: 'customers',
      id: customerId,
      data: {
        currentPoints: newTotalPoints,
        totalEarnedPoints: newTotalEarnedPoints,
      },
      req,
    });
  }

  async deductPoints(args: {
    customerId: string;
    points: number;
    type: 'redemption' | 'manual_adjustment';
    req: PayloadRequest; // For transaction and access control
  }): Promise<void> {
    const { customerId, points, type, req } = args;

    const customer = await this.payload.findByID({
      collection: 'customers',
      id: customerId,
      depth: 0,
      req,
    });

    if (!customer) {
      throw new Error('Customer not found');
    }

    if ((customer.currentPoints || 0) < points) {
      throw new Error('Insufficient points');
    }

    const newTotalPoints = (customer.currentPoints || 0) - points;

    // Create a credit log entry
    await this.payload.create({
      collection: 'credit-logs',
      data: {
        customer: customerId,
        changeAmount: -points,
        balanceAfter: newTotalPoints,
        pointsType: type,
      },
      req,
    });

    // Update customer's points
    await this.payload.update({
      collection: 'customers',
      id: customerId,
      data: {
        currentPoints: newTotalPoints,
      },
      req,
    });
  }

  // TODO: Implement healPoints (if necessary)
  async healPoints() {
    // Implementation to be added
  }
}

export default PointsService;
