import type { CollectionConfig } from 'payload';
import { COLLECTION_SLUG_COMMISSION_LOGS, COLLECTION_SLUG_CUSTOMERS, COLLECTION_SLUG_USERS, COLLECTION_SLUG_ORDERS } from '../constants/slugs';

export const CommissionLogs: CollectionConfig = {
    slug: COLLECTION_SLUG_COMMISSION_LOGS,
    admin: {
        useAsTitle: 'id',
        defaultColumns: ['user', 'changeType', 'changeAmount', 'status', 'createdAt'],
        group: 'UMM - Ledgers',
        description: '不可变的销售佣金流水账本。'
    },
    access: {
        read: () => true, 
        create: () => true, 
        update: () => false, 
        delete: () => false, 
    },
    hooks: {
        beforeChange: [
            async ({ data, req, operation }) => {
                if (operation === 'create') {
                    const customerId = typeof data.customer === 'object' ? data.customer.id : data.customer;
                    const customer = await req.payload.findByID({
                        collection: COLLECTION_SLUG_CUSTOMERS,
                        id: customerId,
                        depth: 0,
                    });

                    const existingBalance = customer.commission_snapshot || 0;
                    data.balanceAfter = existingBalance + data.changeAmount;
                }
                return data;
            }
        ]
    },
    fields: [
        {
            name: 'customer',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_CUSTOMERS,
            required: true,
            label: '关联的销售代表 (Customer)',
            filterOptions: {
                role: { equals: 'SALES_REP' },
            },
        },
        {
            name: 'changeAmount',
            type: 'number',
            required: true,
            label: '变动佣金数量 (正/负)',
        },
        {
            name: 'balanceAfter',
            type: 'number',
            required: true,
            label: '变动后余额快照',
            admin: { readOnly: true },
        },
        {
            name: 'changeType',
            type: 'select',
            required: true,
            label: '流水类型',
            options: [
                { label: '佣金产生 (Accrual)', value: 'ACCRUAL' },
                { label: '佣金提现 (Withdrawal)', value: 'WITHDRAWAL' },
                { label: '退款扣除 (Refund Deduction)', value: 'REFUND_DEDUCTION' },
                { label: '手动调整 (Adjustment)', value: 'ADJUSTMENT' },
            ],
        },
        {
            name: 'reason',
            type: 'textarea',
            label: '变动原因',
        },
        {
            name: 'operator',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_USERS,
            label: '操作员 (后台用户)',
        },
        {
            name: 'relatedOrder',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_ORDERS,
            label: '关联的订单 (relatedOrderId)',
            validate: (value: any, { data }: { data: any }) => {
                if (data.changeType !== 'ADJUSTMENT' && !value) {
                    return 'This field is required unless the change type is an adjustment.';
                }
                return true;
            },
        },
        {
            name: 'status',
            type: 'select',
            required: true,
            label: '佣金状态',
            defaultValue: 'PENDING',
            options: [
                { label: '待结算 (Pending)', value: 'PENDING' },
                { label: '已结算 (Cleared)', value: 'CLEARED' },
                { label: '已取消 (Cancelled)', value: 'CANCELLED' },
            ],
        },
    ],
};
