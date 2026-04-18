import { CollectionConfig } from 'payload'

export const Brands: CollectionConfig = {
    slug: 'brands',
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
        { name: 'logo', type: 'upload', relationTo: 'media', label: '品牌 Logo' },
        { name: 'description', type: 'textarea', label: '品牌简介', localized: true },
    ],
}