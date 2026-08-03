import { CollectionConfig } from 'payload'
import { COLLECTION_SLUG_SPECS_LIBRARY, COLLECTION_SLUG_CATEGORIES } from '../constants/slugs';

export const Specs: CollectionConfig = {
    slug: COLLECTION_SLUG_SPECS_LIBRARY,
    access: { read: () => true },
    admin: { useAsTitle: 'name', group: '系统配置' },
    fields: [
        {
            name: 'name',
            type: 'text',
            label: '参数名称',
            required: true,
            localized: true // 💡 必须开启，参数名(如:电压)才能切换语种
        },
        {
            name: 'category',
            type: 'relationship',
            relationTo: COLLECTION_SLUG_CATEGORIES,
            hasMany: true
        },
    ],
}