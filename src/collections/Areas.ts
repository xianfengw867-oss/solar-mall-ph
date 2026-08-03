import { CollectionConfig } from 'payload';
import { COLLECTION_SLUG_AREAS, COLLECTION_SLUG_WAREHOUSES } from '../constants/slugs';

/**
 * COLLECTION: Areas
 * VERSION: V001
 * 描述：地区映射表，ERP 智能路由的核心基准。
 */

export const Areas: CollectionConfig = {
    slug: COLLECTION_SLUG_AREAS,
    admin: {
        useAsTitle: 'name',
        defaultColumns: ['name', 'type', 'preferredWarehouse', 'parent'],
        group: 'Logistics',
    },
    fields: [
        {
            name: 'name',
            type: 'text',
            required: true,
            label: 'Area Name',
        },
        {
            name: 'type',
            type: 'select',
            options: [
                { label: 'Region', value: 'region' },
                { label: 'Province', value: 'province' },
                { label: 'City/Municipality', value: 'city' },
                { label: 'Barangay', value: 'barangay' },
            ],
            required: true,
        },
        {
            name: 'preferredWarehouse',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_WAREHOUSES,
            label: 'Primary Warehouse (Local First)',
            required: false,
            admin: {
                description: 'The first warehouse to be checked for stock matching this area.',
            },
        },
        {
            name: 'parent',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_AREAS,
            label: 'Parent Area (e.g. Province for a City)',
        },
    ],
};



