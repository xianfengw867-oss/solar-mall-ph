import type { CollectionConfig } from 'payload';
import { COLLECTION_SLUG_CREDIT_LOGS, COLLECTION_SLUG_CUSTOMERS, COLLECTION_SLUG_ORDERS, COLLECTION_SLUG_USERS } from '../constants/slugs';

export const CreditLogs: CollectionConfig = {
    slug: COLLECTION_SLUG_CREDIT_LOGS,
    admin: {
        useAsTitle: 'id',
        defaultColumns: ['customer', 'pointsType', 'changeAmount', 'balanceAfter', 'createdAt'],
        group: 'UMM - Ledgers',
        description: 'Immutable ledger for user points transactions.'
    },
    access: {
        read: () => true,
        create: () => true,
        update: () => false,
        delete: () => false,
    },
    fields: [
        {
            name: 'customer',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_CUSTOMERS,
            required: true,
            label: 'Associated Customer',
            admin: { description: 'Kaugnay na Customer' },
        },
        {
            name: 'changeAmount',
            type: 'number',
            required: true,
            label: 'Points Change Amount',
            admin: { description: 'Halaga ng Pagbabago ng Puntos (Positive for earning, negative for spending)' },
        },
        {
            name: 'balanceAfter',
            type: 'number',
            required: true,
            label: 'Balance After Change',
            admin: { 
                readOnly: true,
                description: 'Balanse ng Puntos pagkatapos ng Pagbabago'
            },
        },
        {
            name: 'pointsType',
            type: 'select',
            required: true,
            label: 'Type of Point Transaction',
            admin: { description: 'Uri ng Transaksyon ng Puntos' },
            options: [
                { label: 'Order Reward', value: 'order_reward' },
                { label: 'Sign-up Bonus', value: 'signup' },
                { label: 'Referral Bonus', value: 'referral' },
                { label: 'Manual Adjustment', value: 'manual_adjustment' },
                { label: 'Redemption', value: 'redemption' },
            ],
        },
        {
            name: 'orderId',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_ORDERS,
            label: 'Related Order',
            admin: { description: 'Kaugnay na Order' },
        },
        {
            name: 'reason',
            type: 'textarea',
            label: 'Reason for Change',
            admin: { description: 'Dahilan ng Pagbabago' },
        },
        {
            name: 'operator',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_USERS,
            label: 'Operator',
            admin: { description: 'The admin user who performed the operation' },
        },
    ],
};
