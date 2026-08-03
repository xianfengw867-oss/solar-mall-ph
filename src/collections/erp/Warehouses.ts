import { CollectionConfig } from 'payload';
import { COLLECTION_SLUG_WAREHOUSES, COLLECTION_SLUG_AREAS } from '../../constants/slugs';

/**
 * COLLECTION: Warehouses
 * VERSION: V543 (Refined for ERP Re-Architecture)
 * 描述：物理仓库基础表。
 * 修改点：
 * 1. 废除 Virtual/Transit 模糊分类。
 * 2. 统一仓库物理属性为 OWN_INTERNAL 和 THIRD_PARTY。
 * 3. 无损保留 isHub、isDefault 及 Associated Areas 业务逻辑。
 */

export const Warehouses: CollectionConfig = {
    slug: COLLECTION_SLUG_WAREHOUSES,
    admin: {
        useAsTitle: 'name',
        group: 'ERP Management',
        defaultColumns: ['name', 'type', 'isHub', 'isDefault', 'status'],
    },
    access: {
        read: () => true,
        create: ({ req: { user } }) => Boolean(user),
        update: ({ req: { user } }) => Boolean(user),
        delete: ({ req: { user } }) => Boolean(user),
    },
    fields: [
        {
            type: 'row',
            fields: [
                {
                    name: 'name',
                    type: 'text',
                    required: true,
                    label: 'Warehouse Name',
                },
                {
                    name: 'type',
                    type: 'select',
                    required: true,
                    defaultValue: 'OWN_INTERNAL',
                    options: [
                        { label: 'Own Internal Warehouse (自有实体仓)', value: 'OWN_INTERNAL' },
                        { label: 'Third Party / Partner Warehouse (第三方仓)', value: 'THIRD_PARTY' },
                    ],
                    admin: {
                        description: '定义仓库的物理权属。逻辑分区（如锁仓、代采）通过库存流水状态区分。'
                    }
                },
            ],
        },
        {
            name: 'location',
            type: 'text',
            label: 'Physical Address / City',
        },
        {
            name: 'contactPerson',
            type: 'text',
            label: 'PIC Name',
        },
        {
            name: 'associatedAreas',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_AREAS,
            hasMany: true,
            label: 'Associated Areas',
            admin: {
                description: 'Areas served by this warehouse.',
            },
        },
        {
            name: 'isDefault',
            type: 'checkbox',
            label: 'Set as Default Local Warehouse',
            defaultValue: false,
            admin: {
                position: 'sidebar',
                description: 'Fallback local warehouse if no specific area mapping exists.',
            },
        },
        {
            name: 'isHub',
            type: 'checkbox',
            label: 'Mark as Central Hub',
            defaultValue: false,
            admin: {
                position: 'sidebar',
                description: 'Acts as the global stock pool for local stock fallback (Level 2).',
            },
        },
        {
            name: 'status',
            type: 'select',
            defaultValue: 'active',
            options: [
                { label: 'Active', value: 'active' },
                { label: 'Disabled', value: 'disabled' },
            ],
            admin: {
                position: 'sidebar',
            },
        },
    ],
};



