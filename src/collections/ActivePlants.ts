import type { CollectionConfig } from 'payload';
import { COLLECTION_SLUG_ACTIVE_PLANTS, COLLECTION_SLUG_CUSTOMERS, COLLECTION_SLUG_ORDERS } from '../constants/slugs';

export const ActivePlants: CollectionConfig = {
    slug: COLLECTION_SLUG_ACTIVE_PLANTS,
    admin: {
        useAsTitle: 'id',
        defaultColumns: ['user', 'related_order', 'status', 'installation_date'],
        group: 'UMM - Plants',
    },
    fields: [
        {
            name: 'customer',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_CUSTOMERS,
            required: true,
            label: '电站所有者 (客户)',
        },
        {
            name: 'related_order',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_ORDERS,
            required: true,
            label: '关联的安装订单',
        },
        {
            name: 'plant_data',
            type: 'json',
            label: '最终电站参数',
        },
        {
            name: 'status',
            type: 'select',
            required: true,
            label: '电站状态',
            defaultValue: 'INSTALLING',
            options: [
                { label: '安装中 (Installing)', value: 'INSTALLING' },
                { label: '运行中 (Active)', value: 'ACTIVE' },
                { label: '维护中 (Maintenance)', value: 'MAINTENANCE' },
                { label: '已退役 (Decommissioned)', value: 'DECOMMISSIONED' },
            ],
        },
        {
            name: 'installation_date',
            type: 'date',
            label: '安装完成日期',
            admin: {
                date: {
                    pickerAppearance: 'dayOnly',
                    displayFormat: 'yyyy-MM-dd',
                }, 
            }
        },
    ],
};
