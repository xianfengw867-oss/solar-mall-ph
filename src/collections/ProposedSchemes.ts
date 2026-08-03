import type { CollectionConfig } from 'payload';
import { COLLECTION_SLUG_PROPOSED_SCHEMES, COLLECTION_SLUG_CUSTOMERS } from '../constants/slugs';

export const ProposedSchemes: CollectionConfig = {
    slug: COLLECTION_SLUG_PROPOSED_SCHEMES,
    admin: {
        useAsTitle: 'id',
        defaultColumns: ['user', 'status', 'createdAt'],
        group: 'UMM - Plants',
    },
    fields: [
        {
            name: 'customer',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_CUSTOMERS,
            label: '关联的客户',
        },
        {
            name: 'session_id',
            type: 'text',
            label: '匿名用户的会话ID',
            admin: {
                description: '用于在 LocalStorage 和云端同步',
            },
        },
        {
            name: 'scheme_data',
            type: 'json',
            label: '方案的具体参数',
        },
        {
            name: 'status',
            type: 'select',
            required: true,
            defaultValue: 'DRAFT',
            label: '方案状态',
            options: [
                { label: '草稿 (Draft)', value: 'DRAFT' },
                { label: '已提交 (Submitted)', value: 'SUBMITTED' },
                { label: '已转化 (Converted)', value: 'CONVERTED' },
            ],
        },
    ],
};