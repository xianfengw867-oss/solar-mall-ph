import { CollectionConfig } from 'payload'
import { COLLECTION_SLUG_BRANDS, COLLECTION_SLUG_MEDIA } from '../constants/slugs';

export const Brands: CollectionConfig = {
    slug: COLLECTION_SLUG_BRANDS,
    // 💡 开启公开访问权限
    access: {
        read: () => true,
    },
    admin: {
        useAsTitle: 'name',
        group: '系统配置',
    },
    fields: [
        { name: 'name', type: 'text', required: true, label: '品牌名称' },
        { name: 'logo', type: 'upload', relationTo: COLLECTION_SLUG_MEDIA, label: '品牌 Logo' },
        { name: 'description', type: 'textarea', label: '品牌简介', localized: true },
    ],
}